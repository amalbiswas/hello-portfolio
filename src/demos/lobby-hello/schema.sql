-- LobbyHello: facility bookings shared between residents' phones and management's own screen. Safe to run more than once.
-- Nobody can read or change the tables directly. The functions below are the only way in, and each needs a random token:
--   staff: held by management's browser.   guest: in the link for residents.   me: one person who asked to join, on their own phone.

create or replace function public.lobby_board_ok(board jsonb)
returns boolean language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(board) is distinct from 'object' or jsonb_typeof(board -> 'facilities') is distinct from 'array' then false else
    octet_length(board::text) <= 20000 and jsonb_array_length(board -> 'facilities') <= 12 and (
    select count(distinct f ->> 'id') = count(*) and coalesce(bool_and(case when jsonb_typeof(f) <> 'object' or jsonb_typeof(f -> 'slots') is distinct from 'array' then false else
      coalesce(f ->> 'id' ~ '^\d{1,6}$', false)
      and case when jsonb_typeof(f -> 'price') = 'number' then (f ->> 'price')::numeric between 0 and 100000 else false end
      and jsonb_array_length(f -> 'slots') between 1 and 24
      and (select bool_and(coalesce(s ->> 0 ~ '^([01]\d|2[0-3]):[0-5]\d$', false)) from jsonb_array_elements(f -> 'slots') s)
    end), true) from jsonb_array_elements(board -> 'facilities') f)
  end;
$$;

create table if not exists public.lobby_complexes (
  staff uuid primary key default gen_random_uuid(),
  guest uuid not null unique default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 60),
  board jsonb not null check (public.lobby_board_ok(board)),
  created_at timestamptz not null default now()
);
create table if not exists public.lobby_people (
  token uuid primary key default gen_random_uuid(),
  -- What management sees. The token stays on the person's own phone.
  id uuid not null unique default gen_random_uuid(),
  complex uuid not null references public.lobby_complexes on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  flat text not null check (flat ~ '^[A-Z0-9]{1,3}-\d{3,4}$'),
  role text not null check (role in ('Owner', 'Family')),
  state text not null default 'Waiting' check (state in ('Waiting', 'Approved', 'Declined')),
  created_at timestamptz not null default now()
);
create index if not exists lobby_people_complex on public.lobby_people (complex);
create table if not exists public.lobby_bookings (
  complex uuid not null references public.lobby_complexes on delete cascade,
  id text not null default gen_random_uuid()::text check (char_length(id) between 1 and 40),
  facility integer not null,
  day date not null,
  slot integer not null,
  -- Empty for a booking made on management's own device, which knows whose it is.
  person uuid references public.lobby_people (id) on delete cascade,
  title text not null default '' check (char_length(title) <= 60),
  state text not null check (state in ('Held', 'Booked', 'Refused')),
  paid boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (complex, id)
);
-- The rule that matters: one booking for each slot, even when two people press at the same moment.
create unique index if not exists lobby_bookings_one on public.lobby_bookings (complex, facility, day, slot) where state <> 'Refused';
create index if not exists lobby_bookings_person on public.lobby_bookings (person);
alter table public.lobby_complexes enable row level security;
alter table public.lobby_people enable row level security;
alter table public.lobby_bookings enable row level security;
revoke all on public.lobby_complexes, public.lobby_people, public.lobby_bookings from anon, authenticated;

-- Used by the functions below only ------------------------------------------

-- The price of a slot that can still be booked, or null when it has started, is too far ahead or doesn't exist.
create or replace function public.lobby_price(p_board jsonb, p_facility integer, p_day date, p_slot integer)
returns numeric language sql stable set search_path = '' as $$
  select (f ->> 'price')::numeric from jsonb_array_elements(p_board -> 'facilities') f
  where f ->> 'id' = p_facility::text and p_slot >= 0
    and p_day + (f -> 'slots' -> p_slot ->> 0)::time > now() at time zone 'Asia/Kolkata'
    and p_day <= (now() at time zone 'Asia/Kolkata')::date + 60;
$$;

-- For management --------------------------------------------------------------

