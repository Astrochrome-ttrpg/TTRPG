begin;

alter table public.character_sheets
    add column active_form_id text,
    add column form_current_hp_bonus integer,
    add constraint character_sheets_valid_active_form check (
        (active_form_id is null and form_current_hp_bonus is null) or (
            active_form_id is not null and form_current_hp_bonus is not null
            and form_current_hp_bonus between 0 and 100
            and (
                (id = 'apollo' and active_form_id = 'determination')
                or (id = 'cadaver' and active_form_id = 'demon-possessed')
                or (id = 'dakon' and active_form_id in ('ozaru', 'ikari'))
                or (id = 'zepakui' and active_form_id = 'ozaru')
            )
        )
    );

create function astrochrome_private.astrochrome_save_with_form(
    p_id text, p_revision bigint, p_hp integer, p_max_hp integer, p_xp integer,
    p_points integer, p_unlocked jsonb, p_inventory jsonb, p_form_id text, p_form_hp_bonus integer
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
    saved public.character_sheets;
    hp_bonus integer := 0;
    max_hp_bonus integer := 0;
begin
    if not exists (
        select 1 from astrochrome_private.edit_sessions s
        join astrochrome_private.credentials c on c.login_id = s.login_id
        where s.id = auth.uid() and s.expires_at > clock_timestamp()
            and (c.character_id = p_id or c.login_id = 'gm')
    ) then
        raise exception using errcode = '42501', message = 'Editing session required for this character';
    end if;

    if p_hp is null or p_max_hp is null or p_max_hp not between 0 and 1000000000
        or p_xp < 0 or p_points is null or p_points < 0
        or jsonb_typeof(p_unlocked) is distinct from 'object'
        or pg_column_size(p_unlocked) > 4096
        or jsonb_typeof(p_inventory) is distinct from 'object'
        or pg_column_size(p_inventory) > 65536 then
        raise exception using errcode = '22023', message = 'Invalid sheet values';
    end if;

    if exists (
        select from jsonb_each(p_unlocked) as skill(key, cost)
        where key !~ '^[1-6]-[1-5]$' or cost::text not in ('1','3','5','6','8')
    ) then
        raise exception using errcode = '22023', message = 'Invalid skill progression';
    end if;
    if jsonb_typeof(p_inventory->'weapons') is distinct from 'array'
        or jsonb_typeof(p_inventory->'others') is distinct from 'array'
        or not astrochrome_private.valid_currency_balances(p_inventory - array['weapons', 'others']) then
        raise exception using errcode = '22023', message = 'Invalid inventory';
    end if;
    if exists (
        select from jsonb_array_elements((p_inventory->'weapons') || (p_inventory->'others')) as item(value)
        where jsonb_typeof(value) <> 'string' or length(value #>> '{}') not between 1 and 500
    ) then
        raise exception using errcode = '22023', message = 'Invalid inventory item';
    end if;

    if p_id = 'apollo' then
        select coalesce(sum(bonus.amount), 0) into hp_bonus
        from (values ('3-1',10),('3-2',10),('3-3',20),('3-4',20),('3-5',50)) bonus(skill, amount)
        where p_unlocked ? bonus.skill;
        max_hp_bonus := hp_bonus;
    elsif p_id = 'dakon' then
        select coalesce(sum(bonus.amount), 0) into max_hp_bonus
        from (values ('2-1',20),('2-3',20),('2-5',30)) bonus(skill, amount)
        where p_unlocked ? bonus.skill;
    end if;
    if p_hp::bigint + hp_bonus not between 0 and p_max_hp + max_hp_bonus then
        raise exception using errcode = '22023', message = 'Current HP is outside the allowed range';
    end if;

    update public.character_sheets
    set base_current_hp = p_hp, base_max_hp = p_max_hp, xp = p_xp, skill_points = p_points,
        unlocked_skills = p_unlocked, inventory = p_inventory, active_form_id = p_form_id, form_current_hp_bonus = p_form_hp_bonus,
        revision = revision + 1, updated_at = clock_timestamp()
    where id = p_id and revision = p_revision returning * into saved;
    if not found then
        raise exception using errcode = 'PT409', message = 'A newer version of this sheet is available';
    end if;
    return to_jsonb(saved);
end;
$$;

revoke all on function astrochrome_private.astrochrome_save_with_form(text,bigint,integer,integer,integer,integer,jsonb,jsonb,text,integer)
    from public, anon, authenticated;

create function public.astrochrome_save_with_form(
    p_id text, p_revision bigint, p_hp integer, p_unlocked jsonb, p_currency jsonb, p_form_id text, p_form_hp_bonus integer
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
    if not astrochrome_private.valid_currency_balances(p_currency) then
        raise exception using errcode = '22023', message = 'Invalid currency or balance';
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

    return astrochrome_private.astrochrome_save_with_form(
        p_id, p_revision, p_hp, existing.base_max_hp, existing.xp, next_points::integer,
        next_unlocks, existing.inventory || p_currency, p_form_id, p_form_hp_bonus
    );
end;
$$;

revoke all on function public.astrochrome_save_with_form(text,bigint,integer,jsonb,jsonb,text,integer) from public, anon, authenticated;
grant execute on function public.astrochrome_save_with_form(text,bigint,integer,jsonb,jsonb,text,integer) to authenticated;

notify pgrst, 'reload schema';
commit;
