import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import crypto from 'node:crypto';
import {
  CorrectionReportInputSchema,
  type ContentEntityType,
} from '@tanah-batak/shared';
import { ContentRecord, DataStoreService } from '../../common/datastore.service';

@Injectable()
export class PublicService {
  private readonly correctionRateLimit = new Map<string, number[]>();
  private readonly quizRateLimit = new Map<string, number[]>();

  constructor(private readonly store: DataStoreService) {}

  private listPublished(type: ContentEntityType): ContentRecord[] {
    return [...this.store.contents.values()].filter(
      (c) => c.contentType === type && c.status === 'published',
    );
  }

  private getPublishedBySlug(type: ContentEntityType, slug: string): ContentRecord {
    const id = this.store.slugIndex.get(`${type}:${slug}`);
    const item = id ? this.store.contents.get(id) : undefined;
    if (!item || item.status !== 'published') {
      throw new NotFoundException({ code: 'not_found', detail: `${type} '${slug}' tidak ditemukan.` });
    }
    return item;
  }

  getPuakList(lang: 'id' | 'en') {
    return this.listPublished('puak').map((rec) => {
      const d = rec.data as Record<string, any>;
      const name = this.store.resolveLocalized(d.name, lang);
      const summary = this.store.resolveLocalized(d.summary, lang);
      const clanTerm = this.store.resolveLocalized(d.clanTerm, lang);
      const kinshipSystem = this.store.resolveLocalized(d.kinshipSystem, lang);
      const scriptLabel = this.store.resolveLocalized(d.scriptLabel, lang);
      return {
        id: rec.id,
        slug: rec.slug,
        name: name.text,
        summary: summary.text,
        clanTerm: clanTerm.text,
        kinshipSystem: kinshipSystem.text,
        scriptVariant: d.scriptVariant,
        scriptLabel: scriptLabel.text,
        colorLightHex: d.colorLightHex,
        colorDarkHex: d.colorDarkHex,
        center: d.center,
        mvpReady: Boolean(d.mvpReady),
        locale: lang,
        isFallbackLocale: name.isFallbackLocale || summary.isFallbackLocale,
      };
    });
  }

  getPuakDetail(slug: string, lang: 'id' | 'en') {
    const rec = this.getPublishedBySlug('puak', slug);
    const d = rec.data as Record<string, any>;
    const name = this.store.resolveLocalized(d.name, lang);
    const summary = this.store.resolveLocalized(d.summary, lang);
    return {
      id: rec.id,
      slug: rec.slug,
      name: name.text,
      summary: summary.text,
      clanTerm: this.store.resolveLocalized(d.clanTerm, lang).text,
      kinshipSystem: this.store.resolveLocalized(d.kinshipSystem, lang).text,
      scriptVariant: d.scriptVariant,
      scriptLabel: this.store.resolveLocalized(d.scriptLabel, lang).text,
      colorLightHex: d.colorLightHex,
      colorDarkHex: d.colorDarkHex,
      center: d.center,
      mvpReady: Boolean(d.mvpReady),
      sources: this.resolveSources(rec.sourceIds),
      verificationStatus: rec.verificationStatus,
      expertVerifierName: rec.expertVerifierName,
      locale: lang,
      isFallbackLocale: name.isFallbackLocale || summary.isFallbackLocale,
    };
  }

  getPlaces(params: {
    bbox?: string;
    zoom?: number;
    layers?: string;
    puak?: string;
    includeCrossPuak?: boolean;
    lang: 'id' | 'en';
  }) {
    const allowedLayers = params.layers
      ? new Set(params.layers.split(',').map((s) => s.trim()).filter(Boolean))
      : null;
    const includeCross = params.includeCrossPuak ?? true;

    let minLng = -180,
      minLat = -90,
      maxLng = 180,
      maxLat = 90;
    if (params.bbox) {
      const parts = params.bbox.split(',').map(Number);
      if (parts.length === 4 && parts.every(Number.isFinite)) {
        // Snap/quantize bbox ke 0.05 derajat agar ramah cache
        minLng = Math.floor(parts[0] * 20) / 20;
        minLat = Math.floor(parts[1] * 20) / 20;
        maxLng = Math.ceil(parts[2] * 20) / 20;
        maxLat = Math.ceil(parts[3] * 20) / 20;
      }
    }

    const features = this.listPublished('place')
      .filter((rec) => {
        const d = rec.data as Record<string, any>;
        if (d.lng < minLng || d.lng > maxLng || d.lat < minLat || d.lat > maxLat) return false;
        if (!includeCross && d.isCrossPuak) return false;
        if (params.puak) {
          const slugs: string[] = d.puakSlugs ?? [];
          if (!slugs.includes(params.puak) && !(includeCross && d.isCrossPuak)) return false;
        }
        const linkedIds = this.store.placeContents.get(rec.id) ?? new Set<string>();
        const types = new Set(
          [...linkedIds]
            .map((cid) => this.store.contents.get(cid))
            .filter((c): c is ContentRecord => Boolean(c && c.status === 'published'))
            .map((c) => c.contentType),
        );
        if (allowedLayers && allowedLayers.size > 0) {
          return [...types].some((t) => allowedLayers.has(t));
        }
        return true;
      })
      .map((rec) => {
        const d = rec.data as Record<string, any>;
        const linkedIds = this.store.placeContents.get(rec.id) ?? new Set<string>();
        const contentTypes = [
          ...new Set(
            [...linkedIds]
              .map((cid) => this.store.contents.get(cid))
              .filter((c): c is ContentRecord => Boolean(c && c.status === 'published'))
              .map((c) => c.contentType),
          ),
        ];
        const name = this.store.resolveLocalized(d.name, params.lang);
        return {
          id: rec.id,
          slug: rec.slug,
          name: name.text,
          kind: d.kind,
          isCrossPuak: Boolean(d.isCrossPuak),
          puakSlugs: d.puakSlugs ?? [],
          lat: d.lat,
          lng: d.lng,
          elevationM: d.elevationM,
          contentTypes,
          contentCount: linkedIds.size,
        };
      });

    return { items: features, zoom: params.zoom ?? 9 };
  }

  getPlaceDetail(slug: string, lang: 'id' | 'en') {
    const rec = this.getPublishedBySlug('place', slug);
    const d = rec.data as Record<string, any>;
    const name = this.store.resolveLocalized(d.name, lang);
    const desc = this.store.resolveLocalized(d.description, lang);
    return {
      id: rec.id,
      slug: rec.slug,
      name: name.text,
      kind: d.kind,
      isCrossPuak: Boolean(d.isCrossPuak),
      puakSlugs: d.puakSlugs ?? [],
      lat: d.lat,
      lng: d.lng,
      elevationM: d.elevationM,
      description: desc.text,
      sources: this.resolveSources(rec.sourceIds),
      verificationStatus: rec.verificationStatus,
      locale: lang,
      isFallbackLocale: name.isFallbackLocale || desc.isFallbackLocale,
    };
  }