create or replace function public.lobby_open(p_name text, p_board jsonb, p_bookings jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  made public.lobby_complexes;
begin
  if jsonb_typeof(p_bookings) is distinct from 'array' or jsonb_array_length(p_bookings) > 300 then raise exception 'Too many bookings'; end if;
  delete from public.lobby_complexes where created_at < now() - interval '24 hours';
  -- Opening needs no account, so this and the limits below cap what strangers can store in a day.
  if (select count(*) from public.lobby_complexes) >= 150 then raise exception 'Too many links were opened today'; end if;
  insert into public.lobby_complexes (name, board) values (p_name, p_board) returning * into made;
  insert into public.lobby_bookings (complex, id, facility, day, slot, title, state)
  select made.staff, b ->> 'id', (b ->> 'facility')::integer, (b ->> 'day')::date, (b ->> 'slot')::integer, b ->> 'title', b ->> 'state'
  from jsonb_array_elements(p_bookings) b;
  return jsonb_build_object('staff', made.staff, 'guest', made.guest);
end $$;

create or replace function public.lobby_close(p_staff uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  delete from public.lobby_complexes where staff = p_staff;
  return found;
end $$;

-- Saves a changed board, and returns what came from the phones. Null when the link's day is over.
create or replace function public.lobby_sync(p_staff uuid, p_board jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.lobby_complexes where staff = p_staff and created_at > now() - interval '24 hours') then return null; end if;
  if p_board is not null then update public.lobby_complexes set board = p_board where staff = p_staff; end if;
  return jsonb_build_object(
    'people', coalesce((
      select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'flat', p.flat, 'role', p.role, 'state', p.state) order by p.created_at)
      from public.lobby_people p where p.complex = p_staff and p.state <> 'Declined'), '[]'),
    'bookings', coalesce((
      select jsonb_agg(jsonb_build_object('id', b.id, 'facility', b.facility, 'day', b.day, 'slot', b.slot, 'person', b.person, 'state', b.state, 'paid', b.paid) order by b.created_at)
      from public.lobby_bookings b where b.complex = p_staff and b.person is not null), '[]'));
end $$;

-- A booking or an event made on management's own device. Returns 'ok', 'taken' or 'closed'.
create or replace function public.lobby_place(p_staff uuid, p_id text, p_facility integer, p_day date, p_slot integer, p_title text)
returns text language plpgsql security definer set search_path = '' as $$
declare
  its_board jsonb;
  price numeric;
begin
  select board into its_board from public.lobby_complexes where staff = p_staff and created_at > now() - interval '24 hours' for update;
  if its_board is null then return 'closed'; end if;
  price := public.lobby_price(its_board, p_facility, p_day, p_slot);
  if price is null or (select count(*) from public.lobby_bookings where complex = p_staff) >= 400 then return 'taken'; end if;
  insert into public.lobby_bookings (complex, id, facility, day, slot, title, state)
  values (p_staff, p_id, p_facility, p_day, p_slot, p_title, case when p_title <> '' or price = 0 then 'Booked' else 'Held' end)
  on conflict do nothing;
  return case when found then 'ok' else 'taken' end;
end $$;

-- 'Booked' or 'Refused' answers a held booking. 'Free' takes one made on this device away. False when the resident cancelled first.
create or replace function public.lobby_settle(p_staff uuid, p_id text, p_state text)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if p_state = 'Free' then
    delete from public.lobby_bookings where complex = p_staff and id = p_id and person is null;
  elsif p_state in ('Booked', 'Refused') then
    update public.lobby_bookings set state = p_state where complex = p_staff and id = p_id and state = 'Held';
  else
    raise exception 'Unknown answer';
  end if;
  return found;
end $$;

create or replace function public.lobby_admit(p_staff uuid, p_person uuid, p_approve boolean)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  update public.lobby_people set state = case when p_approve then 'Approved' else 'Declined' end
  where id = p_person and complex = p_staff and state = 'Waiting';
  return found;
end $$;

-- For residents' phones ---------------------------------------------------------

