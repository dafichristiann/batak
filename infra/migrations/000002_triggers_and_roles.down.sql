-- 000002_triggers_and_roles.down.sql
DROP TRIGGER IF EXISTS trg_prevent_clan_cycle ON clan_relations;
DROP FUNCTION IF EXISTS prevent_clan_cycle();

DROP TRIGGER IF EXISTS trg_content_revisions_updated_at ON content_revisions;
DROP TRIGGER IF EXISTS trg_content_items_updated_at ON content_items;
DROP TRIGGER IF EXISTS trg_users_updated_at ON users;
DROP FUNCTION IF EXISTS set_updated_at();
