-- Repair estimates a garage has shared with a customer. Safe to run more than once.
-- Nobody can read or change the table directly. The three functions below are the only way in,
-- and each needs the estimate's token, which is random and only in the customer's link.
create table if not exists public.garage_estimates (
  token uuid primary key default gen_random_uuid(),
  car text not null check (char_length(car) between 1 and 40),
  plate text not null check (char_length(plate) between 1 and 15),
  damage text[] not null check (cardinality(damage) = 4 and damage <@ array['None', 'Scratch', 'Dent', 'Crack']),
  items jsonb not null,
  approved boolean[],
  created_at timestamptz not null default now()
);
create index if not exists garage_estimates_created_at on public.garage_estimates (created_at);
alter table public.garage_estimates enable row level security;
revoke all on public.garage_estimates from anon, authenticated;

create or replace function public.garage_share(p_car text, p_plate text, p_damage text[], p_items jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  clean jsonb;
  new_token uuid;
begin
  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) not between 1 and 12 then
    raise exception 'An estimate needs 1 to 12 items';
  end if;
  if exists (
    select 1 from jsonb_array_elements(p_items) i
    where jsonb_typeof(i -> 'name') is distinct from 'string' or char_length(i ->> 'name') not between 1 and 60
      or jsonb_typeof(i -> 'price') is distinct from 'number' or (i ->> 'price')::numeric not between 1 and 500000
      or (i ->> 'price')::numeric % 1 <> 0
  ) then
    raise exception 'An item has a wrong name or price';
  end if;
  delete from public.garage_estimates where created_at < now() - interval '14 days';
  -- Sharing needs no account, so this stops a script from filling the database.
  if (select count(*) from public.garage_estimates where created_at > now() - interval '1 hour') >= 100 then
    raise exception 'Too many estimates were shared in the last hour';
  end if;
  select jsonb_agg(jsonb_build_object('name', i ->> 'name', 'price', (i ->> 'price')::numeric::int) order by n)
    into clean from jsonb_array_elements(p_items) with ordinality as t(i, n);
  insert into public.garage_estimates (car, plate, damage, items)
    values (p_car, p_plate, p_damage, clean) returning token into new_token;
  return new_token;
end $$;

create or replace function public.garage_read(p_tokens uuid[])
returns table (token uuid, car text, plate text, damage text[], items jsonb, approved boolean[])
language sql stable security definer set search_path = '' as $$
  select e.token, e.car, e.plate, e.damage, e.items, e.approved
  from public.garage_estimates e
  where e.token = any (p_tokens[1:50]) and e.created_at > now() - interval '14 days';
$$;

-- The first answer counts. Returns false when the estimate is gone, already answered or the answer doesn't fit it.
create or replace function public.garage_answer(p_token uuid, p_approved boolean[])
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  update public.garage_estimates e set approved = p_approved
  where e.token = p_token and e.approved is null and e.created_at > now() - interval '14 days'
    and array_ndims(p_approved) = 1 and cardinality(p_approved) = jsonb_array_length(e.items)
    and array_position(p_approved, null) is null;
  return found;
end $$;

revoke all on function public.garage_share(text, text, text[], jsonb), public.garage_read(uuid[]), public.garage_answer(uuid, boolean[]) from public;
grant execute on function public.garage_share(text, text, text[], jsonb), public.garage_read(uuid[]), public.garage_answer(uuid, boolean[]) to anon;