-- Taken slots carry no name, flat or person. Null when the link no longer works.
create or replace function public.lobby_view(p_guest uuid, p_me uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('name', c.name, 'board', c.board,
    'taken', coalesce((
      select jsonb_agg(jsonb_build_object('facility', b.facility, 'day', b.day, 'slot', b.slot, 'state', b.state, 'title', b.title))
      from public.lobby_bookings b where b.complex = c.staff and b.state <> 'Refused'), '[]'),
    'me', (select jsonb_build_object('name', p.name, 'flat', p.flat, 'role', p.role, 'state', p.state) from public.lobby_people p where p.token = p_me and p.complex = c.staff),
    'mine', coalesce((
      select jsonb_agg(jsonb_build_object('id', b.id, 'facility', b.facility, 'day', b.day, 'slot', b.slot, 'state', b.state, 'paid', b.paid) order by b.day, b.slot)
      from public.lobby_bookings b join public.lobby_people p on p.id = b.person where p.token = p_me and p.complex = c.staff), '[]'))
  from public.lobby_complexes c where c.guest = p_guest and c.created_at > now() - interval '24 hours';
$$;

-- Returns the phone's own token. Null when the link has closed or too many people asked.
create or replace function public.lobby_join(p_guest uuid, p_name text, p_flat text, p_role text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  its_complex uuid;
  made uuid;
begin
  select staff into its_complex from public.lobby_complexes where guest = p_guest and created_at > now() - interval '24 hours' for update;
  if its_complex is null or (select count(*) from public.lobby_people where complex = its_complex) >= 60 then return null; end if;
  insert into public.lobby_people (complex, name, flat, role) values (its_complex, p_name, p_flat, p_role) returning token into made;
  return made;
end $$;

-- Returns 'ok', 'taken', 'waiting' (not approved yet), 'busy' (five coming up already) or 'closed'.
create or replace function public.lobby_request(p_me uuid, p_facility integer, p_day date, p_slot integer)
returns text language plpgsql security definer set search_path = '' as $$
declare
  who public.lobby_people;
  its_board jsonb;
  price numeric;
begin
  select p.* into who from public.lobby_people p where p.token = p_me for update;
  select board into its_board from public.lobby_complexes where staff = who.complex and created_at > now() - interval '24 hours';
  if its_board is null then return 'closed'; end if;
  if who.state <> 'Approved' then return 'waiting'; end if;
  if (select count(*) from public.lobby_bookings where person = who.id and state <> 'Refused' and day >= (now() at time zone 'Asia/Kolkata')::date) >= 5
    or (select count(*) from public.lobby_bookings where complex = who.complex) >= 400 then return 'busy'; end if;
  price := public.lobby_price(its_board, p_facility, p_day, p_slot);
  if price is null then return 'taken'; end if;
  insert into public.lobby_bookings (complex, facility, day, slot, person, state)
  values (who.complex, p_facility, p_day, p_slot, who.id, case when price = 0 then 'Booked' else 'Held' end)
  on conflict do nothing;
  return case when found then 'ok' else 'taken' end;
end $$;

create or replace function public.lobby_paid(p_me uuid, p_id text)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  update public.lobby_bookings b set paid = true from public.lobby_people p
  where p.token = p_me and b.person = p.id and b.id = p_id and b.state = 'Held';
  return found;
end $$;

-- Takes back a booking that hasn't started, or clears a refused one from the phone.
create or replace function public.lobby_cancel(p_me uuid, p_id text)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  delete from public.lobby_bookings b using public.lobby_people p, public.lobby_complexes c
  where p.token = p_me and b.person = p.id and b.id = p_id and c.staff = b.complex
    and (b.state = 'Refused' or public.lobby_price(c.board, b.facility, b.day, b.slot) is not null);
  return found;
end $$;

revoke all on function public.lobby_board_ok(jsonb), public.lobby_price(jsonb, integer, date, integer), public.lobby_open(text, jsonb, jsonb), public.lobby_close(uuid),
  public.lobby_sync(uuid, jsonb), public.lobby_place(uuid, text, integer, date, integer, text), public.lobby_settle(uuid, text, text), public.lobby_admit(uuid, uuid, boolean),
  public.lobby_view(uuid, uuid), public.lobby_join(uuid, text, text, text), public.lobby_request(uuid, integer, date, integer), public.lobby_paid(uuid, text), public.lobby_cancel(uuid, text)
  from public, anon, authenticated;
grant execute on function public.lobby_open(text, jsonb, jsonb), public.lobby_close(uuid),
  public.lobby_sync(uuid, jsonb), public.lobby_place(uuid, text, integer, date, integer, text), public.lobby_settle(uuid, text, text), public.lobby_admit(uuid, uuid, boolean),
  public.lobby_view(uuid, uuid), public.lobby_join(uuid, text, text, text), public.lobby_request(uuid, integer, date, integer), public.lobby_paid(uuid, text), public.lobby_cancel(uuid, text)
  to anon;

-- Everything goes after a day, even when nobody opens the demo.
create extension if not exists pg_cron;
select cron.schedule('lobby-complexes-cleanup', '*/15 * * * *', $$delete from public.lobby_complexes where created_at < now() - interval '24 hours'$$);
