-- BistroBeep: orders between customers' phones and a cafe's own screen. Safe to run more than once.
-- Nobody can read or change the tables directly. The functions below are the only way in, and each needs a random token:
--   staff: held by the cafe's own browser.   seat: in a table's QR code.   visit: one party at that table, until it pays.

create or replace function public.bistro_menu_ok(menu jsonb)
returns boolean language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(menu) <> 'array' or jsonb_array_length(menu) not between 1 and 40 then false else (
    select count(distinct i ->> 'id') = count(*) and bool_and(case when jsonb_typeof(i) <> 'object' then false else
      (select count(*) from jsonb_object_keys(i)) = 5
      and coalesce(i ->> 'id' ~ '^\d{1,6}$', false)
      and coalesce(char_length(i ->> 'name') between 1 and 40, false)
      and coalesce(char_length(i ->> 'group') between 1 and 20, false)
      and coalesce(jsonb_typeof(i -> 'soldOut') = 'boolean', false)
      and case when jsonb_typeof(i -> 'price') = 'number' then (i ->> 'price')::numeric between 1 and 10000 else false end
    end) from jsonb_array_elements(menu) i
  ) end;
$$;

create table if not exists public.bistro_cafes (
  staff uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 60),
  menu jsonb not null check (public.bistro_menu_ok(menu)),
  created_at timestamptz not null default now()
);
create table if not exists public.bistro_visits (
  token uuid primary key default gen_random_uuid(),
  cafe uuid not null references public.bistro_cafes on delete cascade,
  seat uuid not null,
  table_no integer not null check (table_no between 1 and 12),
  -- What the cafe last said about this table: accepted orders and the paid bill.
  view jsonb check (jsonb_typeof(view) = 'object' and octet_length(view::text) <= 12000),
  asked boolean not null default false,
  open boolean not null default true
);
create unique index if not exists bistro_visits_open_seat on public.bistro_visits (seat) where open;
create index if not exists bistro_visits_cafe on public.bistro_visits (cafe);
create table if not exists public.bistro_orders (
  id uuid primary key default gen_random_uuid(),
  visit uuid not null references public.bistro_visits on delete cascade,
  lines jsonb not null,
  note text not null check (char_length(note) <= 120),
  state text not null default 'new' check (state in ('new', 'accepted', 'declined')),
  created_at timestamptz not null default now()
);
create index if not exists bistro_orders_visit on public.bistro_orders (visit);
alter table public.bistro_cafes enable row level security;
alter table public.bistro_visits enable row level security;
alter table public.bistro_orders enable row level security;
revoke all on public.bistro_cafes, public.bistro_visits, public.bistro_orders from anon, authenticated;

-- For the cafe -------------------------------------------------------------

create or replace function public.bistro_open(p_name text, p_menu jsonb, p_tables integer)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  new_staff uuid;
  seats jsonb;
begin
  if p_tables is null or p_tables not between 1 and 12 then raise exception 'A cafe has 1 to 12 tables'; end if;
  delete from public.bistro_cafes where created_at < now() - interval '24 hours';
  -- Opening needs no account, so this and the limits below cap what strangers can store in a day.
  if (select count(*) from public.bistro_cafes) >= 150 then raise exception 'Too many cafes were opened today'; end if;
  insert into public.bistro_cafes (name, menu) values (p_name, p_menu) returning staff into new_staff;
  with made as (
    insert into public.bistro_visits (cafe, seat, table_no) select new_staff, gen_random_uuid(), n from generate_series(1, p_tables) n returning seat, table_no
  ) select jsonb_agg(seat order by table_no) into seats from made;
  return jsonb_build_object('staff', new_staff, 'seats', seats);
end $$;

