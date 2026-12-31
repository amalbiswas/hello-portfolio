-- How many enquiries each visitor has had read today. Safe to run more than once.
-- A visitor is a scrambled code made from their internet address and a secret, never the address itself.
-- Nobody can read or change the table directly. The function below is the only way in.
create table if not exists public.enquiry_turns (
  day date not null,
  visitor text not null check (visitor ~ '^[0-9a-f]{64}$'),
  used int not null default 1,
  primary key (day, visitor)
);
alter table public.enquiry_turns enable row level security;
revoke all on public.enquiry_turns from anon, authenticated;

-- Returns false when the visitor has used today's 15 turns. The day starts at midnight in India.
create or replace function public.enquiry_take_turn(p_visitor text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  today date := (now() at time zone 'Asia/Kolkata')::date;
begin
  delete from public.enquiry_turns where day < today;
  -- Calling this needs no account, so this stops a script from filling the database.
  if (select count(*) from public.enquiry_turns) >= 5000 then
    raise exception 'Too many visitors today';
  end if;
  insert into public.enquiry_turns as t (day, visitor) values (today, p_visitor)
    on conflict (day, visitor) do update set used = t.used + 1 where t.used < 15;
  return found;
end $$;

revoke all on function public.enquiry_take_turn(text) from public;
grant execute on function public.enquiry_take_turn(text) to anon;
