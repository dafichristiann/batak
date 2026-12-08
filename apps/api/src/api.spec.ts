import { describe, expect, it, beforeAll } from 'vitest';
import { ForbiddenException, BadRequestException, ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { authenticator } from 'otplib';
import { DataStoreService } from './common/datastore.service';
import { PublicService } from './modules/public/public.service';
import { AdminService } from './modules/admin/admin.service';
import { AuthService } from './modules/auth/auth.service';

describe('Tanah Batak API Core & Security Integration', () => {
  let store: DataStoreService;
  let pub: PublicService;
  let admin: AdminService;
  let auth: AuthService;

  beforeAll(async () => {
    store = new DataStoreService();
    pub = new PublicService(store);
    admin = new AdminService(store);
    auth = new AuthService(store, new JwtService({}));
    await auth.onModuleInit();
  });

  it('meets MVP Toba & 6-Puak minimum content quotas', () => {
    expect(pub.getPuakList('id')).toHaveLength(6);
    expect(pub.getPlaces({ lang: 'id' }).items.length).toBeGreaterThanOrEqual(7);
    expect(pub.getClans({}).total).toBeGreaterThanOrEqual(30);
    expect(pub.getCustoms({ lang: 'id' }).items).toHaveLength(10);
    expect(pub.getSongs({}).items).toHaveLength(10);
    expect(pub.getHistory({ lang: 'id' }).items).toHaveLength(10);
  });

  it('enforces UU Hak Cipta 28/2014 403 gating on metadata_link_only songs', () => {
    const song = pub.getSongDetail('o-tano-batak');
    expect(song.copyrightStatus).toBe('metadata_link_only');
    expect(song.mediaId).toBeNull();
    expect(() => pub.getSongLyrics('o-tano-batak')).toThrow(ForbiddenException);

    const traditional = pub.getSongLyrics('butet');
    expect(traditional.copyrightStatus).toBe('traditional_ebt');
  });

  it('supports fuzzy clan search and old spelling aliases', () => {
    const res = pub.getClans({ q: 'Huta Barat' });
    expect(res.items.some((c) => c.slug === 'hutabarat')).toBe(true);
  });

  it('supports global keyset search across places, clans, and history', () => {
    const res = pub.searchGlobal({ q: 'Samosir', lang: 'id' });
    expect(res.items.some((r) => r.contentType === 'place' && r.slug === 'pulau-samosir')).toBe(true);
  });

  it('enforces correction validation and rate-limiting', () => {
    expect(() => pub.submitCorrection({ category: 'lokasi', description: 'terlalu pendek' }, '1.1.1.1')).toThrow(
      BadRequestException,
    );
    const placeId = store.slugIndex.get('place:pusuk-buhit')!;
    for (let i = 0; i < 5; i++) {
      const created = pub.submitCorrection(
        {
          placeId,
          category: 'lokasi',
          description: `Laporan pengujian koreksi koordinat ke-${i + 1} yang valid.`,
        },
        '2.2.2.2',
      );
      expect(created.status).toBe('open');
    }
    expect(() =>
      pub.submitCorrection(
        {
          placeId,
          category: 'lokasi',
          description: 'Laporan keenam harus ditolak karena rate limit Redis/mem.',
        },
        '2.2.2.2',
      ),
    ).toThrow(ForbiddenException);
  });

  it('enforces TOTP MFA, refresh token reuse revocation, no-self-approve, and live revisions', async () => {
    const editorLogin = await auth.login('editor@tanahbatak.id', 'BatakDev#2026!');
    const reviewerTotp = authenticator.generate(process.env.DEV_REVIEWER_TOTP_SECRET ?? 'JBSWY3DPEHPK3PXP');
    const reviewerLogin = await auth.login('reviewer@tanahbatak.id', 'BatakDev#2026!', reviewerTotp);
    const adminTotp = authenticator.generate(process.env.DEV_ADMIN_TOTP_SECRET ?? 'KRSXG5CTMVRXEZLU');
    const adminLogin = await auth.login('admin@tanahbatak.id', 'BatakDev#2026!', adminTotp);

    // Refresh token rotation & reuse detection
    const rotated = await auth.rotateRefreshToken(editorLogin.refreshToken);
    expect(rotated.accessToken).toBeTruthy();
    await expect(auth.rotateRefreshToken(editorLogin.refreshToken)).rejects.toThrow(UnauthorizedException);

    // Editorial workflow + no self-approve
    const editorActor = { sub: editorLogin.user.id, email: editorLogin.user.email, role: 'editor' as const, mfaVerified: true };
    const reviewerActor = { sub: reviewerLogin.user.id, email: reviewerLogin.user.email, role: 'reviewer' as const, mfaVerified: true };
    const adminActor = { sub: adminLogin.user.id, email: adminLogin.user.email, role: 'admin' as const, mfaVerified: true };

    const draft = admin.createContent(
      {
        contentType: 'clan',
        slug: 'marga-uji-audit',
        sourceIds: [store.seed.sources[0].id],
        data: { name: 'UjiAudit', aliases: [], puakSlugs: ['toba'], originPlace: 'balige', story: 'Uji' },
      },
      editorActor,
    );
    expect(() => admin.publishContent(draft.id, adminActor)).toThrow(BadRequestException);
    admin.submitReview(draft.id, editorActor);
    // Editor cannot self-approve
    expect(() => admin.verifyContent(draft.id, editorActor)).toThrow(ForbiddenException);
    admin.verifyContent(draft.id, reviewerActor, 'Tokoh Adat');
    const published = admin.publishContent(draft.id, adminActor);
    expect(published.status).toBe('published');

    // Separate live revision workflow
    const rev = admin.createRevision(
      draft.id,
      { name: 'UjiAudit Updated', sourceIds: [store.seed.sources[0].id] },
      editorActor,
    );
    expect(() =>
      admin.createRevision(draft.id, { name: 'Second', sourceIds: [store.seed.sources[0].id] }, editorActor),
    ).toThrow(ConflictException);
    // Live content stays unchanged until published
    expect(store.contents.get(draft.id)!.data.name).toBe('UjiAudit');
    admin.submitRevisionReview(draft.id, rev.id, editorActor);
    admin.verifyRevision(draft.id, rev.id, reviewerActor);
    const pubRev = admin.publishRevision(draft.id, rev.id, adminActor);
    expect(pubRev.content.data.name).toBe('UjiAudit Updated');
    expect(pubRev.revision.status).toBe('published');

    // Media presign blocks SVG
    expect(() =>
      admin.presignMedia(
        { mimeType: 'image/svg+xml', sizeBytes: 1000, licenseType: 'own', attribution: 'Tim' },
        editorActor,
      ),
    ).toThrow(BadRequestException);
  });

  it('exposes Fase 2 6-Puak places, F-12..F-15, F-17, F-27, and English localization (F-18)', () => {
    expect(pub.getPuakList('id').every((p) => p.mvpReady)).toBe(true);
    expect(pub.getPlaces({ lang: 'id' }).items.length).toBe(23);
    expect(pub.getUlos({ lang: 'id' }).items).toHaveLength(8);
    expect(pub.getDishes({ lang: 'id' }).items).toHaveLength(9);
    expect(pub.getDishes({ dietary: 'non_halal', lang: 'en' }).items).toHaveLength(2);
    expect(pub.getTourismRoutes({ lang: 'en' }).items).toHaveLength(6);
    expect(pub.getFigures({ lang: 'id' }).items).toHaveLength(7);
    expect(pub.getHouses({ lang: 'id' }).items).toHaveLength(5);
    expect(pub.getGlossary({ lang: 'en' }).items).toHaveLength(14);

    const siwaluh = pub.getHouseDetail('siwaluh-jabu-karo', 'en');
    expect(siwaluh.isFallbackLocale).toBe(false);
    expect(siwaluh.puakSlug).toBe('karo');

    const linggaContent = pub.getPlaceContent('desa-lingga', undefined, undefined, 'en');
    expect(linggaContent.items.some((i) => i.contentType === 'house')).toBe(true);
    expect(linggaContent.items.some((i) => i.contentType === 'ulos')).toBe(true);
  });

  it('exposes Fase 3 clan tree, guided tours, sourced quiz without answer keys, gallery, kinship, & 5-variant script converter', async () => {
    expect(pub.getClans({}).total).toBeGreaterThanOrEqual(41);

    const tree = pub.getClanTree('siahaan');
    expect(tree.ancestors.some((a) => a.slug === 'simanjuntak')).toBe(true);
    expect(tree.siblings.some((s) => s.slug === 'hutagaol')).toBe(true);

    const tours = pub.getGuidedTours({ lang: 'id' });
    expect(tours.items).toHaveLength(5);
    const tobaTour = pub.getGuidedTourDetail('tur-jantung-danau-toba', 'en');
    expect(tobaTour.stops).toHaveLength(5);

    const quiz = pub.getQuiz({ lang: 'id' });
    expect(quiz.items).toHaveLength(6);
    for (const q of quiz.items) {
      for (const opt of q.options) {
        expect('isCorrect' in opt).toBe(false);
      }
    }
    const graded = pub.submitQuizAnswers(
      { answers: { 'kuis-rakut-sitelu-karo': 0, 'kuis-rumah-adat-pakpak': 1 } },
      '9.9.9.9',
      'id',
    );
    expect(graded.score).toBe(1);
    expect(graded.results[0].sourceCitation).toBeTruthy();

    expect(pub.getGallery({ lang: 'id' }).items).toHaveLength(5);

    const kin = await pub.checkKinship({ fromSlug: 'siahaan', toSlug: 'hutagaol' });
    expect(kin.connected).toBe(true);
    expect(kin.relationType).toBe('sibling_rumpun');
    expect(kin.commonAncestor).toBe('Simanjuntak');

    const padanKin = await pub.checkKinship({ fromSlug: 'damanik', toSlug: 'sinaga' });
    expect(padanKin.connected).toBe(true);
    expect(padanKin.relationType).toBe('padan_or_alliance');

    const scMan = await pub.convertScript({ text: 'kacar', variant: 'mandailing' });
    expect(scMan.codepoints).toContain('U+1BE6');
    expect(scMan.codepoints).toContain('U+1BF2');

    const scKaro = await pub.convertScript({ text: 'kaban', variant: 'karo' });
    expect(scKaro.codepoints).toContain('U+1BF3');
  });
});
