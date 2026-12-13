-- FORM / single-studio booking core
create extension if not exists pgcrypto;
create extension if not exists btree_gist;

create table if not exists public.studio_settings (
  id boolean primary key default true check (id),
  timezone text not null default 'Europe/Moscow',
  open_days int[] not null default array[1,2,3,4,5,6],
  opens_at time not null default '09:00',
  closes_at time not null default '20:00',
  slot_step_minutes int not null default 30,
  updated_at timestamptz not null default now()
);
insert into public.studio_settings(id) values(true) on conflict(id) do nothing;

create table if not exists public.owner_members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null default '',
  duration_minutes int not null check(duration_minutes > 0),
  buffer_minutes int not null default 0 check(buffer_minutes >= 0),
  price numeric(12,2),
  active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create table if not exists public.resources (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  active boolean not null default true
);
insert into public.resources(name) select 'Пост 1' where not exists(select 1 from public.resources);

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  booking_code text not null unique default upper(substr(encode(gen_random_bytes(6),'hex'),1,8)),
  service_id uuid not null references public.services(id),
  resource_id uuid not null references public.resources(id),
  customer_name text not null,
  phone text not null,
  vehicle text,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status text not null default 'confirmed' check(status in ('confirmed','completed','cancelled')),
  idempotency_key uuid not null unique,
  created_at timestamptz not null default now(),
  check(ends_at > starts_at)
);
alter table public.bookings add constraint bookings_resource_no_overlap
  exclude using gist (resource_id with =, tstzrange(starts_at, ends_at, '[)') with &&)
  where (status = 'confirmed');

create or replace function public.is_owner()
returns boolean language sql stable security definer set search_path=public
as $$ select exists(select 1 from public.owner_members where user_id=auth.uid()) $$;

alter table public.studio_settings enable row level security;
alter table public.owner_members enable row level security;
alter table public.services enable row level security;
alter table public.resources enable row level security;
alter table public.bookings enable row level security;

create policy "public read active services" on public.services for select using(active or public.is_owner());
create policy "owner manages services" on public.services for all using(public.is_owner()) with check(public.is_owner());
create policy "owner reads studio settings" on public.studio_settings for select using(public.is_owner());
create policy "owner manages studio settings" on public.studio_settings for all using(public.is_owner()) with check(public.is_owner());
create policy "owner reads resources" on public.resources for select using(public.is_owner());
create policy "owner manages resources" on public.resources for all using(public.is_owner()) with check(public.is_owner());
create policy "owner reads bookings" on public.bookings for select using(public.is_owner());
create policy "owner updates bookings" on public.bookings for update using(public.is_owner()) with check(public.is_owner());
create policy "owner reads membership" on public.owner_members for select using(user_id=auth.uid());

create or replace function public.get_available_slots(p_service_id uuid, p_date date)
returns table(starts_at timestamptz, ends_at timestamptz)
language plpgsql security definer set search_path=public
as $$
declare cfg public.studio_settings%rowtype; svc public.services%rowtype; local_start timestamp; local_end timestamp; t timestamp; candidate_start timestamptz; candidate_end timestamptz;
begin
 select * into cfg from public.studio_settings where id=true;
 select * into svc from public.services where id=p_service_id and active=true;
 if svc.id is null then raise exception 'service_not_found'; end if;
 if extract(isodow from p_date)::int <> all(cfg.open_days) then return; end if;
 local_start := p_date + cfg.opens_at; local_end := p_date + cfg.closes_at;
 t := local_start;
 while t + make_interval(mins => svc.duration_minutes + svc.buffer_minutes) <= local_end loop
   candidate_start := t at time zone cfg.timezone;
   candidate_end := (t + make_interval(mins => svc.duration_minutes + svc.buffer_minutes)) at time zone cfg.timezone;
   if exists(select 1 from public.resources r where r.active and not exists(
      select 1 from public.bookings b where b.resource_id=r.id and b.status='confirmed'
      and tstzrange(b.starts_at,b.ends_at,'[)') && tstzrange(candidate_start,candidate_end,'[)')
   )) then
      starts_at := candidate_start; ends_at := candidate_end; return next;
   end if;
   t := t + make_interval(mins => cfg.slot_step_minutes);
 end loop;
