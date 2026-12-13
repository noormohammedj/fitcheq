-- Reads the shape of the Fitcheq part of a database (tables, columns, row-level security, policies, grants, functions, triggers) as one JSON value.
-- Read-only: a single select. Runs unchanged on the in-memory test database and on a real Supabase project, so the two can be compared.
-- Only objects starting with fq_ are described; other products in the same database (Plotskart) are ignored.
select jsonb_build_object(
  'tables', (select coalesce(jsonb_object_agg(c.relname, jsonb_build_object(
    'rls', c.relrowsecurity,
    'columns', (select jsonb_agg(jsonb_build_object('name', a.attname, 'type', format_type(a.atttypid, a.atttypmod), 'notNull', a.attnotnull, 'hasDefault', a.atthasdef) order by a.attnum)
                from pg_attribute a where a.attrelid = c.oid and a.attnum > 0 and not a.attisdropped),
    'constraints', (select coalesce(jsonb_agg(jsonb_build_object('name', k.conname, 'type', k.contype::text, 'def', case when k.contype in ('p', 'u', 'f') then pg_get_constraintdef(k.oid) end) order by k.conname), '[]'::jsonb)
                    from pg_constraint k where k.conrelid = c.oid and k.contype in ('p', 'u', 'f', 'c')),
    'policies', (select coalesce(jsonb_agg(jsonb_build_object('name', p.polname, 'cmd', p.polcmd::text) order by p.polname), '[]'::jsonb) from pg_policy p where p.polrelid = c.oid),
    -- what each app role can do: whole-table rights, and which columns it may update
    'access', (select jsonb_object_agg(r.role, jsonb_build_object(
        'privileges', (select coalesce(jsonb_agg(pv order by pv), '[]'::jsonb) from unnest(array['SELECT', 'INSERT', 'UPDATE', 'DELETE']) pv where has_table_privilege(r.role, c.oid, pv)),
        'updatableColumns', (select coalesce(jsonb_agg(a.attname order by a.attname), '[]'::jsonb) from pg_attribute a where a.attrelid = c.oid and a.attnum > 0 and not a.attisdropped and has_column_privilege(r.role, c.oid, a.attname, 'UPDATE'))))
      from (values ('anon'), ('authenticated')) r(role))
  )), '{}'::jsonb) from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind = 'r' and c.relname like 'fq\_%'),
  'functions', (select coalesce(jsonb_object_agg(p.proname || '(' || pg_get_function_identity_arguments(p.oid) || ')', jsonb_build_object(
    'returns', pg_get_function_result(p.oid), 'securityDefiner', p.prosecdef,
    'execute', jsonb_build_object('anon', has_function_privilege('anon', p.oid, 'EXECUTE'), 'authenticated', has_function_privilege('authenticated', p.oid, 'EXECUTE')))), '{}'::jsonb)
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname like 'fq\_%'),
  'triggers', (select coalesce(jsonb_agg(c.relname || '.' || t.tgname order by c.relname, t.tgname), '[]'::jsonb)
    from pg_trigger t join pg_class c on c.oid = t.tgrelid join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relname like 'fq\_%' and not t.tgisinternal)
) as snapshot;
