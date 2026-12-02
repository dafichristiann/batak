-- 000002_triggers_and_roles.up.sql
-- Trigger anti-siklus graf marga, auto-updated_at, dan proteksi role DB least-privilege

CREATE OR REPLACE FUNCTION set_updated_at() RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_users_updated_at
BEFORE UPDATE ON users
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_content_items_updated_at
BEFORE UPDATE ON content_items
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_content_revisions_updated_at
BEFORE UPDATE ON content_revisions
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE OR REPLACE FUNCTION prevent_clan_cycle() RETURNS trigger AS $$
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('clan_relations_graph'));
  IF NEW.relation = 'descendant' AND EXISTS (
    WITH RECURSIVE anc AS (
      SELECT parent_id AS id FROM clan_relations
      WHERE child_id = NEW.parent_id AND relation = 'descendant'
      UNION
      SELECT cr.parent_id FROM clan_relations cr
      JOIN anc ON cr.child_id = anc.id
      WHERE cr.relation = 'descendant'
    )
    SELECT 1 FROM anc WHERE id = NEW.child_id
  ) THEN
    RAISE EXCEPTION 'Cycle detected in clan_relations for % -> %', NEW.parent_id, NEW.child_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_prevent_clan_cycle
BEFORE INSERT OR UPDATE ON clan_relations
FOR EACH ROW EXECUTE FUNCTION prevent_clan_cycle();

-- Provisioning role aplikasi idempoten (untuk local & staging setup)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'nestjs_app') THEN
    CREATE ROLE nestjs_app LOGIN PASSWORD 'changeme_app_dev';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'go_worker') THEN
    CREATE ROLE go_worker LOGIN PASSWORD 'changeme_worker_dev';
  END IF;
END
$$;

GRANT USAGE ON SCHEMA public TO nestjs_app, go_worker;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO nestjs_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO nestjs_app;

-- audit_logs append-only (dilarang UPDATE/DELETE oleh role aplikasi)
REVOKE UPDATE, DELETE ON TABLE audit_logs FROM nestjs_app, go_worker;

-- go_worker hanya baca tabel konten dan hanya tulis tabel turunan + outbox/media status
GRANT SELECT ON ALL TABLES IN SCHEMA public TO go_worker;
GRANT INSERT, UPDATE, DELETE ON TABLE search_documents TO go_worker;
GRANT UPDATE ON TABLE outbox_events, media, correction_reports TO go_worker;
GRANT INSERT ON TABLE audit_logs TO go_worker;
GRANT USAGE, SELECT ON SEQUENCE audit_logs_id_seq TO go_worker;