end $$;

create or replace function public.create_booking(
 p_service_id uuid, p_starts_at timestamptz, p_customer_name text, p_phone text,
 p_vehicle text, p_idempotency_key uuid
) returns table(booking_code text, starts_at timestamptz)
language plpgsql security definer set search_path=public
as $$
declare svc public.services%rowtype; cfg public.studio_settings%rowtype; chosen_resource uuid; finish timestamptz; existing public.bookings%rowtype;
begin
 select * into existing from public.bookings where idempotency_key=p_idempotency_key;
 if existing.id is not null then
   if existing.service_id<>p_service_id or existing.starts_at<>p_starts_at or existing.customer_name<>p_customer_name or existing.phone<>p_phone or coalesce(existing.vehicle,'')<>coalesce(p_vehicle,'') then raise exception 'idempotency_payload_mismatch'; end if;
   return query select existing.booking_code,existing.starts_at; return;
 end if;
 select * into svc from public.services where id=p_service_id and active=true;
 if svc.id is null then raise exception 'service_not_found'; end if;
 select * into cfg from public.studio_settings where id=true;
 finish := p_starts_at + make_interval(mins => svc.duration_minutes + svc.buffer_minutes);
 if p_starts_at <= now() then raise exception 'slot_unavailable'; end if;
 if not exists(select 1 from public.get_available_slots(p_service_id,(p_starts_at at time zone cfg.timezone)::date) s where s.starts_at=p_starts_at) then raise exception 'slot_unavailable'; end if;
 select r.id into chosen_resource from public.resources r where r.active and not exists(
   select 1 from public.bookings b where b.resource_id=r.id and b.status='confirmed'
   and tstzrange(b.starts_at,b.ends_at,'[)') && tstzrange(p_starts_at,finish,'[)')
 ) order by r.name for update skip locked limit 1;
 if chosen_resource is null then raise exception 'slot_unavailable'; end if;
 insert into public.bookings(service_id,resource_id,customer_name,phone,vehicle,starts_at,ends_at,idempotency_key)
 values(p_service_id,chosen_resource,trim(p_customer_name),trim(p_phone),nullif(trim(p_vehicle),''),p_starts_at,finish,p_idempotency_key)
 returning bookings.booking_code,bookings.starts_at into booking_code,starts_at;
 return next;
exception when exclusion_violation or unique_violation then
 raise exception 'slot_unavailable';
end $$;

create or replace function public.owner_update_booking_status(p_booking_id uuid,p_status text)
returns void language plpgsql security definer set search_path=public
as $$
begin
 if not public.is_owner() then raise exception 'not_authorized'; end if;
 if p_status not in ('confirmed','completed','cancelled') then raise exception 'invalid_status'; end if;
 update public.bookings set status=p_status where id=p_booking_id;
end $$;

revoke all on function public.create_booking(uuid,timestamptz,text,text,text,uuid) from public;
grant execute on function public.create_booking(uuid,timestamptz,text,text,text,uuid) to anon, authenticated;
revoke all on function public.get_available_slots(uuid,date) from public;
grant execute on function public.get_available_slots(uuid,date) to anon, authenticated;
grant execute on function public.owner_update_booking_status(uuid,text) to authenticated;
grant select on public.services to anon, authenticated;
grant select,insert,update,delete on public.services,public.resources,public.studio_settings to authenticated;
grant select,update on public.bookings to authenticated;

-- Optional demo service seed. Prices intentionally remain NULL until supplied by the studio.
insert into public.services(name,description,duration_minutes,price,sort_order) values
 ('Детейлинг-мойка','Деликатная очистка кузова и труднодоступных зон.',90,null,1),
 ('Детейлинг салона','Комплексный уход за интерьером и материалами.',180,null,2),
 ('Полировка кузова','Восстановление внешнего вида лакокрасочного покрытия.',360,null,3),
 ('Защитное покрытие','Подготовка поверхности и нанесение защитного состава.',240,null,4)
on conflict do nothing;
