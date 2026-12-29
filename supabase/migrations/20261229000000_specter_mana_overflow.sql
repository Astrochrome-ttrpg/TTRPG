begin;

alter table public.character_sheets
    drop constraint character_sheets_valid_active_form,
    add constraint character_sheets_valid_active_form check (
        (active_form_id is null and form_current_hp_bonus is null) or (
            active_form_id is not null and form_current_hp_bonus is not null
            and form_current_hp_bonus between 0 and 100
            and (
                (id = 'apollo' and active_form_id = 'determination')
                or (id = 'cadaver' and active_form_id = 'demon-possessed')
                or (id = 'dakon' and active_form_id in ('ozaru', 'ikari'))
                or (id = 'zepakui' and active_form_id = 'ozaru')
                or (id = 'specter' and active_form_id = 'mana-overflow'
                    and unlocked_skills ? '2-3' and form_current_hp_bonus <= 85)
            )
        )
    );

create table astrochrome_private.mana_overflow_rolls (
    session_id uuid primary key references astrochrome_private.edit_sessions(id) on delete cascade,
    sheet_revision bigint not null,
    d20 integer not null check (d20 between 11 and 20)
);
revoke all on astrochrome_private.mana_overflow_rolls from public, anon, authenticated;

create function public.astrochrome_roll_mana_overflow(p_revision bigint)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
    sheet public.character_sheets;
    rolled integer;
begin
    perform 1 from astrochrome_private.edit_sessions s
    join astrochrome_private.credentials c on c.login_id = s.login_id
    where s.id = auth.uid() and s.expires_at > clock_timestamp()
        and (c.character_id = 'specter' or c.login_id = 'gm')
    for update of s;
    if not found then
        raise exception using errcode = '42501', message = 'Specter editing session required';
    end if;

    select * into sheet from public.character_sheets where id = 'specter' and revision = p_revision for share;
    if not found then
        raise exception using errcode = 'PT409', message = 'A newer version of this sheet is available';
    end if;
    if not (sheet.unlocked_skills ? '2-3') or sheet.active_form_id = 'mana-overflow' then
        raise exception using errcode = '22023', message = 'Save Mana Recovery and revert any active Mana Overflow first';
    end if;

    select d20 into rolled from astrochrome_private.mana_overflow_rolls
    where session_id = auth.uid() and sheet_revision = p_revision;
    if not found then
        rolled := floor(random() * 20)::integer + 1;
        if rolled > 10 then
            insert into astrochrome_private.mana_overflow_rolls (session_id, sheet_revision, d20)
            values (auth.uid(), p_revision, rolled)
            on conflict (session_id) do update
            set sheet_revision = excluded.sheet_revision, d20 = excluded.d20;
        end if;
    end if;
    return jsonb_build_object('roll', rolled, 'passed', rolled > 10);
end;
$$;
revoke all on function public.astrochrome_roll_mana_overflow(bigint) from public, anon, authenticated;
grant execute on function public.astrochrome_roll_mana_overflow(bigint) to authenticated;

create function astrochrome_private.check_mana_overflow()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
    if old.active_form_id = 'mana-overflow' and not (new.unlocked_skills ? '2-3') then
        new.active_form_id := null;
        new.form_current_hp_bonus := null;
    elsif new.active_form_id = 'mana-overflow' and old.active_form_id is distinct from 'mana-overflow' then
        delete from astrochrome_private.mana_overflow_rolls
        where session_id = auth.uid() and sheet_revision = old.revision;
        if not found then
            raise exception using errcode = '22023', message = 'Pass an unmodified Concentration roll before activating Mana Overflow';
        end if;
    end if;
    return new;
end;
$$;
revoke all on function astrochrome_private.check_mana_overflow() from public, anon, authenticated;
create trigger require_mana_overflow_roll before update on public.character_sheets
    for each row when (old.id = 'specter') execute function astrochrome_private.check_mana_overflow();

notify pgrst, 'reload schema';
commit;
