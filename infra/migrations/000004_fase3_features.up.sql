-- 000004_fase3_features.up.sql
-- Tanah Batak Fase 3: Tur Terpandu (F-21) & Kuis Budaya (F-20)

-- F-21: Tur Terpandu di Peta
CREATE TABLE IF NOT EXISTS guided_tours (
  id                uuid PRIMARY KEY REFERENCES content_items(id) ON DELETE CASCADE,
  puak_id           uuid REFERENCES puak(id) ON DELETE SET NULL,
  title             jsonb NOT NULL,
  description       jsonb NOT NULL,
  duration_minutes  integer NOT NULL DEFAULT 15
);
CREATE INDEX IF NOT EXISTS guided_tours_puak_idx ON guided_tours (puak_id);

CREATE TABLE IF NOT EXISTS guided_tour_stops (
  tour_id     uuid NOT NULL REFERENCES guided_tours(id) ON DELETE CASCADE,
  stop_order  integer NOT NULL,
  place_id    uuid NOT NULL REFERENCES places(id) ON DELETE CASCADE,
  caption     jsonb NOT NULL,
  camera_pose jsonb NOT NULL DEFAULT '{}'::jsonb,
  PRIMARY KEY (tour_id, stop_order)
);
CREATE INDEX IF NOT EXISTS guided_tour_stops_place_idx ON guided_tour_stops (place_id);

-- F-20: Kuis Budaya Bersumber
CREATE TABLE IF NOT EXISTS quiz_questions (
  id           uuid PRIMARY KEY REFERENCES content_items(id) ON DELETE CASCADE,
  puak_id      uuid REFERENCES puak(id) ON DELETE SET NULL,
  topic        text NOT NULL,
  prompt       jsonb NOT NULL,
  explanation  jsonb NOT NULL,
  source_id    uuid REFERENCES content_sources(id) ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS quiz_questions_puak_idx ON quiz_questions (puak_id);

CREATE TABLE IF NOT EXISTS quiz_options (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id   uuid NOT NULL REFERENCES quiz_questions(id) ON DELETE CASCADE,
  option_order  integer NOT NULL,
  label         jsonb NOT NULL,
  is_correct    boolean NOT NULL DEFAULT false
);
CREATE INDEX IF NOT EXISTS quiz_options_question_idx ON quiz_options (question_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE guided_tours, guided_tour_stops, quiz_questions, quiz_options TO nestjs_app;
GRANT SELECT ON TABLE guided_tours, guided_tour_stops, quiz_questions, quiz_options TO go_worker;
