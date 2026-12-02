-- 000001_init_schema.up.sql
-- Tanah Batak — Skema Inti PostgreSQL 16 + PostGIS 3.4 (Sesuai PRD v0.3 Bagian 9)

CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS unaccent;
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TYPE content_status AS ENUM ('draft', 'review', 'published', 'archived');
CREATE TYPE verification_status AS ENUM ('unverified', 'pending', 'verified', 'disputed');
CREATE TYPE sensitivity_level AS ENUM ('public', 'culturally_sensitive', 'sacred_restricted');
CREATE TYPE content_entity_type AS ENUM (
  'puak', 'place', 'clan', 'custom', 'song', 'history_event', 'ulos', 'dish', 'tourism', 'figure', 'house'
);
CREATE TYPE song_copyright_status AS ENUM (
  'public_domain', 'traditional_ebt', 'licensed', 'metadata_link_only'
);

-- Pengguna, MFA, & Refresh Token Rotation
CREATE TABLE users (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email                 text UNIQUE NOT NULL,
  password_hash         text NOT NULL,
  full_name             text NOT NULL,
  role                  text NOT NULL CHECK (role IN ('editor', 'reviewer', 'admin')),
  mfa_enabled           boolean NOT NULL DEFAULT false,
  failed_login_attempts integer NOT NULL DEFAULT 0,
  locked_until          timestamptz,
  is_active             boolean NOT NULL DEFAULT true,
  created_at            timestamptz NOT NULL DEFAULT now(),
  updated_at            timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE user_mfa (
  user_id             uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  totp_secret_enc     text NOT NULL,
  recovery_codes_hash jsonb NOT NULL DEFAULT '[]',
  verified_at         timestamptz
);

CREATE TABLE auth_refresh_tokens (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  family_id      uuid NOT NULL,
  token_hash     text UNIQUE NOT NULL,
  expires_at     timestamptz NOT NULL,
  revoked_at     timestamptz,
  replaced_by_id uuid REFERENCES auth_refresh_tokens(id) ON DELETE SET NULL,
  created_at     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX auth_refresh_user_idx ON auth_refresh_tokens (user_id, expires_at);
CREATE INDEX auth_refresh_family_idx ON auth_refresh_tokens (family_id);

-- Supertype Induk Seluruh Entitas Publik (termasuk Puak & Places)
CREATE TABLE content_items (
  id                   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  content_type         content_entity_type NOT NULL,
  slug                 text UNIQUE NOT NULL,
  status               content_status NOT NULL DEFAULT 'draft',
  verification_status  verification_status NOT NULL DEFAULT 'unverified',
  sensitivity          sensitivity_level NOT NULL DEFAULT 'public',
  sensitivity_notice   jsonb,
  verified_by_user_id  uuid REFERENCES users(id) ON DELETE SET NULL,
  expert_verifier_name text,
  verified_at          timestamptz,
  published_at         timestamptz,
  created_by           uuid REFERENCES users(id) ON DELETE SET NULL,
  updated_by           uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at           timestamptz NOT NULL DEFAULT now(),
  updated_at           timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id, content_type),
  CHECK (status <> 'published' OR verification_status = 'verified')
);
CREATE INDEX content_items_pub_type_idx ON content_items (content_type, published_at DESC, id) WHERE status = 'published';
CREATE INDEX content_items_cms_queue_idx ON content_items (status, verification_status, updated_at DESC);

-- Media (Bucket Karantina -> Clean CDN)
CREATE TABLE media (
  id                     uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  object_key             text UNIQUE NOT NULL,
  mime_type              text NOT NULL CHECK (mime_type IN (
    'image/jpeg','image/png','image/webp','image/avif',
    'audio/mpeg','audio/ogg','audio/mp4','audio/wav'
  )),
  size_bytes             bigint NOT NULL CHECK (size_bytes > 0),
  sha256                 text,
  scan_status            text NOT NULL DEFAULT 'pending' CHECK (scan_status IN ('pending','clean','rejected')),
  is_sensitive           boolean NOT NULL DEFAULT false,
  license_type           text NOT NULL CHECK (license_type IN ('own','written_permission','cc_by','cc_by_sa','public_domain')),
  attribution            text NOT NULL,
  license_url            text,
  written_permission_ref text,
  license_expires_at     date,
  uploaded_by            uuid REFERENCES users(id) ON DELETE SET NULL,
  confirmed_at           timestamptz,
  expires_at             timestamptz NOT NULL DEFAULT (now() + interval '24 hours'),
  created_at             timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX media_pending_scan_idx ON media (created_at) WHERE scan_status = 'pending';
CREATE INDEX media_orphan_expire_idx ON media (expires_at) WHERE confirmed_at IS NULL;

CREATE TABLE content_media (
  content_id uuid REFERENCES content_items(id) ON DELETE CASCADE,
  media_id   uuid REFERENCES media(id) ON DELETE RESTRICT,
  role       text NOT NULL DEFAULT 'gallery' CHECK (role IN ('cover','gallery','audio')),
  caption    jsonb,
  sort_order integer NOT NULL DEFAULT 0,
  PRIMARY KEY (content_id, media_id, role)
);
CREATE INDEX content_media_media_idx ON content_media (media_id);

-- Profil & Batas 6 Puak (Subtipe content_items)
CREATE TABLE puak (
  id              uuid PRIMARY KEY,
  content_type    content_entity_type NOT NULL DEFAULT 'puak' CHECK (content_type = 'puak'),
  name            jsonb NOT NULL CHECK (jsonb_typeof(name) = 'object' AND length(trim(coalesce(name->>'id',''))) > 0),
  clan_term       jsonb NOT NULL DEFAULT '{"id":"Marga","en":"Clan"}',
  kinship_system  jsonb,
  script_variant  text NOT NULL CHECK (script_variant IN ('toba','karo','simalungun','pakpak','mandailing')),
  script_label    jsonb NOT NULL,
  summary         jsonb,
  boundary        geometry(MultiPolygon, 4326),
  color_light_hex text NOT NULL CHECK (color_light_hex ~ '^#[0-9A-Fa-f]{6}$'),
  color_dark_hex  text NOT NULL CHECK (color_dark_hex ~ '^#[0-9A-Fa-f]{6}$'),
  FOREIGN KEY (id, content_type) REFERENCES content_items(id, content_type) ON DELETE CASCADE
);
CREATE INDEX puak_boundary_gix ON puak USING gist (boundary);

-- Lokasi / Hotspot (Subtipe content_items)
CREATE TABLE places (
  id            uuid PRIMARY KEY,
  content_type  content_entity_type NOT NULL DEFAULT 'place' CHECK (content_type = 'place'),
  name          jsonb NOT NULL CHECK (jsonb_typeof(name) = 'object' AND length(trim(coalesce(name->>'id',''))) > 0),
  kind          text NOT NULL CHECK (kind IN ('natural','historic','village','heritage_building','city','hub')),
  is_cross_puak boolean NOT NULL DEFAULT false,
  location      geometry(Point, 4326) NOT NULL,
  elevation_m   integer CHECK (elevation_m IS NULL OR elevation_m BETWEEN -100 AND 5000),
  description   jsonb,
  FOREIGN KEY (id, content_type) REFERENCES content_items(id, content_type) ON DELETE CASCADE
);
CREATE INDEX places_location_gix ON places USING gist (location);

CREATE TABLE place_puak (
  place_id   uuid REFERENCES places(id) ON DELETE CASCADE,
  puak_id    uuid REFERENCES puak(id) ON DELETE RESTRICT,
  is_primary boolean NOT NULL DEFAULT false,
  PRIMARY KEY (place_id, puak_id)
);
CREATE INDEX place_puak_puak_idx ON place_puak (puak_id);

-- Marga / Merga
CREATE TABLE clans (
  id           uuid PRIMARY KEY,
  content_type content_entity_type NOT NULL DEFAULT 'clan' CHECK (content_type = 'clan'),
  name         text NOT NULL,
  aliases      text[] NOT NULL DEFAULT '{}',
  origin_story jsonb,
  FOREIGN KEY (id, content_type) REFERENCES content_items(id, content_type) ON DELETE CASCADE
);
CREATE INDEX clans_name_trgm ON clans USING gin (name gin_trgm_ops);
CREATE INDEX clans_aliases_gin ON clans USING gin (aliases);
CREATE INDEX clans_initial_idx ON clans ((upper(left(name, 1))));

CREATE TABLE clan_puak (
  clan_id   uuid REFERENCES clans(id) ON DELETE CASCADE,
  puak_id   uuid REFERENCES puak(id) ON DELETE RESTRICT,
  is_origin boolean NOT NULL DEFAULT false,
  PRIMARY KEY (clan_id, puak_id)
);
CREATE INDEX clan_puak_puak_idx ON clan_puak (puak_id);

CREATE TABLE clan_relations (
  parent_id uuid REFERENCES clans(id) ON DELETE CASCADE,
  child_id  uuid REFERENCES clans(id) ON DELETE CASCADE,
  relation  text NOT NULL CHECK (relation IN ('descendant', 'rumpun', 'sibling')),
  PRIMARY KEY (parent_id, child_id, relation),
  CHECK (parent_id <> child_id),
  CHECK (relation NOT IN ('sibling','rumpun') OR parent_id < child_id)
);
CREATE INDEX clan_relations_child_idx ON clan_relations (child_id);

CREATE TABLE clan_places (
  clan_id  uuid REFERENCES clans(id) ON DELETE CASCADE,
  place_id uuid REFERENCES places(id) ON DELETE CASCADE,
  role     text NOT NULL CHECK (role IN ('origin', 'settlement')),
  PRIMARY KEY (clan_id, place_id, role)
);
CREATE INDEX clan_places_place_idx ON clan_places (place_id);

-- Adat & Variasi Terpisah per Puak/Marga
CREATE TABLE customs (
  id            uuid PRIMARY KEY,
  content_type  content_entity_type NOT NULL DEFAULT 'custom' CHECK (content_type = 'custom'),
  puak_id       uuid NOT NULL REFERENCES puak(id) ON DELETE RESTRICT,
  clan_id       uuid REFERENCES clans(id) ON DELETE SET NULL,
  variant_of_id uuid REFERENCES customs(id) ON DELETE SET NULL CHECK (variant_of_id <> id),
  category      text NOT NULL CHECK (category IN ('pernikahan','kelahiran','kematian','pesta','kekerabatan')),
  title         jsonb NOT NULL CHECK (jsonb_typeof(title) = 'object' AND length(trim(coalesce(title->>'id',''))) > 0),
  body          jsonb NOT NULL CHECK (jsonb_typeof(body) = 'object'),
  FOREIGN KEY (id, content_type) REFERENCES content_items(id, content_type) ON DELETE CASCADE
);
CREATE INDEX customs_puak_cat_idx ON customs (puak_id, category);
CREATE INDEX customs_clan_idx ON customs (clan_id) WHERE clan_id IS NOT NULL;

-- Lagu & Audit UU Hak Cipta No. 28/2014
CREATE TABLE songs (
  id                  uuid PRIMARY KEY,
  content_type        content_entity_type NOT NULL DEFAULT 'song' CHECK (content_type = 'song'),
  title               text NOT NULL,
  puak_id             uuid NOT NULL REFERENCES puak(id) ON DELETE RESTRICT,
  composer            text,
  composer_death_year integer CHECK (composer_death_year IS NULL OR composer_death_year BETWEEN 1800 AND 2100),
  lyricist            text,
  lyricist_death_year integer CHECK (lyricist_death_year IS NULL OR lyricist_death_year BETWEEN 1800 AND 2100),
  year                integer CHECK (year IS NULL OR year BETWEEN 1800 AND 2100),
  recording_year      integer CHECK (recording_year IS NULL OR recording_year BETWEEN 1900 AND 2100),
  copyright_status    song_copyright_status NOT NULL DEFAULT 'metadata_link_only',
  rights_holder       text,
  official_url        text,
  description         jsonb,
  lyrics_public       jsonb,
  media_id            uuid REFERENCES media(id) ON DELETE SET NULL,
  FOREIGN KEY (id, content_type) REFERENCES content_items(id, content_type) ON DELETE CASCADE,
  CHECK (copyright_status <> 'metadata_link_only' OR (lyrics_public IS NULL AND media_id IS NULL))
);
CREATE INDEX songs_puak_idx ON songs (puak_id);
CREATE INDEX songs_media_idx ON songs (media_id) WHERE media_id IS NOT NULL;

-- Sejarah & Linimasa
CREATE TABLE history_events (
  id           uuid PRIMARY KEY,
  content_type content_entity_type NOT NULL DEFAULT 'history_event' CHECK (content_type = 'history_event'),
  puak_id      uuid REFERENCES puak(id) ON DELETE RESTRICT,
  title        jsonb NOT NULL CHECK (jsonb_typeof(title) = 'object' AND length(trim(coalesce(title->>'id',''))) > 0),
  body         jsonb NOT NULL CHECK (jsonb_typeof(body) = 'object'),
  event_date   date,
  year_start   integer,
  year_end     integer,
  era_label    jsonb,
  FOREIGN KEY (id, content_type) REFERENCES content_items(id, content_type) ON DELETE CASCADE,
  CHECK (year_start IS NULL OR year_end IS NULL OR year_start <= year_end)
);
CREATE INDEX history_events_puak_idx ON history_events (puak_id);
CREATE INDEX history_events_chrono_idx ON history_events (COALESCE(year_start, EXTRACT(YEAR FROM event_date)::integer), event_date);

-- Sumber Sitasi & Tautan Lokasi <-> Konten
CREATE TABLE content_sources (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  citation   text NOT NULL,
  url        text,
  author     text,
  year       integer,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE content_source_links (
  content_id uuid REFERENCES content_items(id) ON DELETE CASCADE,
  source_id  uuid REFERENCES content_sources(id) ON DELETE RESTRICT,
  PRIMARY KEY (content_id, source_id)
);
CREATE INDEX content_source_links_source_idx ON content_source_links (source_id);

CREATE TABLE place_content (
  place_id   uuid REFERENCES places(id) ON DELETE CASCADE,
  content_id uuid REFERENCES content_items(id) ON DELETE CASCADE,
  sort_order integer NOT NULL DEFAULT 0,
  PRIMARY KEY (place_id, content_id)
);
CREATE INDEX place_content_content_idx ON place_content (content_id);
CREATE INDEX place_content_place_sort_idx ON place_content (place_id, sort_order, content_id);

-- Revisi Editorial (Draft Revisi Terpisah untuk Konten Live)
CREATE TABLE content_revisions (
  id                   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  content_id           uuid NOT NULL REFERENCES content_items(id) ON DELETE CASCADE,
  version              integer NOT NULL,
  parent_revision_id   uuid REFERENCES content_revisions(id) ON DELETE SET NULL,
  status               text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','review','verified','rejected','published','superseded')),
  verification_status  verification_status NOT NULL DEFAULT 'unverified',
  verified_by_user_id  uuid REFERENCES users(id) ON DELETE SET NULL,
  expert_verifier_name text,
  verified_at          timestamptz,
  payload_snapshot     jsonb NOT NULL,
  review_note          text,
  changed_by           uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at           timestamptz NOT NULL DEFAULT now(),
  updated_at           timestamptz NOT NULL DEFAULT now(),
  UNIQUE (content_id, version)
);
CREATE UNIQUE INDEX content_revisions_active_uidx ON content_revisions (content_id) WHERE status IN ('draft','review','verified');
CREATE INDEX content_revisions_changed_by_idx ON content_revisions (changed_by);

-- Laporan Koreksi Pengunjung (F-26)
CREATE TABLE correction_reports (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  content_id      uuid REFERENCES content_items(id) ON DELETE SET NULL,
  place_id        uuid REFERENCES places(id) ON DELETE SET NULL,
  category        text NOT NULL CHECK (category IN ('fakta_adat','marga_silsilah','lokasi','hak_cipta','konten_sakral','lainnya')),
  description     text NOT NULL CHECK (char_length(description) BETWEEN 20 AND 2000),
  reference_url   text,
  reporter_email  text,
  status          text NOT NULL DEFAULT 'open' CHECK (status IN ('open','in_review','resolved','rejected')),
  resolution_note text,
  resolved_by     uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at      timestamptz NOT NULL DEFAULT now(),
  resolved_at     timestamptz,
  CHECK (content_id IS NOT NULL OR place_id IS NOT NULL)
);
CREATE INDEX correction_reports_status_idx ON correction_reports (status, created_at);
CREATE INDEX correction_reports_content_idx ON correction_reports (content_id) WHERE content_id IS NOT NULL;
CREATE INDEX correction_reports_place_idx ON correction_reports (place_id) WHERE place_id IS NOT NULL;
CREATE INDEX correction_reports_resolved_by_idx ON correction_reports (resolved_by) WHERE resolved_by IS NOT NULL;

-- Indeks Pencarian Global
CREATE TABLE search_documents (
  content_id    uuid REFERENCES content_items(id) ON DELETE CASCADE,
  locale        text NOT NULL CHECK (locale IN ('id','en')),
  content_type  content_entity_type NOT NULL,
  status        content_status NOT NULL,
  sensitivity   sensitivity_level NOT NULL DEFAULT 'public',
  title         text NOT NULL,
  aliases_text  text NOT NULL DEFAULT '',
  body_plain    text NOT NULL DEFAULT '',
  puak_ids      uuid[] NOT NULL DEFAULT '{}',
  location      geometry(Point, 4326),
  search_vector tsvector NOT NULL,
  PRIMARY KEY (content_id, locale)
);
CREATE INDEX search_docs_pub_vec_gin ON search_documents USING gin (search_vector) WHERE status = 'published';
CREATE INDEX search_docs_pub_title_trgm ON search_documents USING gin (title gin_trgm_ops) WHERE status = 'published';
CREATE INDEX search_docs_pub_aliases_trgm ON search_documents USING gin (aliases_text gin_trgm_ops) WHERE status = 'published';
CREATE INDEX search_docs_pub_puak_gin ON search_documents USING gin (puak_ids) WHERE status = 'published';

-- Transactional Outbox + DLQ
CREATE TABLE outbox_events (
  id               bigserial PRIMARY KEY,
  aggregate_id     uuid NOT NULL,
  event_type       text NOT NULL,
  payload          jsonb NOT NULL,
  attempts         integer NOT NULL DEFAULT 0,
  next_retry_at    timestamptz NOT NULL DEFAULT now(),
  last_error       text,
  processed_at     timestamptz,
  dead_lettered_at timestamptz,
  created_at       timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX outbox_poll_idx ON outbox_events (next_retry_at) WHERE processed_at IS NULL AND dead_lettered_at IS NULL;
CREATE INDEX outbox_aggregate_idx ON outbox_events (aggregate_id);
CREATE INDEX outbox_prune_idx ON outbox_events (processed_at) WHERE processed_at IS NOT NULL;

-- Audit Logs (Append-only)
CREATE TABLE audit_logs (
  id          bigserial PRIMARY KEY,
  actor_id    uuid REFERENCES users(id) ON DELETE SET NULL,
  actor_role  text,
  action      text NOT NULL,
  target_type text,
  target_id   uuid,
  ip_address  inet,
  user_agent  text,
  request_id  text,
  meta        jsonb,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX audit_logs_created_idx ON audit_logs (created_at DESC);
CREATE INDEX audit_logs_actor_idx ON audit_logs (actor_id, created_at DESC);
CREATE INDEX audit_logs_target_idx ON audit_logs (target_id, created_at DESC) WHERE target_id IS NOT NULL;
