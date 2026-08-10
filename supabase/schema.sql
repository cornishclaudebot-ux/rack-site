-- ============================================================
-- RACK RESERVE: the one-of-one table reservation engine.
-- Runs on a free-tier Supabase project. The static site talks
-- to two SECURITY DEFINER functions only; the bookings table
-- itself is never readable or writable by the public role, so
-- no PII leaks and no client can forge state. Double-booking
-- is impossible by construction: bookings serialize on a per-
-- day advisory lock and capacity is re-checked inside it.
-- ============================================================

create table if not exists reserve_settings (
  id int primary key default 1 check (id = 1),
  capacity_indoor int not null default 7,   -- TODO: Ed confirms the true indoor table count
  capacity_patio  int not null default 3,   -- verified: 3 patio tables (their own site)
  max_tables_per_booking int not null default 4,
  max_hours_per_booking  int not null default 3
);
insert into reserve_settings (id) values (1) on conflict do nothing;

create table if not exists bookings (
  id bigint generated always as identity primary key,
  code text not null unique,
  day date not null,
  start_hour numeric(4,1) not null,          -- 24h decimal; past-midnight uses >24 (e.g. 25 = 1 AM)
  hours int not null check (hours between 1 and 6),
  tables int not null check (tables between 1 and 8),
  name text not null,
  phone text not null,
  email text,
  status text not null default 'confirmed' check (status in ('confirmed','cancelled','no_show','seated')),
  created_at timestamptz not null default now()
);
create index if not exists bookings_day_idx on bookings (day) where status = 'confirmed';

alter table bookings enable row level security;
alter table reserve_settings enable row level security;

-- staff (any authenticated user of this project) manage bookings
create policy staff_read  on bookings for select to authenticated using (true);
create policy staff_write on bookings for update to authenticated using (true);
create policy settings_read on reserve_settings for select to authenticated using (true);
-- the public role gets NOTHING directly; it goes through the functions below

-- hourly availability for a day: counts only, zero PII
create or replace function reserve_availability(p_day date)
returns table (hour_slot numeric, booked int)
language sql security definer set search_path = public as $$
  select h.hour_slot,
         coalesce(sum(b.tables) filter (
           where b.day = p_day and b.status = 'confirmed'
             and b.start_hour < h.hour_slot + 1
             and b.start_hour + b.hours > h.hour_slot), 0)::int
  from generate_series(8, 26, 1) as h(hour_slot)
  left join bookings b on true
  group by h.hour_slot
  order by h.hour_slot;
$$;

-- atomic booking: serialize per day, re-check capacity inside the lock
create or replace function reserve_book(
  p_day date, p_start numeric, p_hours int, p_tables int,
  p_name text, p_phone text, p_email text default null
) returns json
language plpgsql security definer set search_path = public as $$
declare
  s reserve_settings;
  cap int;
  peak int;
  new_code text;
begin
  select * into s from reserve_settings where id = 1;
  if p_tables < 1 or p_tables > s.max_tables_per_booking then
    return json_build_object('ok', false, 'error', 'table_count');
  end if;
  if p_hours < 1 or p_hours > s.max_hours_per_booking then
    return json_build_object('ok', false, 'error', 'hours');
  end if;
  if p_day < current_date or p_day > current_date + 30 then
    return json_build_object('ok', false, 'error', 'day_range');
  end if;
  if length(trim(p_name)) < 2 or length(regexp_replace(p_phone, '\D', '', 'g')) < 10 then
    return json_build_object('ok', false, 'error', 'contact');
  end if;

  cap := s.capacity_indoor + s.capacity_patio;
  perform pg_advisory_xact_lock(hashtext('rack_reserve_' || p_day::text));

  select coalesce(max(hourly.total), 0) into peak from (
    select sum(b.tables) as total
    from generate_series(floor(p_start)::int, ceil(p_start + p_hours)::int - 1) as h(hr)
    left join bookings b
      on b.day = p_day and b.status = 'confirmed'
     and b.start_hour < h.hr + 1 and b.start_hour + b.hours > h.hr
    group by h.hr
  ) hourly;

  if peak + p_tables > cap then
    return json_build_object('ok', false, 'error', 'full');
  end if;

  new_code := 'RK-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 5));
  insert into bookings (code, day, start_hour, hours, tables, name, phone, email)
  values (new_code, p_day, p_start, p_hours, p_tables, trim(p_name), trim(p_phone), nullif(trim(p_email), ''));

  return json_build_object('ok', true, 'code', new_code);
end;
$$;

-- the public role may execute exactly these two functions
revoke all on function reserve_availability(date) from public;
revoke all on function reserve_book(date, numeric, int, int, text, text, text) from public;
grant execute on function reserve_availability(date) to anon;
grant execute on function reserve_book(date, numeric, int, int, text, text, text) to anon;
grant execute on function reserve_availability(date) to authenticated;
