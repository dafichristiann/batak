import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { Pool } from 'pg';
import * as argon2 from 'argon2';
import { CreateBucketCommand, HeadBucketCommand, S3Client } from '@aws-sdk/client-s3';

const DATABASE_DIRECT_URL =
  process.env.DATABASE_DIRECT_URL ??
  'postgresql://tanahbatak_admin:changeme_local_dev_only@127.0.0.1:5433/tanahbatak?sslmode=disable';

const S3_ENDPOINT = process.env.S3_ENDPOINT ?? 'http://127.0.0.1:9000';
const S3_ACCESS_KEY = process.env.S3_ACCESS_KEY ?? 'minioadmin';
const S3_SECRET_KEY = process.env.S3_SECRET_KEY ?? 'minioadmin_secret';

async function ensureS3Buckets() {
  const s3 = new S3Client({
    region: 'us-east-1',
    endpoint: S3_ENDPOINT,
    forcePathStyle: true,
    credentials: { accessKeyId: S3_ACCESS_KEY, secretAccessKey: S3_SECRET_KEY },
  });
  for (const bucket of ['tanahbatak-quarantine', 'tanahbatak-public']) {
    try {
      await s3.send(new HeadBucketCommand({ Bucket: bucket }));
    } catch {
      await s3.send(new CreateBucketCommand({ Bucket: bucket }));
      console.log(`Created S3 bucket: ${bucket}`);
    }
  }
}