  getPlaceContent(slug: string, type: string | undefined, cursor: string | undefined, lang: 'id' | 'en') {
    const place = this.getPublishedBySlug('place', slug);
    const linked = [...(this.store.placeContents.get(place.id) ?? new Set<string>())]
      .map((id) => this.store.contents.get(id))
      .filter((c): c is ContentRecord => Boolean(c && c.status === 'published'))
      .filter((c) => (!type ? true : c.contentType === type));

    const offset = cursor ? Math.max(0, Number(Buffer.from(cursor, 'base64url').toString('utf8')) || 0) : 0;
    const limit = 20;
    const page = linked.slice(offset, offset + limit).map((item) => this.serializeSummary(item, lang));
    const nextCursor =
      offset + limit < linked.length
        ? Buffer.from(String(offset + limit), 'utf8').toString('base64url')
        : null;

    return { placeSlug: place.slug, items: page, nextCursor };
  }

  getClans(params: { puak?: string; q?: string; initial?: string; cursor?: string }) {
    const q = params.q?.trim().toLowerCase();
    const initial = params.initial?.trim().toUpperCase();
    let list = this.listPublished('clan');
    if (params.puak) {
      list = list.filter((c) => ((c.data.puakSlugs as string[]) ?? []).includes(params.puak!));
    }
    if (initial) {
      list = list.filter((c) => String(c.data.name).toUpperCase().startsWith(initial));
    }
    if (q) {
      list = list.filter((c) => {
        const name = String(c.data.name).toLowerCase();
        const aliases = ((c.data.aliases as string[]) ?? []).map((a) => a.toLowerCase());
        return (
          name.includes(q) ||
          aliases.some((a) => a.includes(q)) ||
          this.fuzzyScore(q, name) >= 0.45 ||
          aliases.some((a) => this.fuzzyScore(q, a) >= 0.45)
        );
      });
    }
    list.sort((a, b) => String(a.data.name).localeCompare(String(b.data.name)));
    const offset = params.cursor ? Math.max(0, Number(Buffer.from(params.cursor, 'base64url').toString('utf8')) || 0) : 0;
    const limit = 30;
    const items = list.slice(offset, offset + limit).map((c) => ({
      id: c.id,
      slug: c.slug,
      name: c.data.name,
      aliases: c.data.aliases,
      puakSlugs: c.data.puakSlugs,
      originPlace: c.data.originPlace,
    }));
    const nextCursor =
      offset + limit < list.length
        ? Buffer.from(String(offset + limit), 'utf8').toString('base64url')
        : null;
    return { items, total: list.length, nextCursor };
  }

  getClanDetail(slug: string) {
    const rec = this.getPublishedBySlug('clan', slug);
    const d = rec.data as Record<string, any>;
    const relatedChildren = this.listPublished('clan')
      .filter((c) => c.data.parentSlug === rec.slug)
      .map((c) => ({ slug: c.slug, name: c.data.name }));
    return {
      id: rec.id,
      slug: rec.slug,
      name: d.name,
      aliases: d.aliases ?? [],
      puakSlugs: d.puakSlugs ?? [],
      originPlace: d.originPlace,
      parentSlug: d.parentSlug,
      children: relatedChildren,
      originStory: d.story,
      sources: this.resolveSources(rec.sourceIds),
      verificationStatus: rec.verificationStatus,
      expertVerifierName: rec.expertVerifierName,
    };
  }

  getClanTree(slug: string) {
    const clans = this.listPublished('clan');
    const bySlug = new Map(clans.map((c) => [c.slug, c]));
    const target = bySlug.get(slug);
    if (!target) {
      throw new NotFoundException({ code: 'not_found', detail: `clan '${slug}' tidak ditemukan.` });
    }

    const ancestors: Array<{ slug: string; name: string; puakSlugs: string[] }> = [];
    let curParentSlug = target.data.parentSlug as string | null;
    const seen = new Set<string>([target.slug]);
    while (curParentSlug && !seen.has(curParentSlug)) {
      seen.add(curParentSlug);
      const p = bySlug.get(curParentSlug);
      if (!p) break;
      ancestors.unshift({ slug: p.slug, name: String(p.data.name), puakSlugs: (p.data.puakSlugs as string[]) ?? [] });
      curParentSlug = p.data.parentSlug as string | null;
    }

    const siblings = target.data.parentSlug
      ? clans
          .filter((c) => c.slug !== target.slug && c.data.parentSlug === target.data.parentSlug)
          .map((c) => ({ slug: c.slug, name: String(c.data.name), puakSlugs: (c.data.puakSlugs as string[]) ?? [] }))
      : [];

    const children = clans
      .filter((c) => c.data.parentSlug === target.slug)
      .map((c) => ({
        slug: c.slug,
        name: String(c.data.name),
        puakSlugs: (c.data.puakSlugs as string[]) ?? [],
        grandchildren: clans
          .filter((gc) => gc.data.parentSlug === c.slug)
          .map((gc) => ({ slug: gc.slug, name: String(gc.data.name) })),
      }));

    return {
      node: {
        slug: target.slug,
        name: String(target.data.name),
        puakSlugs: (target.data.puakSlugs as string[]) ?? [],
        originPlace: String(target.data.originPlace),
        lineageGroup: (target.data.lineageGroup as string | undefined) ?? undefined,
        subBranches: (target.data.subBranches as string[] | undefined) ?? [],
      },
      ancestors,
      siblings,
      children,
      padanClans: (target.data.padanClans as Array<{ slug?: string; name: string; note: string }> | undefined) ?? [],
      relatedClans: ((target.data.relatedClans as string[] | undefined) ?? [])
        .map((rs) => bySlug.get(rs))
        .filter((rc): rc is ContentRecord => Boolean(rc))
        .map((rc) => ({ slug: rc.slug, name: String(rc.data.name), puakSlugs: (rc.data.puakSlugs as string[]) ?? [] })),
      historicalOnlyNotice:
        'Pohon silsilah hanya memuat leluhur historis & rumpun marga tradisional, bukan data silsilah pribadi orang hidup.',
    };
  }

  getGuidedTours(params: { puak?: string; lang: 'id' | 'en' }) {
    let tours = this.store.seed.guidedTours;
    if (params.puak) tours = tours.filter((t) => t.puakSlug === params.puak);
    return {
      items: tours.map((t) => ({
        slug: t.slug,
        puakSlug: t.puakSlug,
        durationMinutes: t.durationMinutes,
        title: this.store.resolveLocalized(t.title, params.lang).text,
        description: this.store.resolveLocalized(t.description, params.lang).text,
        stopCount: t.stops.length,
      })),
    };
  }