create or replace function public.bistro_close(p_staff uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  delete from public.bistro_cafes where staff = p_staff;
  return found;
end $$;

-- Saves what the cafe changed, and returns the orders that wait. Null when the cafe's day is over.
create or replace function public.bistro_sync(p_staff uuid, p_menu jsonb, p_views jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.bistro_cafes where staff = p_staff and created_at > now() - interval '24 hours') then return null; end if;
  if p_menu is not null then update public.bistro_cafes set menu = p_menu where staff = p_staff; end if;
  if p_views is not null then
    update public.bistro_visits v set view = p_views -> (v.table_no::text)
    where v.cafe = p_staff and v.open and p_views ? (v.table_no::text);
  end if;
  return jsonb_build_object(
    'orders', coalesce((
      select jsonb_agg(jsonb_build_object('id', o.id, 'table', v.table_no, 'at', o.created_at, 'lines', o.lines, 'note', o.note) order by o.created_at)
      from public.bistro_orders o join public.bistro_visits v on v.token = o.visit
      where v.cafe = p_staff and v.open and o.state = 'new'), '[]'),
    'asked', coalesce((select jsonb_agg(v.table_no) from public.bistro_visits v where v.cafe = p_staff and v.open and v.asked), '[]'));
end $$;

-- False when the customer took the order back first.
create or replace function public.bistro_answer(p_staff uuid, p_order uuid, p_accept boolean, p_view jsonb)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  its_visit uuid;
begin
  update public.bistro_orders o set state = case when p_accept then 'accepted' else 'declined' end
  from public.bistro_visits v
  where o.id = p_order and o.state = 'new' and v.token = o.visit and v.cafe = p_staff and v.open
  returning v.token into its_visit;
  if its_visit is null then return false; end if;
  -- Saved together, so the customer never sees the order vanish in between.
  if p_accept then update public.bistro_visits set view = p_view where token = its_visit; end if;
  return true;
end $$;

-- Ends the visit with its paid bill, and starts a new one for the next guests. Returns 'ok', 'waiting' or 'closed'.
create or replace function public.bistro_clear(p_staff uuid, p_table integer, p_view jsonb)
returns text language plpgsql security definer set search_path = '' as $$
declare
  old public.bistro_visits;
begin
  select v.* into old from public.bistro_visits v join public.bistro_cafes c on c.staff = v.cafe
  where v.cafe = p_staff and v.table_no = p_table and v.open and c.created_at > now() - interval '24 hours' for update of v;
  if old.token is null then return 'closed'; end if;
  if exists (select 1 from public.bistro_orders where visit = old.token and state = 'new') then return 'waiting'; end if;
  update public.bistro_visits set open = false, view = p_view where token = old.token;
  if (select count(*) from public.bistro_visits where cafe = p_staff) < 60 then
    insert into public.bistro_visits (cafe, seat, table_no) values (p_staff, old.seat, p_table);
  end if;
  return 'ok';
end $$;

-- For the customer -----------------------------------------------------------

-- The party now at the table. Null when the code no longer works.
create or replace function public.bistro_sit(p_seat uuid)
returns uuid language sql stable security definer set search_path = '' as $$
  select v.token from public.bistro_visits v join public.bistro_cafes c on c.staff = v.cafe
  where v.seat = p_seat and v.open and c.created_at > now() - interval '24 hours';
$$;

create or replace function public.bistro_visit(p_visit uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('name', c.name, 'table', v.table_no, 'menu', c.menu, 'view', v.view, 'asked', v.asked, 'open', v.open,
    'orders', coalesce((
      select jsonb_agg(jsonb_build_object('id', o.id, 'lines', o.lines, 'note', o.note, 'state', o.state) order by o.created_at)
      from public.bistro_orders o where o.visit = v.token and o.state <> 'accepted'), '[]'))
  from public.bistro_visits v join public.bistro_cafes c on c.staff = v.cafe
  where v.token = p_visit and c.created_at > now() - interval '24 hours';
$$;

-- The phone sends item numbers and quantities only. Names and prices come from the cafe's menu.
-- Returns 'ok', 'closed', 'changed' (something sold out) or 'busy' (too many orders).
create or replace function public.bistro_order(p_visit uuid, p_items jsonb, p_note text)
returns text language plpgsql security definer set search_path = '' as $$
declare
  its_cafe uuid;
  its_menu jsonb;
  new_lines jsonb;
  wanted integer;
begin
  if jsonb_typeof(p_items) is distinct from 'object' then raise exception 'An order is a list of items'; end if;
  select count(*) into wanted from jsonb_object_keys(p_items);
  if wanted not between 1 and 20 or exists (select 1 from jsonb_each_text(p_items) where value is null or value !~ '^([1-9]|1\d|20)$') then
    raise exception 'An order has 1 to 20 items, and up to 20 of each';
  end if;
  select c.staff, c.menu into its_cafe, its_menu from public.bistro_visits v join public.bistro_cafes c on c.staff = v.cafe
  where v.token = p_visit and v.open and c.created_at > now() - interval '24 hours' for update of v;
  if its_cafe is null then return 'closed'; end if;
  if (select count(*) from public.bistro_orders where visit = p_visit and state = 'new') >= 5
    or (select count(*) from public.bistro_orders o join public.bistro_visits v on v.token = o.visit where v.cafe = its_cafe) >= 300 then
    return 'busy';
  end if;
  select jsonb_agg(jsonb_build_object('id', i -> 'id', 'name', i -> 'name', 'price', i -> 'price', 'qty', (p_items ->> (i ->> 'id'))::integer))
  into new_lines from jsonb_array_elements(its_menu) i where p_items ? (i ->> 'id') and not (i ->> 'soldOut')::boolean;
  if new_lines is null or jsonb_array_length(new_lines) <> wanted then return 'changed'; end if;
  insert into public.bistro_orders (visit, lines, note) values (p_visit, new_lines, coalesce(p_note, ''));
  return 'ok';
end $$;

-- False once the cafe has accepted it.
create or replace function public.bistro_cancel(p_visit uuid, p_order uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  delete from public.bistro_orders where id = p_order and visit = p_visit and state = 'new';
  return found;
end $$;

create or replace function public.bistro_ask(p_visit uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  update public.bistro_visits set asked = true where token = p_visit and open;
  return found;
end $$;

revoke all on function public.bistro_menu_ok(jsonb), public.bistro_open(text, jsonb, integer), public.bistro_close(uuid), public.bistro_sync(uuid, jsonb, jsonb),
  public.bistro_answer(uuid, uuid, boolean, jsonb), public.bistro_clear(uuid, integer, jsonb), public.bistro_sit(uuid), public.bistro_visit(uuid),
  public.bistro_order(uuid, jsonb, text), public.bistro_cancel(uuid, uuid), public.bistro_ask(uuid) from public, anon, authenticated;
grant execute on function public.bistro_open(text, jsonb, integer), public.bistro_close(uuid), public.bistro_sync(uuid, jsonb, jsonb),
  public.bistro_answer(uuid, uuid, boolean, jsonb), public.bistro_clear(uuid, integer, jsonb), public.bistro_sit(uuid), public.bistro_visit(uuid),
  public.bistro_order(uuid, jsonb, text), public.bistro_cancel(uuid, uuid), public.bistro_ask(uuid) to anon;

-- Everything goes after a day, even when nobody opens the demo.
create extension if not exists pg_cron;
select cron.schedule('bistro-cafes-cleanup', '*/15 * * * *', $$delete from public.bistro_cafes where created_at < now() - interval '24 hours'$$);
