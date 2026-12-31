-- Trips a transporter has shared with a driver, and the proof of delivery that comes back. Safe to run more than once.
-- Nobody can read or change the table directly. The four functions below are the only way in,
-- and each needs the trip's token, which is random and only in the driver's link.
create table if not exists public.fleet_trips (
  token uuid primary key default gen_random_uuid(),
  lr integer not null check (lr between 1 and 9999999),
  origin text not null check (char_length(origin) between 1 and 40),
  destination text not null check (char_length(destination) between 1 and 40),
  customer text not null check (char_length(customer) between 1 and 60),
  vehicle text not null check (char_length(vehicle) between 1 and 15),
  goods text not null check (char_length(goods) between 1 and 60),
  packages integer not null check (packages between 1 and 99999),
  created_at timestamptz not null default now(),
  delivered_at timestamptz,
  received integer check (received between 0 and packages),
  note text check (char_length(note) <= 200),
  receiver text check (char_length(receiver) between 1 and 60),
  signature text check (char_length(signature) <= 8000 and signature ~ '^(M\d+ \d+(L\d+ \d+)*)*$'),
  photo text check (char_length(photo) <= 200000 and photo ~ '^data:image/jpeg;base64,[A-Za-z0-9+/]+=*$'),
  check ((delivered_at is null) = (photo is null) and num_nulls(delivered_at, received, note, receiver, signature, photo) in (0, 6))
);
create index if not exists fleet_trips_created_at on public.fleet_trips (created_at);
alter table public.fleet_trips enable row level security;
revoke all on public.fleet_trips from anon, authenticated;

create or replace function public.fleet_share(
  p_lr integer, p_origin text, p_destination text, p_customer text, p_vehicle text, p_goods text, p_packages integer
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  new_token uuid;
begin
  delete from public.fleet_trips where created_at < now() - interval '24 hours';
  -- Sharing needs no account. Every photo needs a shared trip, so this also caps the photos at about 60 MB a day.
  if (select count(*) from public.fleet_trips) >= 300 then
    raise exception 'Too many trips were shared today';
  end if;
  insert into public.fleet_trips (lr, origin, destination, customer, vehicle, goods, packages)
    values (p_lr, p_origin, p_destination, p_customer, p_vehicle, p_goods, p_packages) returning token into new_token;
  return new_token;
end $$;

-- What the driver sees. The proof is left out.
create or replace function public.fleet_trip(p_token uuid)
returns table (lr integer, origin text, destination text, customer text, vehicle text, goods text, packages integer, delivered_at timestamptz, receiver text)
language sql stable security definer set search_path = '' as $$
  select t.lr, t.origin, t.destination, t.customer, t.vehicle, t.goods, t.packages, t.delivered_at, t.receiver
  from public.fleet_trips t
  where t.token = p_token and t.created_at > now() - interval '24 hours';
$$;

-- The first proof counts. Returns false when the trip is gone or already delivered.
create or replace function public.fleet_deliver(p_token uuid, p_received integer, p_note text, p_receiver text, p_signature text, p_photo text)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  update public.fleet_trips t
  set delivered_at = now(), received = p_received, note = p_note, receiver = p_receiver, signature = p_signature, photo = p_photo
  where t.token = p_token and t.delivered_at is null and t.created_at > now() - interval '24 hours';
  return found;
end $$;

-- For the office, which stops asking about a trip once it has the proof.
create or replace function public.fleet_proofs(p_tokens uuid[])
returns table (token uuid, delivered_at timestamptz, received integer, note text, receiver text, signature text, photo text)
language sql stable security definer set search_path = '' as $$
  select t.token, t.delivered_at, t.received, t.note, t.receiver, t.signature, t.photo
  from public.fleet_trips t
  where t.token = any (p_tokens[1:20]) and t.delivered_at is not null and t.created_at > now() - interval '24 hours';
$$;

revoke all on function public.fleet_share(integer, text, text, text, text, text, integer), public.fleet_trip(uuid),
  public.fleet_deliver(uuid, integer, text, text, text, text), public.fleet_proofs(uuid[]) from public;
grant execute on function public.fleet_share(integer, text, text, text, text, text, integer), public.fleet_trip(uuid),
  public.fleet_deliver(uuid, integer, text, text, text, text), public.fleet_proofs(uuid[]) to anon;

-- Photos go after a day even when nobody opens the demo.
create extension if not exists pg_cron;
select cron.schedule('fleet-trips-cleanup', '*/15 * * * *', $$delete from public.fleet_trips where created_at < now() - interval '24 hours'$$);