  getGuidedTourDetail(slug: string, lang: 'id' | 'en') {
    const tour = this.store.seed.guidedTours.find((t) => t.slug === slug);
    if (!tour) {
      throw new NotFoundException({ code: 'not_found', detail: `guided tour '${slug}' tidak ditemukan.` });
    }
    return {
      slug: tour.slug,
      puakSlug: tour.puakSlug,
      durationMinutes: tour.durationMinutes,
      title: this.store.resolveLocalized(tour.title, lang).text,
      description: this.store.resolveLocalized(tour.description, lang).text,
      stops: tour.stops.map((s, idx) => {
        const place = this.store.contents.get(this.store.slugIndex.get(`place:${s.placeSlug}`) ?? '');
        const pData = (place?.data ?? {}) as Record<string, any>;
        return {
          stopOrder: idx + 1,
          placeSlug: s.placeSlug,
          placeName: this.store.resolveLocalized(pData.name, lang).text || s.placeSlug,
          lat: pData.lat ?? 2.6,
          lng: pData.lng ?? 98.8,
          zoom: s.zoom,
          pitch: s.pitch,
          bearing: s.bearing,
          caption: this.store.resolveLocalized(s.caption, lang).text,
        };
      }),
    };
  }

  getQuiz(params: { puak?: string; lang: 'id' | 'en' }) {
    let qs = this.store.seed.quizQuestions;
    if (params.puak) qs = qs.filter((q) => q.puakSlug === params.puak);
    // Kunci jawaban (isCorrect) sengaja TIDAK dikirim pada GET /v1/quiz
    return {
      items: qs.map((q) => ({
        slug: q.slug,
        puakSlug: q.puakSlug,
        topic: q.topic,
        prompt: this.store.resolveLocalized(q.prompt, params.lang).text,
        options: q.options.map((opt, idx) => ({
          optionIndex: idx,
          label: this.store.resolveLocalized(opt, params.lang).text,
        })),
      })),
    };
  }

  submitQuizAnswers(rawBody: unknown, ip: string, lang: 'id' | 'en') {
    const now = Date.now();
    const recent = (this.quizRateLimit.get(ip) ?? []).filter((ts) => now - ts < 10 * 60 * 1000);
    if (recent.length >= 15) {
      throw new ForbiddenException({
        code: 'rate_limit_exceeded',
        detail: 'Batas pengiriman kuis tercapai (maks. 15 percobaan per 10 menit).',
      });
    }

    const body = rawBody as { answers?: Record<string, number> };
    if (!body?.answers || typeof body.answers !== 'object') {
      throw new BadRequestException({ code: 'validation_error', detail: 'Field answers wajib berupa objek { slug: optionIndex }.' });
    }
    recent.push(now);
    this.quizRateLimit.set(ip, recent);

    const results = this.store.seed.quizQuestions
      .filter((q) => q.slug in body.answers!)
      .map((q) => {
        const chosen = Number(body.answers![q.slug]);
        const opt = q.options[chosen];
        const correctIdx = q.options.findIndex((o) => o.isCorrect);
        const isCorrect = Boolean(opt?.isCorrect);
        const source = this.store.seed.sources.find((s) => s.id === q.sourceId);
        return {
          slug: q.slug,
          chosenIndex: chosen,
          correctIndex: correctIdx,
          isCorrect,
          explanation: this.store.resolveLocalized(q.explanation, lang).text,
          sourceCitation: source?.citation ?? null,
        };
      });

    const score = results.filter((r) => r.isCorrect).length;
    return { score, total: results.length, results };
  }

  getGallery(params: { puak?: string; mediaType?: string; lang: 'id' | 'en' }) {
    let items = this.store.seed.mediaGallery;
    if (params.puak) items = items.filter((m) => m.puakSlug === params.puak);
    if (params.mediaType) items = items.filter((m) => m.mediaType === params.mediaType);
    return {
      items: items.map((m) => ({
        id: m.id,
        slug: m.slug,
        title: this.store.resolveLocalized(m.title, params.lang).text,
        mediaType: m.mediaType,
        puakSlug: m.puakSlug,
        placeSlug: m.placeSlug,
        licenseType: m.licenseType,
        licenseUrl: m.licenseUrl,
        attribution: m.attribution,
        altText: this.store.resolveLocalized(m.altText, params.lang).text,
        caption: this.store.resolveLocalized(m.caption, params.lang).text,
        accentPalette: m.accentPalette,
      })),
    };
  }

