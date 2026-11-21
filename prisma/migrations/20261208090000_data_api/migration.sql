-- Data API (/api/data/[table]): a restricted database role used for requests made with the public key.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'vibekart_anon') THEN
    CREATE ROLE vibekart_anon NOLOGIN;
  END IF;
END
$$;

GRANT vibekart_anon TO CURRENT_USER;
GRANT USAGE ON SCHEMA public TO vibekart_anon;
GRANT SELECT ON products TO vibekart_anon;
GRANT SELECT ON orders TO vibekart_anon;
GRANT SELECT ON addresses TO vibekart_anon;
GRANT SELECT (id, name, email, phone, role, plan) ON users TO vibekart_anon;
