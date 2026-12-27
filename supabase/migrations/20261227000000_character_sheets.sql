begin;

create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;
create schema astrochrome_private;
revoke all on schema astrochrome_private from public, anon, authenticated;

create table public.character_sheets (
    id text primary key check (id ~ '^[a-z0-9-]{1,64}$' and id <> 'gm'),
    base_current_hp integer not null,
    base_max_hp integer not null check (base_max_hp between 0 and 1000000000),
    xp integer check (xp >= 0),
    skill_points integer not null check (skill_points >= 0),
    unlocked_skills jsonb not null default '{}'::jsonb,
    inventory jsonb not null default '{"weapons":[],"others":[],"omnix":250,"credits":0}'::jsonb,
    revision bigint not null default 1,
    updated_at timestamptz not null default now()
);

alter table public.character_sheets enable row level security;
revoke all on public.character_sheets from public, anon, authenticated;
grant select on public.character_sheets to anon, authenticated;
create policy "Published character sheets are readable" on public.character_sheets for select to anon, authenticated using (true);

create table astrochrome_private.credentials (
    login_id text primary key,
    character_id text unique references public.character_sheets(id) on delete cascade,
    password_hash text,
    legacy_hash text check (legacy_hash ~ '^[a-f0-9]{64}$'),
    failed integer not null default 0,
    lockouts integer not null default 0,
    locked_until timestamptz,
    check ((login_id = 'gm' and character_id is null and legacy_hash is null)
        or (character_id is not null and login_id = character_id)),
    check ((password_hash is null) <> (legacy_hash is null))
);

create table astrochrome_private.edit_sessions (
    id uuid primary key default gen_random_uuid(),
    login_id text not null references astrochrome_private.credentials(login_id) on delete cascade,
    expires_at timestamptz not null
);
create index on astrochrome_private.edit_sessions (expires_at);

-- Grant execution exclusively to the Edge Function's server role.
create function public.astrochrome_unlock(p_login text, p_password text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
    credential astrochrome_private.credentials%rowtype;
    session astrochrome_private.edit_sessions%rowtype;
    accepted boolean;
begin
    select * into credential from astrochrome_private.credentials where login_id = p_login for update;
    if not found then return jsonb_build_object('accepted', false); end if;
    if credential.locked_until > clock_timestamp() then
        return jsonb_build_object('accepted', false, 'lockedUntil', credential.locked_until);
    end if;

    accepted := octet_length(p_password) between 1 and 72 and case
        when credential.password_hash is not null then
            extensions.crypt(p_password, credential.password_hash) = credential.password_hash
        else encode(extensions.digest(convert_to(p_password, 'UTF8'), 'sha256'), 'hex') = credential.legacy_hash
    end;
    if accepted is not true then
        if credential.failed = 2 then
            update astrochrome_private.credentials
            set failed = 0, lockouts = least(lockouts + 1, 3),
                locked_until = clock_timestamp() + (array[interval '5 minutes', interval '45 minutes', interval '5 hours'])[least(lockouts + 1, 3)]
            where login_id = p_login returning * into credential;
        else
            update astrochrome_private.credentials
            set failed = failed + 1, locked_until = null where login_id = p_login returning * into credential;
        end if;
        return jsonb_build_object('accepted', false, 'failed', credential.failed, 'lockedUntil', credential.locked_until);
    end if;

    if credential.legacy_hash is not null then
        update astrochrome_private.credentials
        set password_hash = extensions.crypt(p_password, extensions.gen_salt('bf', 12)), legacy_hash = null
        where login_id = p_login;
    end if;
    update astrochrome_private.credentials set failed = 0, lockouts = 0, locked_until = null where login_id = p_login;
    delete from astrochrome_private.edit_sessions where expires_at <= clock_timestamp();
    insert into astrochrome_private.edit_sessions (login_id, expires_at)
    values (p_login, date_trunc('second', clock_timestamp()) + interval '15 minutes') returning * into session;
    return jsonb_build_object('accepted', true, 'sessionId', session.id,
        'expiresAt', extract(epoch from session.expires_at)::bigint, 'gm', p_login = 'gm');
end;
$$;
revoke all on function public.astrochrome_unlock(text, text) from public, anon, authenticated;
grant execute on function public.astrochrome_unlock(text, text) to service_role;

create function public.astrochrome_save(
    p_id text, p_revision bigint, p_hp integer, p_max_hp integer, p_xp integer,
    p_points integer, p_unlocked jsonb, p_inventory jsonb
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
        or coalesce(p_inventory->>'omnix', '0') !~ '^[0-9]{1,9}(\.[0-9]{1,3})?$'
        or coalesce(p_inventory->>'credits', '') !~ '^[0-9]{1,9}$'
        or coalesce(jsonb_typeof(p_inventory->'omnix'), 'missing') not in ('number', 'null')
        or jsonb_typeof(p_inventory->'credits') is distinct from 'number'
        or p_inventory - array['weapons','others','omnix','credits'] <> '{}'::jsonb then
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
        unlocked_skills = p_unlocked, inventory = p_inventory, revision = revision + 1, updated_at = clock_timestamp()
    where id = p_id and revision = p_revision returning * into saved;
    if not found then
        raise exception using errcode = 'PT409', message = 'A newer version of this sheet is available';
    end if;
    return to_jsonb(saved);
end;
$$;
revoke all on function public.astrochrome_save(text,bigint,integer,integer,integer,integer,jsonb,jsonb) from public, anon, authenticated;
grant execute on function public.astrochrome_save(text,bigint,integer,integer,integer,integer,jsonb,jsonb) to authenticated;

insert into public.character_sheets (id,base_current_hp,base_max_hp,skill_points,inventory)
select seed.*, case when seed.id = 'zepakui'
    then '{"weapons":[],"others":[],"omnix":null,"credits":1}'::jsonb
    else '{"weapons":[],"others":[],"omnix":250,"credits":0}'::jsonb end
from (values
    ('apollo',375,375,10), ('cadaver',500,500,10), ('dakon',562,575,10),
    ('fabian',375,375,10), ('orion-orvesta',462,475,10), ('specter',315,315,10),
    ('zepakui',500,500,5)
) seed(id,base_current_hp,base_max_hp,skill_points)
on conflict (id) do nothing;

alter publication supabase_realtime add table public.character_sheets;
commit;