  async checkKinship(rawBody: unknown) {
    const body = rawBody as { fromSlug?: string; toSlug?: string };
    const fromSlug = body?.fromSlug?.trim() ?? '';
    const toSlug = body?.toSlug?.trim() ?? '';
    if (!fromSlug || !toSlug) {
      throw new BadRequestException({ code: 'validation_error', detail: 'fromSlug dan toSlug wajib diisi.' });
    }

    const goUrl = process.env.GO_SERVICE_URL;
    if (goUrl) {
      try {
        const res = await fetch(`${goUrl}/internal/kinship/relation`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ fromSlug, toSlug }),
        });
        if (res.ok) {
          return { ...(await res.json()), engine: 'go' as const };
        }
      } catch {
        // Fallback to local graph check if Go HTTP is offline
      }
    }

    const clans = this.listPublished('clan');
    const bySlug = new Map(clans.map((c) => [c.slug, c]));
    const from = bySlug.get(fromSlug);
    const to = bySlug.get(toSlug);
    if (!from || !to) {
      throw new NotFoundException({ code: 'not_found', detail: 'Salah satu slug marga tidak ditemukan.' });
    }

    const sharedPuak = ((from.data.puakSlugs as string[]) ?? []).filter((p) =>
      ((to.data.puakSlugs as string[]) ?? []).includes(p),
    );
    const advisory =
      'Penelusuran ini bersumber dari graf relasi historis tercatat. Untuk penentuan tutur adat (Dongan Tubu, Hula-hula/Kalimbubu/Tondong/Mora, atau Boru/Anak Beru), tetap lakukan validasi dengan tetua adat/narasumber setempat.';

    if (fromSlug === toSlug) {
      return {
        fromSlug,
        toSlug,
        fromName: from.data.name,
        toName: to.data.name,
        connected: true,
        relationType: 'same_clan',
        distance: 0,
        path: [from.data.name],
        sharedPuak,
        summary: `${from.data.name} dan ${to.data.name} merupakan satu marga/merga yang sama (Dongan Sabutuha / Senina).`,
        advisory,
        engine: 'api-fallback' as const,
      };
    }

    const adj = new Map<string, string[]>();
    for (const c of clans) {
      const ps = c.data.parentSlug as string | null;
      if (ps && bySlug.has(ps)) {
        adj.set(c.slug, [...(adj.get(c.slug) ?? []), ps]);
        adj.set(ps, [...(adj.get(ps) ?? []), c.slug]);
      }
    }

    const queue: string[] = [fromSlug];
    const parentOf = new Map<string, string>([[fromSlug, '']]);
    let found = false;
    while (queue.length > 0) {
      const curr = queue.shift()!;
      if (curr === toSlug) {
        found = true;
        break;
      }
      for (const nxt of adj.get(curr) ?? []) {
        if (!parentOf.has(nxt)) {
          parentOf.set(nxt, curr);
          queue.push(nxt);
        }
      }
    }

    if (!found) {
      const fromRelated = new Set<string>([
        ...((from.data.relatedClans as string[] | undefined) ?? []),
        ...((from.data.padanClans as Array<{ slug?: string }> | undefined) ?? []).map((p) => p.slug ?? '').filter(Boolean),
      ]);
      const toRelated = new Set<string>([
        ...((to.data.relatedClans as string[] | undefined) ?? []),
        ...((to.data.padanClans as Array<{ slug?: string }> | undefined) ?? []).map((p) => p.slug ?? '').filter(Boolean),
      ]);
      if (fromRelated.has(toSlug) || toRelated.has(fromSlug)) {
        const padanNote =
          ((from.data.padanClans as Array<{ slug?: string; note?: string }> | undefined) ?? []).find((p) => p.slug === toSlug)?.note ??
          ((to.data.padanClans as Array<{ slug?: string; note?: string }> | undefined) ?? []).find((p) => p.slug === fromSlug)?.note;
        return {
          fromSlug,
          toSlug,
          fromName: from.data.name,
          toName: to.data.name,
          connected: true,
          relationType: 'padan_or_alliance',
          distance: 1,
          commonAncestor: String(from.data.lineageGroup ?? 'Padan & Lintas Puak'),
          path: [String(from.data.name), String(to.data.name)],
          sharedPuak,
          summary:
            padanNote ??
            `${from.data.name} dan ${to.data.name} memiliki tautan kekerabatan adat / padan historis (${sharedPuak.length > 0 ? sharedPuak.join(', ') : 'lintas puak'}).`,
          advisory,
          engine: 'api-fallback' as const,
        };
      }
      return {
        fromSlug,
        toSlug,
        fromName: from.data.name,
        toName: to.data.name,
        connected: false,
        relationType: 'distinct_lineage',
        distance: -1,
        path: [],
        sharedPuak,
        summary:
          sharedPuak.length > 0
            ? `${from.data.name} dan ${to.data.name} berada pada wilayah puak yang sama (${sharedPuak.join(', ')}), namun berbeda garis induk tercatat.`
            : `Tidak ada tautan induk-cabang langsung tercatat antara ${from.data.name} dan ${to.data.name}.`,
        advisory,
        engine: 'api-fallback' as const,
      };
    }

    const slugPath: string[] = [];
    for (let cur = toSlug; cur; cur = parentOf.get(cur) ?? '') {
      slugPath.unshift(cur);
    }
    const namePath = slugPath.map((s) => String(bySlug.get(s)!.data.name));
    const distance = slugPath.length - 1;
    let relationType = 'extended_kin';
    let commonAncestor = namePath[Math.floor(namePath.length / 2)] ?? '';
    if (from.data.parentSlug === toSlug || to.data.parentSlug === fromSlug) {
      relationType = 'direct_lineage';
      commonAncestor = String(to.data.parentSlug === fromSlug ? from.data.name : to.data.name);
    } else if (from.data.parentSlug && from.data.parentSlug === to.data.parentSlug) {
      relationType = 'sibling_rumpun';
      commonAncestor = String(bySlug.get(String(from.data.parentSlug))!.data.name);
    }

    return {
      fromSlug,
      toSlug,
      fromName: from.data.name,
      toName: to.data.name,
      connected: true,
      relationType,
      distance,
      commonAncestor,
      path: namePath,
      sharedPuak,
      summary: `${from.data.name} dan ${to.data.name} terhubung pada garis rumpun ${commonAncestor} (${distance} langkah).`,
      advisory,
      engine: 'api-fallback' as const,
    };
  }

  async convertScript(rawBody: unknown, variantQuery?: string) {
    const body = rawBody as { text?: string; variant?: string };
    const text = body?.text?.trim() ?? '';
    if (!text || text.length > 240) {
      throw new BadRequestException({ code: 'validation_error', detail: 'Teks harus berisi 1–240 karakter.' });
    }
    const variant = (variantQuery ?? body?.variant ?? 'toba').toLowerCase();

    const goUrl = process.env.GO_SERVICE_URL;
    if (goUrl) {
      try {
        const res = await fetch(`${goUrl}/internal/script/convert?variant=${encodeURIComponent(variant)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text, variant }),
        });
        if (res.ok) {
          return { ...(await res.json()), engine: 'go' as const };
        }
      } catch {
        // Fallback below if Go HTTP service is not started
      }
    }

    const killer = variant === 'karo' || variant === 'simalungun' ? '\u1BF3' : '\u1BF2';
    const killerUsed = variant === 'karo' || variant === 'simalungun' ? 'Panongonan (U+1BF3)' : 'Pangolat (U+1BF2)';
    const consMap: Record<string, string> = {
      h: variant === 'simalungun' ? '\u1BC3' : variant === 'mandailing' ? '\u1BC4' : '\u1BC2',
      k: variant === 'mandailing' ? '\u1BC4\u1BE6' : variant === 'simalungun' ? '\u1BC3' : '\u1BC2',
      b: variant === 'karo' ? '\u1BC6' : '\u1BC5',
      p: variant === 'simalungun' ? '\u1BC8' : '\u1BC7',
      n: variant === 'mandailing' ? '\u1BCA' : '\u1BC9',
      w: variant === 'pakpak' ? '\u1BCD' : variant === 'karo' || variant === 'simalungun' ? '\u1BCC' : '\u1BCB',
      g: variant === 'simalungun' ? '\u1BCF' : '\u1BCE',
      j: '\u1BD0',
      d: '\u1BD1',
      r: variant === 'simalungun' ? '\u1BD3' : '\u1BD2',
      m: variant === 'simalungun' ? '\u1BD5' : '\u1BD4',
      t: variant === 'toba' || variant === 'mandailing' ? '\u1BD6' : '\u1BD7',
      s: variant === 'simalungun' ? '\u1BD9' : variant === 'mandailing' ? '\u1BDA' : '\u1BD8',
      c: variant === 'karo' ? '\u1BE1' : variant === 'mandailing' ? '\u1BDA\u1BE6' : '\u1BD8',
      y: variant === 'simalungun' ? '\u1BDC' : '\u1BDB',
      ng: '\u1BDD',
      l: variant === 'simalungun' ? '\u1BDF' : '\u1BDE',
      ny: '\u1BE0',
    };
    const vowMap: Record<string, string> = {
      a: '',
      i: variant === 'karo' ? '\u1BEB' : '\u1BEA',
      u: variant === 'simalungun' ? '\u1BEF' : '\u1BEE',
      e: variant === 'pakpak' ? '\u1BE8' : '\u1BE9',
      o: variant === 'karo' ? '\u1BED' : '\u1BEC',
    };
    const lower = text.toLowerCase();
    let out = '';
    for (let i = 0; i < lower.length; ) {
      const ch = lower[i];
      if (ch === ' ' || ch === '-') {
        out += ' ';
        i++;
        continue;
      }
      if ('aiueo'.includes(ch)) {
        out += ch === 'i' ? '\u1BE4' : ch === 'u' ? '\u1BE5' : `${variant === 'simalungun' ? '\u1BC1' : '\u1BC0'}${vowMap[ch]}`;
        i++;
        continue;
      }
      const pair = lower.slice(i, i + 2);
      const onset = pair === 'ng' || pair === 'ny' ? pair : ch;
      const step = onset.length;
      const mapped = consMap[onset];
      if (!mapped) {
        i += step;
        continue;
      }
      const nxt = lower[i + step];
      if (onset === 'ng' && (!nxt || !'aiueo'.includes(nxt))) {
        out += '\u1BF0';
        i += step;
        continue;
      }
      if (onset === 'h' && (!nxt || !'aiueo'.includes(nxt)) && (variant === 'karo' || variant === 'pakpak' || variant === 'simalungun')) {
        out += '\u1BF1';
        i += step;
        continue;
      }
      out += mapped;
      i += step;
      if (lower[i] && 'aiueo'.includes(lower[i])) {
        out += vowMap[lower[i]];
        i++;
      } else {
        out += killer;
      }
    }
    const codepoints = [...out].filter((c) => c !== ' ').map((c) => `U+${c.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0')}`);
    return {
      variant,
      input: text,
      batak: out,
      codepoints,
      killerUsed,
      notes: `Urutan logis Unicode: konsonan -> anak ni surat -> ${killerUsed}`,
      engine: 'api-fallback' as const,
    };
  }

  getCustoms(params: { puak?: string; category?: string; lang: 'id' | 'en' }) {
    let list = this.listPublished('custom');
    if (params.puak) list = list.filter((c) => c.data.puakSlug === params.puak);
    if (params.category) list = list.filter((c) => c.data.category === params.category);
    return { items: list.map((c) => this.serializeSummary(c, params.lang)) };
  }

  getCustomDetail(slug: string, lang: 'id' | 'en') {
    const rec = this.getPublishedBySlug('custom', slug);
    const d = rec.data as Record<string, any>;
    const title = this.store.resolveLocalized(d.title, lang);
    const body = this.store.resolveLocalized(d.body, lang);
    return {
      id: rec.id,
      slug: rec.slug,
      puakSlug: d.puakSlug,
      category: d.category,
      sensitivity: rec.sensitivity,
      sensitivityNotice: rec.sensitivityNotice
        ? this.store.resolveLocalized(rec.sensitivityNotice, lang).text
        : undefined,
      title: title.text,
      body: body.text,
      placeSlugs: d.placeSlugs ?? [],
      sources: this.resolveSources(rec.sourceIds),
      verificationStatus: rec.verificationStatus,
      locale: lang,
      isFallbackLocale: title.isFallbackLocale || body.isFallbackLocale,
    };
  }

  getSongs(params: { puak?: string }) {
    let list = this.listPublished('song');
    if (params.puak) list = list.filter((s) => s.data.puakSlug === params.puak);
    return {
      items: list.map((s) => this.serializeSong(s)),
    };
  }

  getSongDetail(slug: string) {
    const rec = this.getPublishedBySlug('song', slug);
    return {
      ...this.serializeSong(rec),
      sources: this.resolveSources(rec.sourceIds),
      verificationStatus: rec.verificationStatus,
    };
  }

  getSongLyrics(slug: string) {
    const rec = this.getPublishedBySlug('song', slug);
    if (rec.data.copyrightStatus === 'metadata_link_only') {
      throw new ForbiddenException({
        code: 'copyright_restricted',
        title: 'Hak Cipta Dilindungi',
        detail:
          'Lirik utuh dan berkas audio tidak disediakan untuk lagu berstatus metadata_link_only sesuai UU Hak Cipta No. 28/2014. Gunakan tautan resmi pemegang hak.',
      });
    }
    return {
      slug: rec.slug,
      title: rec.data.title,
      copyrightStatus: rec.data.copyrightStatus,
      lyrics: rec.data.lyricsPublic ?? null,
      note: 'Tersedia dengan atribusi tradisi/pencipta.',
    };
  }

  getHistory(params: { puak?: string; lang: 'id' | 'en' }) {
    const filtered = this.listPublished('history_event').filter((h) => !params.puak || h.data.puakSlug === params.puak);
    filtered.sort((a, b) => Number(a.data.yearStart ?? 0) - Number(b.data.yearStart ?? 0));
    return { items: filtered.map((h) => this.serializeSummary(h, params.lang)) };
  }

  private listFiltered(type: ContentEntityType, puak?: string): ContentRecord[] {
    let list = this.listPublished(type);
    if (puak) {
      list = list.filter((rec) => rec.data.puakSlug === puak);
    }
    return list;
  }

  getUlos(params: { puak?: string; lang: 'id' | 'en' }) {
    const items = this.listFiltered('ulos', params.puak).map((rec) => {
      const d = rec.data as Record<string, any>;
      const title = this.store.resolveLocalized(d.title, params.lang);
      const meaning = this.store.resolveLocalized(d.meaning, params.lang);
      return {
        id: rec.id,
        slug: rec.slug,
        puakSlug: d.puakSlug,
        localTerm: d.localTerm,
        title: title.text,
        meaning: meaning.text,
        placeSlugs: d.placeSlugs ?? [],
        locale: params.lang,
        isFallbackLocale: title.isFallbackLocale || meaning.isFallbackLocale,
      };
    });
    return { items };
  }

  getUlosDetail(slug: string, lang: 'id' | 'en') {
    const rec = this.getPublishedBySlug('ulos', slug);
    const d = rec.data as Record<string, any>;
    const title = this.store.resolveLocalized(d.title, lang);
    const motif = this.store.resolveLocalized(d.motif, lang);
    const meaning = this.store.resolveLocalized(d.meaning, lang);
    const ceremonialUse = this.store.resolveLocalized(d.ceremonialUse, lang);
    return {
      id: rec.id,
      slug: rec.slug,
      puakSlug: d.puakSlug,
      localTerm: d.localTerm,
      title: title.text,
      motif: motif.text,
      meaning: meaning.text,
      ceremonialUse: ceremonialUse.text,
      placeSlugs: d.placeSlugs ?? [],
      sources: this.resolveSources(rec.sourceIds),
      verificationStatus: rec.verificationStatus,
      locale: lang,
      isFallbackLocale: title.isFallbackLocale || meaning.isFallbackLocale,
    };
  }

  getDishes(params: { puak?: string; dietary?: string; lang: 'id' | 'en' }) {
    let list = this.listFiltered('dish', params.puak);
    if (params.dietary) {
      list = list.filter((rec) => rec.data.dietaryStatus === params.dietary);
    }
    return {
      items: list.map((rec) => {
        const d = rec.data as Record<string, any>;
        const title = this.store.resolveLocalized(d.title, params.lang);
        const body = this.store.resolveLocalized(d.body, params.lang);
        return {
          id: rec.id,
          slug: rec.slug,
          puakSlug: d.puakSlug,
          dietaryStatus: d.dietaryStatus,
          title: title.text,
          summary: body.text,
          placeSlugs: d.placeSlugs ?? [],
          locale: params.lang,
          isFallbackLocale: title.isFallbackLocale || body.isFallbackLocale,
        };
      }),
    };
  }

  getDishDetail(slug: string, lang: 'id' | 'en') {
    const rec = this.getPublishedBySlug('dish', slug);
    const d = rec.data as Record<string, any>;
    const title = this.store.resolveLocalized(d.title, lang);
    const ingredients = this.store.resolveLocalized(d.ingredients, lang);
    const body = this.store.resolveLocalized(d.body, lang);
    return {
      id: rec.id,
      slug: rec.slug,
      puakSlug: d.puakSlug,
      dietaryStatus: d.dietaryStatus,
      title: title.text,
      ingredients: ingredients.text,
      body: body.text,
      placeSlugs: d.placeSlugs ?? [],
      sources: this.resolveSources(rec.sourceIds),
      verificationStatus: rec.verificationStatus,
      locale: lang,
      isFallbackLocale: title.isFallbackLocale || body.isFallbackLocale,
    };
  }

  getTourismRoutes(params: { puak?: string; lang: 'id' | 'en' }) {
    return {
      items: this.listFiltered('tourism', params.puak).map((rec) => {
        const d = rec.data as Record<string, any>;
        const title = this.store.resolveLocalized(d.title, params.lang);
        const durationLabel = this.store.resolveLocalized(d.durationLabel, params.lang);
        const body = this.store.resolveLocalized(d.body, params.lang);
        return {
          id: rec.id,
          slug: rec.slug,
          puakSlug: d.puakSlug,
          title: title.text,
          durationLabel: durationLabel.text,
          summary: body.text,
          stops: d.stops ?? [],
          placeSlugs: d.placeSlugs ?? [],
          locale: params.lang,
          isFallbackLocale: title.isFallbackLocale || body.isFallbackLocale,
        };
      }),
    };
  }

  getTourismRouteDetail(slug: string, lang: 'id' | 'en') {
    const rec = this.getPublishedBySlug('tourism', slug);
    const d = rec.data as Record<string, any>;
    const title = this.store.resolveLocalized(d.title, lang);
    const durationLabel = this.store.resolveLocalized(d.durationLabel, lang);
    const bestSeason = d.bestSeason ? this.store.resolveLocalized(d.bestSeason, lang).text : null;
    const tips = this.store.resolveLocalized(d.tips, lang);
    const body = this.store.resolveLocalized(d.body, lang);
    return {
      id: rec.id,
      slug: rec.slug,
      puakSlug: d.puakSlug,
      title: title.text,
      durationLabel: durationLabel.text,
      bestSeason,
      tips: tips.text,
      body: body.text,
      stops: d.stops ?? [],
      placeSlugs: d.placeSlugs ?? [],
      sources: this.resolveSources(rec.sourceIds),
      verificationStatus: rec.verificationStatus,
      locale: lang,
      isFallbackLocale: title.isFallbackLocale || body.isFallbackLocale,
    };
  }

  getFigures(params: { puak?: string; lang: 'id' | 'en' }) {
    return {
      items: this.listFiltered('figure', params.puak).map((rec) => {
        const d = rec.data as Record<string, any>;
        const roleLabel = this.store.resolveLocalized(d.roleLabel, params.lang);
        const bio = this.store.resolveLocalized(d.biography, params.lang);
        return {
          id: rec.id,
          slug: rec.slug,
          puakSlug: d.puakSlug,
          name: d.name,
          lifespan: d.lifespan ?? null,
          roleLabel: roleLabel.text,
          biography: bio.text,
          placeSlugs: d.placeSlugs ?? [],
          locale: params.lang,
          isFallbackLocale: roleLabel.isFallbackLocale || bio.isFallbackLocale,
        };
      }),
    };
  }

  getFigureDetail(slug: string, lang: 'id' | 'en') {
    const rec = this.getPublishedBySlug('figure', slug);
    const d = rec.data as Record<string, any>;
    const roleLabel = this.store.resolveLocalized(d.roleLabel, lang);
    const bio = this.store.resolveLocalized(d.biography, lang);
    return {
      id: rec.id,
      slug: rec.slug,
      puakSlug: d.puakSlug,
      name: d.name,
      lifespan: d.lifespan ?? null,
      roleLabel: roleLabel.text,
      biography: bio.text,
      placeSlugs: d.placeSlugs ?? [],
      sources: this.resolveSources(rec.sourceIds),
      verificationStatus: rec.verificationStatus,
      locale: lang,
      isFallbackLocale: roleLabel.isFallbackLocale || bio.isFallbackLocale,
    };
  }

  getHouses(params: { puak?: string; lang: 'id' | 'en' }) {
    return {
      items: this.listFiltered('house', params.puak).map((rec) => {
        const d = rec.data as Record<string, any>;
        const name = this.store.resolveLocalized(d.name, params.lang);
        const description = this.store.resolveLocalized(d.description, params.lang);
        return {
          id: rec.id,
          slug: rec.slug,
          puakSlug: d.puakSlug,
          name: name.text,
          architectureStyle: d.architectureStyle,
          description: description.text,
          parts: d.parts ?? [],
          placeSlugs: d.placeSlugs ?? [],
          locale: params.lang,
          isFallbackLocale: name.isFallbackLocale || description.isFallbackLocale,
        };
      }),
    };
  }

  getHouseDetail(slug: string, lang: 'id' | 'en') {
    const rec = this.getPublishedBySlug('house', slug);
    const d = rec.data as Record<string, any>;
    const name = this.store.resolveLocalized(d.name, lang);
    const description = this.store.resolveLocalized(d.description, lang);
    return {
      id: rec.id,
      slug: rec.slug,
      puakSlug: d.puakSlug,
      name: name.text,
      architectureStyle: d.architectureStyle,
      description: description.text,
      parts: d.parts ?? [],
      placeSlugs: d.placeSlugs ?? [],
      sources: this.resolveSources(rec.sourceIds),
      verificationStatus: rec.verificationStatus,
      locale: lang,
      isFallbackLocale: name.isFallbackLocale || description.isFallbackLocale,
    };
  }

  getGlossary(params: { puak?: string; q?: string; lang: 'id' | 'en' }) {
    let list = this.listFiltered('glossary', params.puak);
    const q = params.q?.trim().toLowerCase();
    if (q) {
      list = list.filter((rec) => {
        const d = rec.data as Record<string, any>;
        const def = this.store.resolveLocalized(d.definition, params.lang).text.toLowerCase();
        return (
          String(d.term).toLowerCase().includes(q) ||
          ((d.variants as string[]) ?? []).some((v) => v.toLowerCase().includes(q)) ||
          def.includes(q)
        );
      });
    }
    return {
      items: list.map((rec) => {
        const d = rec.data as Record<string, any>;
        const definition = this.store.resolveLocalized(d.definition, params.lang);
        return {
          id: rec.id,
          slug: rec.slug,
          puakSlug: d.puakSlug,
          term: d.term,
          phonetic: d.phonetic ?? null,
          variants: d.variants ?? [],
          definition: definition.text,
          locale: params.lang,
          isFallbackLocale: definition.isFallbackLocale,
        };
      }),
    };
  }

  getGlossaryDetail(slug: string, lang: 'id' | 'en') {
    const rec = this.getPublishedBySlug('glossary', slug);
    const d = rec.data as Record<string, any>;
    const definition = this.store.resolveLocalized(d.definition, lang);
    return {
      id: rec.id,
      slug: rec.slug,
      puakSlug: d.puakSlug,
      term: d.term,
      phonetic: d.phonetic ?? null,
      variants: d.variants ?? [],
      definition: definition.text,
      sources: this.resolveSources(rec.sourceIds),
      verificationStatus: rec.verificationStatus,
      locale: lang,
      isFallbackLocale: definition.isFallbackLocale,
    };
  }

  getHistoryDetail(slug: string, lang: 'id' | 'en') {
    const rec = this.getPublishedBySlug('history_event', slug);
    const d = rec.data as Record<string, any>;
    const title = this.store.resolveLocalized(d.title, lang);
    const body = this.store.resolveLocalized(d.body, lang);
    return {
      id: rec.id,
      slug: rec.slug,
      puakSlug: d.puakSlug,
      title: title.text,
      body: body.text,
      eventDate: d.eventDate ?? null,
      yearStart: d.yearStart ?? null,
      yearEnd: d.yearEnd ?? null,
      eraLabel: d.eraLabel ? this.store.resolveLocalized(d.eraLabel, lang).text : null,
      placeSlugs: d.placeSlugs ?? [],
      sensitivity: rec.sensitivity,
      sensitivityNotice: rec.sensitivityNotice
        ? this.store.resolveLocalized(rec.sensitivityNotice, lang).text
        : undefined,
      sources: this.resolveSources(rec.sourceIds),
      verificationStatus: rec.verificationStatus,
      locale: lang,
      isFallbackLocale: title.isFallbackLocale || body.isFallbackLocale,
    };
  }

  async searchGlobalPg(params: {
    q: string;
    type?: string;
    puak?: string;
    cursor?: string;
    lang: 'id' | 'en';
  }) {
    const pool = this.store.getPool();
    if (!pool) return this.searchGlobal(params);

    const query = params.q.trim();
    if (!query) return { items: [], total: 0, nextCursor: null };

    const puakId = params.puak ? this.store.slugIndex.get(`puak:${params.puak}`) ?? null : null;
    if (params.puak && !puakId) {
      return { items: [], total: 0, nextCursor: null };
    }

    const { rows } = await pool.query<{
      content_id: string;
      content_type: ContentEntityType;
      slug: string;
      title: string;
      score: number;
    }>(
      `
      SELECT
        sd.content_id::text,
        sd.content_type::text AS content_type,
        ci.slug,
        sd.title,
        ROUND(
          GREATEST(
            ts_rank(sd.search_vector, websearch_to_tsquery('simple', $1)),
            similarity(lower(sd.title), lower($1)),
            similarity(lower(sd.aliases_text), lower($1)),
            CASE WHEN lower(sd.title) = lower($1) THEN 1.0
                 WHEN lower(sd.title) LIKE lower($1) || '%' THEN 0.92
                 WHEN lower(sd.title) LIKE '%' || lower($1) || '%' THEN 0.80
                 WHEN lower(sd.aliases_text) LIKE '%' || lower($1) || '%' THEN 0.74
                 ELSE 0.0 END
          )::numeric,
          3
        )::float8 AS score
      FROM search_documents sd
      JOIN content_items ci ON ci.id = sd.content_id
      WHERE sd.status = 'published'
        AND sd.locale = $4
        AND ($2::text IS NULL OR sd.content_type::text = $2)
        AND ($3::uuid IS NULL OR $3 = ANY(sd.puak_ids))
        AND (
          sd.search_vector @@ websearch_to_tsquery('simple', $1)
          OR sd.title ILIKE '%' || $1 || '%'
          OR sd.aliases_text ILIKE '%' || $1 || '%'
          OR similarity(lower(sd.title), lower($1)) >= 0.35
          OR similarity(lower(sd.aliases_text), lower($1)) >= 0.35
        )
      ORDER BY score DESC, sd.content_id ASC
      LIMIT 40
      `,
      [query, params.type ?? null, puakId, params.lang],
    );

    const mapped = rows.map((r) => {
      const rec = this.store.contents.get(r.content_id);
      const d = (rec?.data ?? {}) as Record<string, unknown>;
      const primaryPlaceSlug =
        r.content_type === 'place'
          ? r.slug
          : (d.originPlace as string) || ((d.placeSlugs as string[]) ?? [])[0] || null;
      return {
        contentId: r.content_id,
        contentType: r.content_type,
        slug: r.slug,
        title: r.title,
        primaryPlaceSlug,
        score: r.score,
      };
    });

    return { items: mapped.slice(0, 20), total: mapped.length, nextCursor: null, engine: 'postgres' as const };
  }

  searchGlobal(params: {
    q: string;
    type?: string;
    puak?: string;
    cursor?: string;
    lang: 'id' | 'en';
  }) {
    const query = params.q.trim().toLowerCase();
    if (!query) return { items: [], nextCursor: null };

    const candidates = [...this.store.contents.values()].filter((rec) => {
      if (rec.status !== 'published') return false;
      if (params.type && rec.contentType !== params.type) return false;
      if (params.puak) {
        const d = rec.data as Record<string, any>;
        const matchesPuak =
          d.slug === params.puak ||
          d.puakSlug === params.puak ||
          ((d.puakSlugs as string[]) ?? []).includes(params.puak);
        if (!matchesPuak) return false;
      }
      return true;
    });

    const scored = candidates
      .map((rec) => {
        const d = rec.data as Record<string, any>;
        const title = this.store.resolveLocalized(d.name ?? d.title, params.lang).text;
        const aliases: string[] = d.aliases ?? [];
        const bodyText =
          this.store.resolveLocalized(d.description ?? d.summary ?? d.body, params.lang).text ||
          String(d.story ?? d.desc ?? '');
        const titleLower = title.toLowerCase();

        let score = 0;
        if (titleLower === query) score = 1.0;
        else if (titleLower.startsWith(query)) score = 0.9;
        else if (titleLower.includes(query)) score = 0.78;
        else if (aliases.some((a) => a.toLowerCase().includes(query))) score = 0.72;
        else if (bodyText.toLowerCase().includes(query)) score = 0.55;
        else {
          const fuzzy = Math.max(
            this.fuzzyScore(query, titleLower),
            ...aliases.map((a) => this.fuzzyScore(query, a.toLowerCase())),
          );
          if (fuzzy >= 0.42) score = Number((fuzzy * 0.7).toFixed(3));
        }

        const primaryPlaceSlug =
          rec.contentType === 'place'
            ? rec.slug
            : (d.originPlace as string) || ((d.placeSlugs as string[]) ?? [])[0] || null;

        return {
          contentId: rec.id,
          contentType: rec.contentType,
          slug: rec.slug,
          title,
          primaryPlaceSlug,
          score,
        };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score || a.contentId.localeCompare(b.contentId));

    let startIdx = 0;
    if (params.cursor) {
      try {
        const decoded = JSON.parse(Buffer.from(params.cursor, 'base64url').toString('utf8')) as {
          score: number;
          id: string;
        };
        const idx = scored.findIndex(
          (r) => r.score < decoded.score || (r.score === decoded.score && r.contentId > decoded.id),
        );
        startIdx = idx >= 0 ? idx : scored.length;
      } catch {
        startIdx = 0;
      }
    }

    const limit = 20;
    const page = scored.slice(startIdx, startIdx + limit);
    const last = page[page.length - 1];
    const nextCursor =
      startIdx + limit < scored.length && last
        ? Buffer.from(JSON.stringify({ score: last.score, id: last.contentId }), 'utf8').toString('base64url')
        : null;

    return { items: page, total: scored.length, nextCursor };
  }

  async submitCorrectionPg(rawBody: unknown, ip: string) {
    const created = this.submitCorrection(rawBody, ip);
    const pool = this.store.getPool();
    if (pool) {
      const record = this.store.corrections.get(created.id);
      if (record) {
        await pool.query(
          `INSERT INTO correction_reports (id, content_id, place_id, category, description, reference_url, reporter_email, status)
           VALUES ($1, $2, $3, $4, $5, $6, $7, 'open')`,
          [
            record.id,
            record.contentId ?? null,
            record.placeId ?? null,
            record.category,
            record.description,
            record.referenceUrl ?? null,
            record.reporterEmail ?? null,
          ],
        );
      }
    }
    return created;
  }

  submitCorrection(rawBody: unknown, ip: string) {
    const now = Date.now();
    const recent = (this.correctionRateLimit.get(ip) ?? []).filter((ts) => now - ts < 10 * 60 * 1000);
    if (recent.length >= 5) {
      throw new ForbiddenException({
        code: 'rate_limit_exceeded',
        detail: 'Batas pengiriman laporan koreksi tercapai (maks. 5 laporan per 10 menit).',
      });
    }

    const parsed = CorrectionReportInputSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new BadRequestException({
        code: 'validation_error',
        detail: 'Input laporan koreksi tidak valid.',
        errors: parsed.error.flatten().fieldErrors,
      });
    }

    recent.push(now);
    this.correctionRateLimit.set(ip, recent);

    const id = crypto.randomUUID();
    const record = {
      id,
      contentId: parsed.data.contentId,
      placeId: parsed.data.placeId,
      category: parsed.data.category,
      description: parsed.data.description,
      referenceUrl: parsed.data.referenceUrl || undefined,
      reporterEmail: parsed.data.reporterEmail || undefined,
      status: 'open' as const,
      createdAt: new Date().toISOString(),
    };
    this.store.corrections.set(id, record);
    return { id, status: record.status, createdAt: record.createdAt };
  }

  private serializeSong(rec: ContentRecord) {
    const d = rec.data as Record<string, any>;
    const linkOnly = d.copyrightStatus === 'metadata_link_only';
    return {
      id: rec.id,
      slug: rec.slug,
      title: d.title,
      puakSlug: d.puakSlug,
      composer: d.composer ?? null,
      composerDeathYear: d.composerDeathYear ?? null,
      year: d.year ?? null,
      copyrightStatus: d.copyrightStatus,
      officialUrl: d.officialUrl ?? null,
      description: d.desc ?? null,
      placeSlugs: d.placeSlugs ?? [],
      lyricsAvailable: !linkOnly && Boolean(d.lyricsPublic),
      mediaId: linkOnly ? null : d.mediaId ?? null,
    };
  }

  private serializeSummary(rec: ContentRecord, lang: 'id' | 'en') {
    const d = rec.data as Record<string, any>;
    const title = this.store.resolveLocalized(d.name ?? d.title ?? d.term, lang);
    const summary =
      this.store.resolveLocalized(
        d.description ?? d.summary ?? d.body ?? d.meaning ?? d.biography ?? d.definition,
        lang,
      ).text || String(d.story ?? d.desc ?? '');
    return {
      id: rec.id,
      contentType: rec.contentType,
      slug: rec.slug,
      title: title.text,
      summary,
      sensitivity: rec.sensitivity,
      category: d.category ?? d.dietaryStatus ?? d.localTerm ?? d.architectureStyle ?? undefined,
      copyrightStatus: d.copyrightStatus ?? undefined,
      officialUrl: d.officialUrl ?? undefined,
      eraLabel: d.eraLabel
        ? this.store.resolveLocalized(d.eraLabel, lang).text
        : d.durationLabel
          ? this.store.resolveLocalized(d.durationLabel, lang).text
          : d.lifespan ?? undefined,
    };
  }

  private resolveSources(sourceIds: string[]) {
    return sourceIds
      .map((id) => this.store.seed.sources.find((s) => s.id === id))
      .filter(Boolean);
  }

  private fuzzyScore(a: string, b: string): number {
    if (a.length < 2 || b.length < 2) return 0;
    const bigrams = (s: string) => {
      const set = new Set<string>();
      for (let i = 0; i < s.length - 1; i++) set.add(s.slice(i, i + 2));
      return set;
    };
    const ba = bigrams(a);
    const bb = bigrams(b);
    let overlap = 0;
    for (const bg of ba) if (bb.has(bg)) overlap++;
    return (2 * overlap) / (ba.size + bb.size);
  }
}
