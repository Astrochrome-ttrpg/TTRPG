-- Run in the Supabase SQL Editor after applying the character-data migration.
-- Every check should return passed = true. This query reads database metadata only.
with expected_columns (schema_name, table_name, column_name, data_type) as (
    values
        ('public', 'character_sheets', 'id', 'text'),
        ('public', 'character_sheets', 'base_current_hp', 'integer'),
        ('public', 'character_sheets', 'base_max_hp', 'integer'),
        ('public', 'character_sheets', 'xp', 'integer'),
        ('public', 'character_sheets', 'skill_points', 'integer'),
        ('public', 'character_sheets', 'unlocked_skills', 'jsonb'),
        ('public', 'character_sheets', 'inventory', 'jsonb'),
        ('public', 'character_sheets', 'revision', 'bigint'),
        ('public', 'character_sheets', 'updated_at', 'timestamp with time zone'),
        ('public', 'character_sheets', 'active_form_id', 'text'),
        ('public', 'character_sheets', 'form_current_hp_bonus', 'integer'),
        ('astrochrome_private', 'credentials', 'login_id', 'text'),
        ('astrochrome_private', 'credentials', 'character_id', 'text'),
        ('astrochrome_private', 'credentials', 'password_hash', 'text'),
        ('astrochrome_private', 'credentials', 'legacy_hash', 'text'),
        ('astrochrome_private', 'credentials', 'failed', 'integer'),
        ('astrochrome_private', 'credentials', 'lockouts', 'integer'),
        ('astrochrome_private', 'credentials', 'locked_until', 'timestamp with time zone'),
        ('astrochrome_private', 'edit_sessions', 'id', 'uuid'),
        ('astrochrome_private', 'edit_sessions', 'login_id', 'text'),
        ('astrochrome_private', 'edit_sessions', 'expires_at', 'timestamp with time zone')
),
expected_indexes (schema_name, table_name, index_name) as (
    values
        ('public', 'character_sheets', 'character_sheets_pkey'),
        ('astrochrome_private', 'credentials', 'credentials_pkey'),
        ('astrochrome_private', 'credentials', 'credentials_character_id_key'),
        ('astrochrome_private', 'edit_sessions', 'edit_sessions_pkey'),
        ('astrochrome_private', 'edit_sessions', 'edit_sessions_expires_at_idx')
),
objects as (
    select to_regclass('public.character_sheets') as sheets,
        to_regclass('astrochrome_private.credentials') as credentials,
        to_regclass('astrochrome_private.edit_sessions') as sessions,
        to_regnamespace('astrochrome_private') as private_schema,
        to_regprocedure('public.astrochrome_unlock(text,text)') as unlock,
        to_regprocedure('public.astrochrome_save(text,bigint,integer,jsonb,jsonb)') as save,
        to_regprocedure('public.astrochrome_save(text,bigint,integer,integer,integer,integer,jsonb,jsonb)') as old_public_save,
        to_regprocedure('astrochrome_private.astrochrome_save(text,bigint,integer,integer,integer,integer,jsonb,jsonb)') as internal_save,
        to_regprocedure('astrochrome_private.valid_currency_balances(jsonb)') as currency_validation,
        to_regprocedure('public.astrochrome_save_with_form(text,bigint,integer,jsonb,jsonb,text,integer)') as save_with_form,
        to_regprocedure('public.astrochrome_roll_mana_overflow(bigint)') as roll_mana_overflow
),
checks (check_name, passed) as (
    select 'All three character tables exist', sheets is not null and credentials is not null and sessions is not null
    from objects
    union all
    select 'Column ' || e.schema_name || '.' || e.table_name || '.' || e.column_name, c.column_name is not null
    from expected_columns e
    left join information_schema.columns c
        on (c.table_schema, c.table_name, c.column_name, c.data_type)
         = (e.schema_name, e.table_name, e.column_name, e.data_type)
    union all
    select 'Index ' || e.index_name, i.indexname is not null
    from expected_indexes e
    left join pg_indexes i
        on (i.schemaname, i.tablename, i.indexname) = (e.schema_name, e.table_name, e.index_name)
    union all
    select 'Row Level Security is enabled on public sheets', exists (
        select from pg_class where oid = sheets and relrowsecurity
    ) from objects
    union all
    select 'Public sheets have a SELECT policy for both browser roles', exists (
        select from pg_policies
        where schemaname = 'public' and tablename = 'character_sheets'
          and cmd = 'SELECT' and roles @> array['anon', 'authenticated']::name[]
    )
    union all
    select 'Both browser roles can read public sheets', coalesce(
        has_table_privilege('anon', sheets, 'SELECT')
        and has_table_privilege('authenticated', sheets, 'SELECT'), false
    ) from objects
    union all
    select 'Neither browser role can directly write to public sheets', coalesce(
        not has_table_privilege('anon', sheets, 'INSERT, UPDATE, DELETE, TRUNCATE')
        and not has_table_privilege('authenticated', sheets, 'INSERT, UPDATE, DELETE, TRUNCATE'), false
    ) from objects
    union all
    select 'Private schema is inaccessible to both browser roles', coalesce(
        not has_schema_privilege('anon', private_schema, 'USAGE')
        and not has_schema_privilege('authenticated', private_schema, 'USAGE'), false
    ) from objects
    union all
    select 'Only the server role can call unlock among application roles', coalesce(
        has_function_privilege('service_role', unlock, 'EXECUTE')
        and not has_function_privilege('anon', unlock, 'EXECUTE')
        and not has_function_privilege('authenticated', unlock, 'EXECUTE'), false
    ) from objects
    union all
    select 'Authenticated browser role can call save but anonymous role cannot', coalesce(
        has_function_privilege('authenticated', save, 'EXECUTE')
        and not has_function_privilege('anon', save, 'EXECUTE'), false
    ) from objects
    union all
    select 'The broad save function is private', old_public_save is null and coalesce(
        not has_function_privilege('anon', internal_save, 'EXECUTE')
        and not has_function_privilege('authenticated', internal_save, 'EXECUTE'), false
    ) from objects
    union all
    select 'The currency validation function is private', coalesce(
        not has_function_privilege('anon', currency_validation, 'EXECUTE')
        and not has_function_privilege('authenticated', currency_validation, 'EXECUTE'), false
    ) from objects
    union all
    select 'Only authenticated browser sessions can call save with form', coalesce(
        has_function_privilege('authenticated', save_with_form, 'EXECUTE')
        and not has_function_privilege('anon', save_with_form, 'EXECUTE'), false
    ) from objects
    union all
    select 'Mana Overflow rolls require authentication and are enforced by a trigger', coalesce(
        has_function_privilege('authenticated', roll_mana_overflow, 'EXECUTE')
        and not has_function_privilege('anon', roll_mana_overflow, 'EXECUTE')
        and exists (select from pg_trigger where tgrelid = sheets and tgname = 'require_mana_overflow_roll' and tgenabled <> 'D'), false
    ) from objects
    union all
    select 'Supabase Realtime publishes character sheet updates', exists (
        select from pg_publication_tables t
        join pg_publication p on p.pubname = t.pubname
        where t.pubname = 'supabase_realtime' and t.schemaname = 'public'
          and t.tablename = 'character_sheets' and p.pubupdate
    )
)
select check_name, passed from checks order by passed, check_name;