async function main() {
  await ensureS3Buckets().catch((e) => console.warn('S3 bucket init warning:', e.message));

  const seedPath = path.resolve(process.cwd(), 'infra/seed/mvp-seed.json');
  const fase2Path = path.resolve(process.cwd(), 'infra/seed/fase2-seed.json');
  const fase3Path = path.resolve(process.cwd(), 'infra/seed/fase3-seed.json');
  const geoPath = path.resolve(process.cwd(), 'services/geodata-cli/raw/puak-boundaries.geojson');
  const seed = JSON.parse(fs.readFileSync(seedPath, 'utf8'));
  const fase2 = fs.existsSync(fase2Path) ? JSON.parse(fs.readFileSync(fase2Path, 'utf8')) : null;
  const fase3 = fs.existsSync(fase3Path) ? JSON.parse(fs.readFileSync(fase3Path, 'utf8')) : null;
  const geo = JSON.parse(fs.readFileSync(geoPath, 'utf8'));
  const geoBySlug = new Map(geo.features.map((f) => [f.properties.slug, f.geometry]));

  const pool = new Pool({ connectionString: DATABASE_DIRECT_URL });
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // 1. Users
    const passHash = await argon2.hash(process.env.DEV_CMS_PASSWORD ?? 'BatakDev#2026!', {
      type: argon2.argon2id,
    });
    const users = [
      ['90000000-0000-4000-8000-000000000001', 'editor@tanahbatak.id', 'Editor Konten', 'editor', false],
      ['90000000-0000-4000-8000-000000000002', 'reviewer@tanahbatak.id', 'Reviewer Adat', 'reviewer', true],
      ['90000000-0000-4000-8000-000000000003', 'admin@tanahbatak.id', 'Admin Kurator', 'admin', true],
    ];
    for (const [id, email, name, role, mfa] of users) {
      await client.query(
        `INSERT INTO users (id, email, password_hash, full_name, role, mfa_enabled)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (email) DO NOTHING`,
        [id, email, passHash, name, role, mfa],
      );
    }

    // 2. Sources
    for (const src of seed.sources) {
      await client.query(
        `INSERT INTO content_sources (id, citation, url, author, year)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (id) DO NOTHING`,
        [src.id, src.citation, src.url ?? null, src.author ?? null, src.year ?? null],
      );
    }
    const defaultSourceId = seed.sources[0].id;
    const reviewerId = '90000000-0000-4000-8000-000000000002';

    const ensureContentItem = async (preferredId, type, slug, sensitivity = 'public') => {
      const existing = await client.query(`SELECT id::text FROM content_items WHERE slug = $1 LIMIT 1`, [slug]);
      const id = existing.rows[0]?.id ?? preferredId ?? crypto.randomUUID();
      if (!existing.rows[0]) {
        await client.query(
          `INSERT INTO content_items (
             id, content_type, slug, status, verification_status, sensitivity,
             verified_by_user_id, expert_verifier_name, verified_at, published_at
           ) VALUES ($1, $2, $3, 'published', 'verified', $4, $5, 'Tim Kurator Tanah Batak', now(), now())
           ON CONFLICT (slug) DO NOTHING`,
          [id, type, slug, sensitivity, reviewerId],
        );
      }
      await client.query(
        `INSERT INTO content_source_links (content_id, source_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
        [id, defaultSourceId],
      );
      return id;
    };

    const enqueueSearch = async (id, type, title, aliases, bodyPlain, puakIds, locale = 'id') => {
      await client.query(
        `INSERT INTO outbox_events (aggregate_id, event_type, payload)
         VALUES ($1, 'content.published', $2::jsonb)`,
        [
          id,
          JSON.stringify({
            locale,
            content_type: type,
            status: 'published',
            sensitivity: 'public',
            title,
            aliases: aliases ?? [],
            body_plain: bodyPlain ?? '',
            puak_ids: (puakIds ?? []).filter(Boolean),
          }),
        ],
      );
    };

    const enqueueBilingualSearch = async (id, type, titleObj, aliases, bodyObj, puakIds) => {
      const idTitle = typeof titleObj === 'string' ? titleObj : titleObj?.id ?? '';
      const enTitle = typeof titleObj === 'string' ? titleObj : titleObj?.en || idTitle;
      const idBody = typeof bodyObj === 'string' ? bodyObj : bodyObj?.id ?? '';
      const enBody = typeof bodyObj === 'string' ? bodyObj : bodyObj?.en || idBody;
      await enqueueSearch(id, type, idTitle, aliases, idBody, puakIds, 'id');
      await enqueueSearch(id, type, enTitle, aliases, enBody, puakIds, 'en');
    };

    // 3. Puak (6)
    const puakIdBySlug = new Map();
    for (const p of seed.puak) {
      const id = await ensureContentItem(p.id, 'puak', p.slug);
      puakIdBySlug.set(p.slug, id);
      const geom = geoBySlug.get(p.slug);
      await client.query(
        `INSERT INTO puak (
           id, name, clan_term, kinship_system, script_variant, script_label,
           summary, boundary, color_light_hex, color_dark_hex
         ) VALUES (
           $1, $2::jsonb, $3::jsonb, $4::jsonb, $5, $6::jsonb,
           $7::jsonb, ST_SetSRID(ST_GeomFromGeoJSON($8), 4326), $9, $10
         )
         ON CONFLICT (id) DO UPDATE SET
           name = EXCLUDED.name,
           clan_term = EXCLUDED.clan_term,
           kinship_system = EXCLUDED.kinship_system,
           summary = EXCLUDED.summary`,
        [
          id,
          JSON.stringify(p.name),
          JSON.stringify(p.clanTerm),
          JSON.stringify(p.kinshipSystem),
          p.scriptVariant,
          JSON.stringify(p.scriptLabel),
          JSON.stringify(p.summary),
          JSON.stringify(geom),
          p.colorLightHex,
          p.colorDarkHex,
        ],
      );
      await enqueueBilingualSearch(id, 'puak', p.name, [], p.summary, [id]);
    }

    // 4. Places (23 lintas 6 puak)
    const placeIdBySlug = new Map();
    for (const pl of seed.places) {
      const id = await ensureContentItem(pl.id, 'place', pl.slug);
      placeIdBySlug.set(pl.slug, id);
      await client.query(
        `INSERT INTO places (id, name, kind, is_cross_puak, location, elevation_m, description)
         VALUES ($1, $2::jsonb, $3, $4, ST_SetSRID(ST_MakePoint($5, $6), 4326), $7, $8::jsonb)
         ON CONFLICT (id) DO UPDATE SET
           name = EXCLUDED.name,
           description = EXCLUDED.description`,
        [
          id,
          JSON.stringify(pl.name),
          pl.kind,
          pl.isCrossPuak,
          pl.lng,
          pl.lat,
          pl.elevationM ?? null,
          JSON.stringify(pl.description),
        ],
      );
      const pids = [];
      for (let i = 0; i < pl.puakSlugs.length; i++) {
        const pid = puakIdBySlug.get(pl.puakSlugs[i]);
        if (pid) {
          pids.push(pid);
          await client.query(
            `INSERT INTO place_puak (place_id, puak_id, is_primary) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING`,
            [id, pid, i === 0],
          );
        }
      }
      await enqueueBilingualSearch(id, 'place', pl.name, [], pl.description, pids);
    }

    // 5. Clans (30) + Relations + Places
    const clanIdBySlug = new Map();
    for (const c of seed.clans) {
      const id = await ensureContentItem(null, 'clan', c.slug);
      clanIdBySlug.set(c.slug, id);
      await client.query(
        `INSERT INTO clans (id, name, aliases, origin_story)
         VALUES ($1, $2, $3, $4::jsonb) ON CONFLICT (id) DO NOTHING`,
        [id, c.name, c.aliases, JSON.stringify({ id: c.story })],
      );
      const pids = [];
      for (let i = 0; i < c.puakSlugs.length; i++) {
        const pid = puakIdBySlug.get(c.puakSlugs[i]);
        if (pid) {
          pids.push(pid);
          await client.query(
            `INSERT INTO clan_puak (clan_id, puak_id, is_origin) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING`,
            [id, pid, i === 0],
          );
        }
      }
      const plId = placeIdBySlug.get(c.originPlace);
      if (plId) {
        await client.query(
          `INSERT INTO clan_places (clan_id, place_id, role) VALUES ($1, $2, 'origin') ON CONFLICT DO NOTHING`,
          [id, plId],
        );
        await client.query(
          `INSERT INTO place_content (place_id, content_id, sort_order) VALUES ($1, $2, 1) ON CONFLICT DO NOTHING`,
          [plId, id],
        );
      }
      await enqueueBilingualSearch(id, 'clan', c.name, c.aliases, c.story, pids);
    }
    for (const c of seed.clans) {
      if (c.parentSlug) {
        const parentId = clanIdBySlug.get(c.parentSlug);
        const childId = clanIdBySlug.get(c.slug);
        if (parentId && childId) {
          await client.query(
            `INSERT INTO clan_relations (parent_id, child_id, relation) VALUES ($1, $2, 'descendant') ON CONFLICT DO NOTHING`,
            [parentId, childId],
          );
        }
      }
    }

    // 6. Customs (10)
    for (const cu of seed.customs) {
      const id = await ensureContentItem(null, 'custom', cu.slug, cu.sensitivity);
      const pid = puakIdBySlug.get(cu.puakSlug);
      await client.query(
        `INSERT INTO customs (id, puak_id, category, title, body)
         VALUES ($1, $2, $3, $4::jsonb, $5::jsonb) ON CONFLICT (id) DO NOTHING`,
        [id, pid, cu.category, JSON.stringify(cu.title), JSON.stringify(cu.body)],
      );
      for (const ps of cu.placeSlugs) {
        const plId = placeIdBySlug.get(ps);
        if (plId) {
          await client.query(
            `INSERT INTO place_content (place_id, content_id, sort_order) VALUES ($1, $2, 2) ON CONFLICT DO NOTHING`,
            [plId, id],
          );
        }
      }
      await enqueueBilingualSearch(id, 'custom', cu.title, [], cu.body, [pid]);
    }

    // 7. Songs (10)
    for (const s of seed.songs) {
      const id = await ensureContentItem(null, 'song', s.slug);
      const pid = puakIdBySlug.get(s.puakSlug);
      await client.query(
        `INSERT INTO songs (id, title, puak_id, composer, composer_death_year, year, copyright_status, official_url, description)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb) ON CONFLICT (id) DO NOTHING`,
        [
          id,
          s.title,
          pid,
          s.composer ?? null,
          s.composerDeathYear ?? null,
          s.year ?? null,
          s.copyrightStatus,
          s.officialUrl ?? null,
          JSON.stringify({ id: s.desc }),
        ],
      );
      for (const ps of s.placeSlugs) {
        const plId = placeIdBySlug.get(ps);
        if (plId) {
          await client.query(
            `INSERT INTO place_content (place_id, content_id, sort_order) VALUES ($1, $2, 3) ON CONFLICT DO NOTHING`,
            [plId, id],
          );
        }
      }
      await enqueueBilingualSearch(id, 'song', s.title, [], s.desc, [pid]);
    }

    // 8. History Events (10)
    for (const h of seed.historyEvents) {
      const pid = puakIdBySlug.get(h.puakSlug);
      const sensitivity = h.slug === 'ugamo-malim-hutatinggi' ? 'sacred_restricted' : 'public';
      const id = await ensureContentItem(null, 'history_event', h.slug, sensitivity);
      await client.query(
        `INSERT INTO history_events (id, puak_id, title, body, event_date, year_start, year_end, era_label)
         VALUES ($1, $2, $3::jsonb, $4::jsonb, $5, $6, $7, $8::jsonb) ON CONFLICT (id) DO NOTHING`,
        [
          id,
          pid,
          JSON.stringify(h.title),
          JSON.stringify(h.body),
          h.eventDate ?? null,
          h.yearStart ?? null,
          h.yearEnd ?? null,
          h.eraLabel ? JSON.stringify(h.eraLabel) : null,
        ],
      );
      for (const ps of h.placeSlugs) {
        const plId = placeIdBySlug.get(ps);
        if (plId) {
          await client.query(
            `INSERT INTO place_content (place_id, content_id, sort_order) VALUES ($1, $2, 4) ON CONFLICT DO NOTHING`,
            [plId, id],
          );
        }
      }
      await enqueueBilingualSearch(id, 'history_event', h.title, [], h.body, [pid]);
    }

    // 9. Fase 2 Expansion Entities (F-12, F-13, F-14, F-15, F-17, F-27)
    if (fase2) {
      const linkPlaces = async (placeSlugs, contentId, sortOrder) => {
        for (const ps of placeSlugs ?? []) {
          const plId = placeIdBySlug.get(ps);
          if (plId) {
            await client.query(
              `INSERT INTO place_content (place_id, content_id, sort_order) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING`,
              [plId, contentId, sortOrder],
            );
          }
        }
      };

      for (const u of fase2.ulos ?? []) {
        const id = await ensureContentItem(null, 'ulos', u.slug);
        const pid = puakIdBySlug.get(u.puakSlug);
        await client.query(
          `INSERT INTO ulos (id, puak_id, local_term, title, motif, meaning, ceremonial_use)
           VALUES ($1, $2, $3, $4::jsonb, $5::jsonb, $6::jsonb, $7::jsonb)
           ON CONFLICT (id) DO UPDATE SET title = EXCLUDED.title, meaning = EXCLUDED.meaning`,
          [id, pid, u.localTerm, JSON.stringify(u.title), JSON.stringify(u.motif), JSON.stringify(u.meaning), JSON.stringify(u.ceremonialUse)],
        );
        await linkPlaces(u.placeSlugs, id, 5);
        await enqueueBilingualSearch(id, 'ulos', u.title, [u.localTerm], u.meaning, [pid]);
      }

      for (const d of fase2.dishes ?? []) {
        const id = await ensureContentItem(null, 'dish', d.slug);
        const pid = puakIdBySlug.get(d.puakSlug);
        await client.query(
          `INSERT INTO dishes (id, puak_id, title, dietary_status, ingredients, body)
           VALUES ($1, $2, $3::jsonb, $4, $5::jsonb, $6::jsonb)
           ON CONFLICT (id) DO UPDATE SET title = EXCLUDED.title, body = EXCLUDED.body`,
          [id, pid, JSON.stringify(d.title), d.dietaryStatus, JSON.stringify(d.ingredients), JSON.stringify(d.body)],
        );
        await linkPlaces(d.placeSlugs, id, 6);
        await enqueueBilingualSearch(id, 'dish', d.title, [], d.body, [pid]);
      }

      for (const tr of fase2.tourismRoutes ?? []) {
        const id = await ensureContentItem(null, 'tourism', tr.slug);
        const pid = puakIdBySlug.get(tr.puakSlug);
        await client.query(
          `INSERT INTO tourism_routes (id, puak_id, title, duration_label, best_season, tips, body, stops)
           VALUES ($1, $2, $3::jsonb, $4::jsonb, $5::jsonb, $6::jsonb, $7::jsonb, $8::jsonb)
           ON CONFLICT (id) DO UPDATE SET title = EXCLUDED.title, body = EXCLUDED.body`,
          [
            id,
            pid,
            JSON.stringify(tr.title),
            JSON.stringify(tr.durationLabel),
            tr.bestSeason ? JSON.stringify(tr.bestSeason) : null,
            JSON.stringify(tr.tips),
            JSON.stringify(tr.body),
            JSON.stringify(tr.stops ?? []),
          ],
        );
        await linkPlaces(tr.placeSlugs, id, 7);
        await enqueueBilingualSearch(id, 'tourism', tr.title, [], tr.body, [pid]);
      }

      for (const fg of fase2.figures ?? []) {
        const id = await ensureContentItem(null, 'figure', fg.slug);
        const pid = puakIdBySlug.get(fg.puakSlug);
        await client.query(
          `INSERT INTO figures (id, puak_id, name, lifespan, role_label, biography)
           VALUES ($1, $2, $3, $4, $5::jsonb, $6::jsonb)
           ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, biography = EXCLUDED.biography`,
          [id, pid, fg.name, fg.lifespan ?? null, JSON.stringify(fg.roleLabel), JSON.stringify(fg.biography)],
        );
        await linkPlaces(fg.placeSlugs, id, 8);
        await enqueueBilingualSearch(id, 'figure', fg.name, [], fg.biography, [pid]);
      }

      for (const hs of fase2.houses ?? []) {
        const id = await ensureContentItem(null, 'house', hs.slug);
        const pid = puakIdBySlug.get(hs.puakSlug);
        await client.query(
          `INSERT INTO houses (id, puak_id, name, architecture_style, description, parts)
           VALUES ($1, $2, $3::jsonb, $4, $5::jsonb, $6::jsonb)
           ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description`,
          [id, pid, JSON.stringify(hs.name), hs.architectureStyle, JSON.stringify(hs.description), JSON.stringify(hs.parts ?? [])],
        );
        await linkPlaces(hs.placeSlugs, id, 9);
        await enqueueBilingualSearch(id, 'house', hs.name, [hs.architectureStyle], hs.description, [pid]);
      }

      for (const gl of fase2.glossaryTerms ?? []) {
        const id = await ensureContentItem(null, 'glossary', gl.slug);
        const pid = puakIdBySlug.get(gl.puakSlug);
        await client.query(
          `INSERT INTO glossary_terms (id, puak_id, term, phonetic, variants, definition)
           VALUES ($1, $2, $3, $4, $5::jsonb, $6::jsonb)
           ON CONFLICT (id) DO UPDATE SET term = EXCLUDED.term, definition = EXCLUDED.definition`,
          [id, pid, gl.term, gl.phonetic ?? null, JSON.stringify(gl.variants ?? []), JSON.stringify(gl.definition)],
        );
        await enqueueBilingualSearch(id, 'glossary', gl.term, gl.variants, gl.definition, [pid]);
      }
    }

    // 10. Fase 3 Features (Guided Tours F-21 + Quiz Questions F-20)
    if (fase3) {
      for (const gt of fase3.guidedTours ?? []) {
        const id = await ensureContentItem(null, 'tourism', gt.slug);
        const pid = gt.puakSlug ? puakIdBySlug.get(gt.puakSlug) ?? null : null;
        await client.query(
          `INSERT INTO guided_tours (id, puak_id, title, description, duration_minutes)
           VALUES ($1, $2, $3::jsonb, $4::jsonb, $5)
           ON CONFLICT (id) DO UPDATE SET title = EXCLUDED.title, description = EXCLUDED.description`,
          [id, pid, JSON.stringify(gt.title), JSON.stringify(gt.description), gt.durationMinutes ?? 10],
        );
        for (let idx = 0; idx < (gt.stops ?? []).length; idx++) {
          const st = gt.stops[idx];
          const plId = placeIdBySlug.get(st.placeSlug);
          if (plId) {
            await client.query(
              `INSERT INTO guided_tour_stops (tour_id, stop_order, place_id, caption, camera_pose)
               VALUES ($1, $2, $3, $4::jsonb, $5::jsonb)
               ON CONFLICT (tour_id, stop_order) DO UPDATE SET caption = EXCLUDED.caption, camera_pose = EXCLUDED.camera_pose`,
              [id, idx + 1, plId, JSON.stringify(st.caption), JSON.stringify({ zoom: st.zoom, pitch: st.pitch, bearing: st.bearing })],
            );
          }
        }
      }

      for (const qq of fase3.quizQuestions ?? []) {
        const id = await ensureContentItem(null, 'custom', qq.slug);
        const pid = qq.puakSlug ? puakIdBySlug.get(qq.puakSlug) ?? null : null;
        await client.query(
          `INSERT INTO quiz_questions (id, puak_id, topic, prompt, explanation, source_id)
           VALUES ($1, $2, $3, $4::jsonb, $5::jsonb, $6)
           ON CONFLICT (id) DO UPDATE SET prompt = EXCLUDED.prompt, explanation = EXCLUDED.explanation`,
          [id, pid, qq.topic, JSON.stringify(qq.prompt), JSON.stringify(qq.explanation), qq.sourceId ?? defaultSourceId],
        );
        await client.query(`DELETE FROM quiz_options WHERE question_id = $1`, [id]);
        for (let idx = 0; idx < (qq.options ?? []).length; idx++) {
          const opt = qq.options[idx];
          await client.query(
            `INSERT INTO quiz_options (question_id, option_order, label, is_correct)
             VALUES ($1, $2, $3::jsonb, $4)`,
            [id, idx + 1, JSON.stringify({ id: opt.id, en: opt.en ?? opt.id }), Boolean(opt.isCorrect)],
          );
        }
      }
    }

    await client.query('COMMIT');
    console.log('Seed PostgreSQL + PostGIS + Fase 2 + Fase 3 + Outbox selesai dengan sukses!');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
