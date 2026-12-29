-- FREE WAY — schema for a fresh Supabase project (v2)
-- Every synced table carries the same envelope, RLS on, one policy per table,
-- and two triggers. Nothing here touches any other project.

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- envelope helpers
-- ---------------------------------------------------------------------------

create or replace function fw_touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function fw_rev_bump()
returns trigger language plpgsql as $$
begin
  new.rev = coalesce(old.rev, 0) + 1;
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- invite codes: 10 spots, single use, burned at account creation
-- ---------------------------------------------------------------------------

create table if not exists invite_codes (
  code text primary key,
  spot smallint not null check (spot between 1 and 10),
  claimed_by uuid references auth.users (id) on delete set null,
  claimed_at timestamptz,
  created_at timestamptz not null default now()
);

alter table invite_codes enable row level security;
-- nobody reads this table from the client; the trigger and the RPC below do.

create or replace function fw_spots_left()
returns integer language sql security definer set search_path = public as $$
  select greatest(0, 10 - count(*))::int from invite_codes where claimed_by is not null;
$$;
grant execute on function fw_spots_left() to anon, authenticated;

create or replace function fw_invite_gate()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_code text;
  v_row invite_codes%rowtype;
begin
  v_code := upper(regexp_replace(coalesce(new.raw_user_meta_data ->> 'invite_code', ''), '\s', '', 'g'));
  if v_code = '' then
    raise exception 'invite_code_required' using errcode = 'P0001';
  end if;

  select * into v_row from invite_codes where code = v_code for update;
  if not found then
    raise exception 'invite_code_invalid' using errcode = 'P0001';
  end if;
  if v_row.claimed_by is not null then
    raise exception 'invite_code_already_used' using errcode = 'P0001';
  end if;

  update invite_codes set claimed_by = new.id, claimed_at = now() where code = v_code;
  return new;
end;
$$;

drop trigger if exists fw_invite_gate_trigger on auth.users;
create trigger fw_invite_gate_trigger
  before insert on auth.users
  for each row execute function fw_invite_gate();

-- owner-only: release a burned code back to the pool
create or replace function fw_release_code(p_code text)
returns void language plpgsql security definer set search_path = public as $$
begin
  update invite_codes set claimed_by = null, claimed_at = null where code = upper(p_code);
end;
$$;
revoke all on function fw_release_code(text) from public, anon, authenticated;
grant execute on function fw_release_code(text) to service_role;

-- ---------------------------------------------------------------------------
-- synced tables — identical envelope everywhere
-- ---------------------------------------------------------------------------

do $$
declare
  t text;
  tables text[] := array[
    'tasks', 'projects', 'pages', 'events', 'habits', 'habit_logs',
    'settings', 'accounts', 'txns', 'budgets', 'recurring', 'goals',
    'focus_sessions'
  ];
begin
  foreach t in array tables loop
    execute format($f$
      create table if not exists %I (
        id uuid primary key default gen_random_uuid(),
        user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
        created_at timestamptz not null default now(),
        updated_at timestamptz not null default now(),
        rev bigint not null default 0,
        deleted_at timestamptz,
        payload jsonb not null default '{}'::jsonb
      );
    $f$, t);

    execute format('create index if not exists %I on %I (user_id, updated_at desc);', t || '_user_updated_idx', t);

    execute format('alter table %I enable row level security;', t);
    execute format('drop policy if exists %I on %I;', t || '_own_rows', t);
    execute format($f$
      create policy %I on %I
        for all to authenticated
        using (user_id = auth.uid())
        with check (user_id = auth.uid());
    $f$, t || '_own_rows', t);

    execute format('drop trigger if exists %I on %I;', t || '_touch', t);
    execute format('create trigger %I before update on %I for each row execute function fw_touch_updated_at();', t || '_touch', t);

    execute format('drop trigger if exists %I on %I;', t || '_rev', t);
    execute format('create trigger %I before update on %I for each row execute function fw_rev_bump();', t || '_rev', t);
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- notes: keep the seed of the ten codes (the owner replaces them with his own)
-- ---------------------------------------------------------------------------

insert into invite_codes (code, spot) values
  ('FW-0001-0001', 1), ('FW-0002-0002', 2), ('FW-0003-0003', 3),
  ('FW-0004-0004', 4), ('FW-0005-0005', 5), ('FW-0006-0006', 6),
  ('FW-0007-0007', 7), ('FW-0008-0008', 8), ('FW-0009-0009', 9),
  ('FW-0010-0010', 10)
on conflict (code) do nothing;
