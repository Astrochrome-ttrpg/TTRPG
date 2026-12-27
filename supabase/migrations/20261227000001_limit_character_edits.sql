begin;

-- Keep the existing HP and inventory validation, but remove the broad save API.
alter function public.astrochrome_save(text,bigint,integer,integer,integer,integer,jsonb,jsonb)
    set schema astrochrome_private;
revoke all on function astrochrome_private.astrochrome_save(text,bigint,integer,integer,integer,integer,jsonb,jsonb)
    from public, anon, authenticated;

create function public.astrochrome_save(
    p_id text, p_revision bigint, p_hp integer, p_unlocked jsonb, p_currency jsonb
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
    existing public.character_sheets;
    next_unlocks jsonb;
    next_points bigint;
begin
    if not exists (
        select 1 from astrochrome_private.edit_sessions s
        join astrochrome_private.credentials c on c.login_id = s.login_id
        where s.id = auth.uid() and s.expires_at > clock_timestamp()
            and (c.character_id = p_id or c.login_id = 'gm')
    ) then
        raise exception using errcode = '42501', message = 'Editing session required for this character';
    end if;

    select * into existing from public.character_sheets
    where id = p_id and revision = p_revision for update;
    if not found then
        raise exception using errcode = 'PT409', message = 'A newer version of this sheet is available';
    end if;

    if jsonb_typeof(p_unlocked) is distinct from 'array'
        or pg_column_size(p_unlocked) > 4096
        or jsonb_typeof(p_currency) is distinct from 'object'
        or pg_column_size(p_currency) > 1024 then
        raise exception using errcode = '22023', message = 'Invalid skills or currency';
    end if;
    if exists (
        select from jsonb_array_elements(p_unlocked) as entry(skill)
        where jsonb_typeof(skill) <> 'string' or (skill #>> '{}') !~ '^[1-6]-[1-5]$'
    ) then
        raise exception using errcode = '22023', message = 'Invalid skill ID';
    end if;
    if not (p_currency ?& array['omnix', 'credits'])
        or p_currency - array['omnix', 'credits'] <> '{}'::jsonb then
        raise exception using errcode = '22023', message = 'Only Omnix and Credits may be edited';
    end if;

    select coalesce(jsonb_object_agg(skill, coalesce(
        existing.unlocked_skills -> skill, to_jsonb((array[3, 5, 6, 6, 8])[right(skill, 1)::integer])
    )), '{}'::jsonb)
    into next_unlocks
    from jsonb_array_elements_text(p_unlocked) as desired(skill);

    next_points := existing.skill_points::bigint
        + coalesce((select sum(cost::integer) from jsonb_each_text(existing.unlocked_skills) as old(skill, cost)
                    where not (next_unlocks ? skill)), 0)
        - coalesce((select sum(cost::integer) from jsonb_each_text(next_unlocks) as unlocked(skill, cost)
                    where not (existing.unlocked_skills ? skill)), 0);
    if next_points not between 0 and 2147483647 then
        raise exception using errcode = '22023', message = 'Invalid skill point balance';
    end if;

    return astrochrome_private.astrochrome_save(
        p_id, p_revision, p_hp, existing.base_max_hp, existing.xp, next_points::integer,
        next_unlocks, existing.inventory || p_currency
    );
end;
$$;
revoke all on function public.astrochrome_save(text,bigint,integer,jsonb,jsonb) from public, anon, authenticated;
grant execute on function public.astrochrome_save(text,bigint,integer,jsonb,jsonb) to authenticated;

notify pgrst, 'reload schema';
commit;
