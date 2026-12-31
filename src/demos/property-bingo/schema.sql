-- Shortlists a broker has shared with a customer, and the answers that come back. Safe to run more than once.
-- Nobody can read or change the table directly. The four functions below are the only way in,
-- and each needs the shortlist's token, which is random and only in the customer's link.

-- One to three places, each with exactly these seven facts. There is no room for an owner's name, number or address.
create or replace function public.property_places_ok(places jsonb)
returns boolean language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(places) <> 'array' or jsonb_array_length(places) not between 1 and 3 then false else (
    select bool_and(case when jsonb_typeof(p) <> 'object' then false else
      (select count(*) from jsonb_object_keys(p)) = 7
      and coalesce(p ->> 'id' ~ '^\d{1,9}$', false)
      and coalesce(char_length(p ->> 'title') between 1 and 60, false)
      and coalesce(char_length(p ->> 'area') between 1 and 60, false)
      and coalesce(char_length(p ->> 'price') between 1 and 40, false)
      and coalesce(char_length(p ->> 'details') <= 300, false)
      and coalesce(char_length(p ->> 'misses') <= 300, false)
      and coalesce(char_length(p ->> 'photo') <= 60000 and p ->> 'photo' ~ '^data:image/jpeg;base64,[A-Za-z0-9+/]+=*$', false)
    end) from jsonb_array_elements(places) p
  ) end;
$$;

create table if not exists public.property_shortlists (
  token uuid primary key default gen_random_uuid(),
  customer text not null check (char_length(customer) between 1 and 60),
  places jsonb not null check (public.property_places_ok(places)),
  answers jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index if not exists property_shortlists_created_at on public.property_shortlists (created_at);
alter table public.property_shortlists enable row level security;
revoke all on public.property_shortlists from anon, authenticated;

create or replace function public.property_share(p_customer text, p_places jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  new_token uuid;
begin
  delete from public.property_shortlists where created_at < now() - interval '24 hours';
  -- Sharing needs no account, so this caps the photos at about 55 MB a day.
  if (select count(*) from public.property_shortlists) >= 300 then
    raise exception 'Too many shortlists were shared today';
  end if;
  insert into public.property_shortlists (customer, places) values (p_customer, p_places) returning token into new_token;
  return new_token;
end $$;

-- What the customer sees.
create or replace function public.property_shortlist(p_token uuid)
returns table (customer text, places jsonb, answers jsonb)
language sql stable security definer set search_path = '' as $$
  select s.customer, s.places, s.answers
  from public.property_shortlists s
  where s.token = p_token and s.created_at > now() - interval '24 hours';
$$;

-- A customer can change an answer. Returns false when the link has closed or the place isn't in it.
create or replace function public.property_answer(p_token uuid, p_place integer, p_answer text)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if p_answer is null or p_answer not in ('Liked', 'Too costly', 'Too small', 'Wrong area', 'Other reason') then
    raise exception 'That is not one of the answers';
  end if;
  update public.property_shortlists s
  set answers = s.answers || jsonb_build_object(p_place::text, p_answer)
  where s.token = p_token and s.created_at > now() - interval '24 hours'
    and exists (select 1 from jsonb_array_elements(s.places) p where p ->> 'id' = p_place::text);
  return found;
end $$;

-- For the broker, who asks while a link is open.
create or replace function public.property_answers(p_tokens uuid[])
returns table (token uuid, answers jsonb)
language sql stable security definer set search_path = '' as $$
  select s.token, s.answers
  from public.property_shortlists s
  where s.token = any (p_tokens[1:20]) and s.answers <> '{}' and s.created_at > now() - interval '24 hours';
$$;

revoke all on function public.property_places_ok(jsonb), public.property_share(text, jsonb), public.property_shortlist(uuid),
  public.property_answer(uuid, integer, text), public.property_answers(uuid[]) from public, anon, authenticated;
grant execute on function public.property_share(text, jsonb), public.property_shortlist(uuid),
  public.property_answer(uuid, integer, text), public.property_answers(uuid[]) to anon;

-- Photos go after a day even when nobody opens the demo.
create extension if not exists pg_cron;
select cron.schedule('property-shortlists-cleanup', '*/15 * * * *', $$delete from public.property_shortlists where created_at < now() - interval '24 hours'$$);
