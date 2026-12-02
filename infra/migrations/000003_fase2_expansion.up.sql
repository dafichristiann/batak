-- 000003_fase2_expansion.up.sql
-- Tanah Batak Fase 2: Ekspansi Subtipe Konten (F-12, F-13, F-14, F-15, F-17, F-27)

ALTER TYPE content_entity_type ADD VALUE IF NOT EXISTS 'glossary';

-- F-12: Ulos, Uis, Hiou, & Oles Tenun Adat
CREATE TABLE IF NOT EXISTS ulos (
  id              uuid PRIMARY KEY REFERENCES content_items(id) ON DELETE CASCADE,
  puak_id         uuid NOT NULL REFERENCES puak(id) ON DELETE RESTRICT,
  local_term      text NOT NULL DEFAULT 'Ulos',
  title           jsonb NOT NULL,
  motif           jsonb NOT NULL,
  meaning         jsonb NOT NULL,
  ceremonial_use  jsonb NOT NULL
);
CREATE INDEX IF NOT EXISTS ulos_puak_idx ON ulos (puak_id);

-- F-13: Kuliner & Minuman Khas
CREATE TABLE IF NOT EXISTS dishes (
  id              uuid PRIMARY KEY REFERENCES content_items(id) ON DELETE CASCADE,
  puak_id         uuid NOT NULL REFERENCES puak(id) ON DELETE RESTRICT,
  title           jsonb NOT NULL,
  dietary_status  text NOT NULL CHECK (dietary_status IN ('halal', 'non_halal', 'halal_variant')),
  ingredients     jsonb NOT NULL,
  body            jsonb NOT NULL
);
CREATE INDEX IF NOT EXISTS dishes_puak_idx ON dishes (puak_id);

-- F-14: Wisata, Tips, & Rute Tematik
CREATE TABLE IF NOT EXISTS tourism_routes (
  id              uuid PRIMARY KEY REFERENCES content_items(id) ON DELETE CASCADE,
  puak_id         uuid NOT NULL REFERENCES puak(id) ON DELETE RESTRICT,
  title           jsonb NOT NULL,
  duration_label  jsonb NOT NULL,
  best_season     jsonb,
  tips            jsonb NOT NULL,
  body            jsonb NOT NULL,
  stops           jsonb NOT NULL DEFAULT '[]'
);
CREATE INDEX IF NOT EXISTS tourism_routes_puak_idx ON tourism_routes (puak_id);

-- F-15: Tokoh Penting Sejarah & Budaya
CREATE TABLE IF NOT EXISTS figures (
  id              uuid PRIMARY KEY REFERENCES content_items(id) ON DELETE CASCADE,
  puak_id         uuid NOT NULL REFERENCES puak(id) ON DELETE RESTRICT,
  name            text NOT NULL,
  lifespan        text,
  role_label      jsonb NOT NULL,
  biography       jsonb NOT NULL
);
CREATE INDEX IF NOT EXISTS figures_puak_idx ON figures (puak_id);

-- F-27: Rumah Adat & Arsitektur Tradisional
CREATE TABLE IF NOT EXISTS houses (
  id                  uuid PRIMARY KEY REFERENCES content_items(id) ON DELETE CASCADE,
  puak_id             uuid NOT NULL REFERENCES puak(id) ON DELETE RESTRICT,
  name                jsonb NOT NULL,
  architecture_style  text NOT NULL,
  description         jsonb NOT NULL,
  parts               jsonb NOT NULL DEFAULT '[]',
  model_glb_url       text
);
CREATE INDEX IF NOT EXISTS houses_puak_idx ON houses (puak_id);

-- F-17: Glosarium Istilah Adat & Variasi Lintas Puak
CREATE TABLE IF NOT EXISTS glossary_terms (
  id              uuid PRIMARY KEY REFERENCES content_items(id) ON DELETE CASCADE,
  puak_id         uuid NOT NULL REFERENCES puak(id) ON DELETE RESTRICT,
  term            text NOT NULL,
  phonetic        text,
  variants        jsonb NOT NULL DEFAULT '[]',
  definition      jsonb NOT NULL
);
CREATE INDEX IF NOT EXISTS glossary_terms_puak_idx ON glossary_terms (puak_id);
CREATE INDEX IF NOT EXISTS glossary_terms_term_idx ON glossary_terms (lower(term));

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE ulos, dishes, tourism_routes, figures, houses, glossary_terms TO nestjs_app;
GRANT SELECT ON TABLE ulos, dishes, tourism_routes, figures, houses, glossary_terms TO go_worker;
