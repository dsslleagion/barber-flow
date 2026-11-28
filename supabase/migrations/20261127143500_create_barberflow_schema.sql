create table if not exists public.admin_users (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.admin_users where user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

create table if not exists public.barbers (
  id text primary key,
  name text not null,
  role text not null,
  specialty text not null default '',
  avatar text not null default '',
  rating numeric(3, 2) not null default 5,
  review_count integer not null default 0,
  bio text not null default '',
  available_days integer[] not null default array[1, 2, 3, 4, 5, 6]
);

create table if not exists public.services (
  id text primary key,
  name text not null,
  category text not null check (category in ('corte', 'barba', 'combo', 'tratamento')),
  price numeric(10, 2) not null check (price >= 0),
  duration_minutes integer not null check (duration_minutes > 0),
  description text not null default '',
  popular boolean not null default false
);

create table if not exists public.company_settings (
  id integer primary key check (id = 1),
  name text not null,
  slogan text not null,
  logo_url text not null default '',
  phone text not null,
  address text not null,
  open_hours text not null
);

create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  code text not null unique default (
    'BF-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12))
  ),
  customer_name text not null,
  customer_phone text not null,
  service_id text not null,
  service_name text not null,
  service_price numeric(10, 2) not null,
  service_duration integer not null,
  barber_id text not null,
  barber_name text not null,
  appointment_date date not null,
  appointment_time text not null,
  status text not null default 'confirmed'
    check (status in ('confirmed', 'completed', 'cancelled')),
  notes text not null default '',
  created_at timestamptz not null default now()
);

create unique index if not exists appointments_active_slot_unique
  on public.appointments (appointment_date, appointment_time, barber_id)
  where status <> 'cancelled';
create index if not exists appointments_customer_phone_idx
  on public.appointments (customer_phone);

create table if not exists public.blocked_slots (
  id uuid primary key default gen_random_uuid(),
  barber_id text not null,
  slot_date date not null,
  slot_time text not null,
  reason text not null default ''
);

alter table public.admin_users enable row level security;
alter table public.barbers enable row level security;
alter table public.services enable row level security;
alter table public.company_settings enable row level security;
alter table public.appointments enable row level security;
alter table public.blocked_slots enable row level security;

drop policy if exists "Admins manage allowlisted admins" on public.admin_users;
drop policy if exists "Admins read own allowlist record" on public.admin_users;
drop policy if exists "Public can read barbers" on public.barbers;
drop policy if exists "Admins manage barbers" on public.barbers;
drop policy if exists "Public can read services" on public.services;
drop policy if exists "Admins manage services" on public.services;
drop policy if exists "Public can read company settings" on public.company_settings;
drop policy if exists "Admins manage company settings" on public.company_settings;
drop policy if exists "Admins manage appointments" on public.appointments;
drop policy if exists "Admins manage blocked slots" on public.blocked_slots;

create policy "Admins read own allowlist record"
  on public.admin_users for select to authenticated using (user_id = (select auth.uid()));
create policy "Public can read barbers"
  on public.barbers for select to anon, authenticated using (true);
create policy "Admins manage barbers"
  on public.barbers for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy "Public can read services"
  on public.services for select to anon, authenticated using (true);
create policy "Admins manage services"
  on public.services for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy "Public can read company settings"
  on public.company_settings for select to anon, authenticated using (true);
create policy "Admins manage company settings"
  on public.company_settings for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy "Admins manage appointments"
  on public.appointments for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy "Admins manage blocked slots"
  on public.blocked_slots for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

grant select on public.barbers, public.services, public.company_settings to anon, authenticated;
grant select on public.admin_users to authenticated;
grant insert, update, delete on public.barbers, public.services, public.company_settings to authenticated;
grant select, insert, update, delete on public.appointments, public.blocked_slots to authenticated;

create or replace function public.get_available_times(p_date date, p_barber_id text)
returns table ("time" text, available boolean, reason text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  slot text;
  free_count integer;
begin
  for slot in select unnest(array[
    '09:00', '09:40', '10:20', '11:00', '11:40',
    '13:20', '14:00', '14:40', '15:20', '16:00',
    '16:40', '17:20', '18:00', '18:40', '19:20'
  ])
  loop
    if p_barber_id = 'any' then
      select count(*) into free_count
      from public.barbers b
      where not exists (
        select 1 from public.appointments a
        where a.appointment_date = p_date and a.appointment_time = slot
          and a.barber_id = b.id and a.status <> 'cancelled'
      )
      and not exists (
        select 1 from public.blocked_slots bs
        where bs.slot_date = p_date and bs.slot_time = slot
          and (bs.barber_id = b.id or bs.barber_id = 'all')
      );
      return query select slot, free_count > 0,
        case when free_count = 0 then 'Todos os barbeiros ocupados' else null end;
    elsif exists (
      select 1 from public.blocked_slots bs
      where bs.slot_date = p_date and bs.slot_time = slot
        and (bs.barber_id = p_barber_id or bs.barber_id = 'all')
    ) then
      return query select slot, false, 'Horário reservado/bloqueado';
    elsif exists (
      select 1 from public.appointments a
      where a.appointment_date = p_date and a.appointment_time = slot
        and a.barber_id = p_barber_id and a.status <> 'cancelled'
    ) then
      return query select slot, false, 'Barbeiro já agendado neste horário';
    else
      return query select slot, true, null::text;
    end if;
  end loop;
end;
$$;

create or replace function public.create_appointment(
  p_customer_name text,
  p_customer_phone text,
  p_service_id text,
  p_barber_id text,
  p_date date,
  p_time text,
  p_notes text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  selected_barber public.barbers%rowtype;
  selected_service public.services%rowtype;
  new_appointment public.appointments%rowtype;
  candidate public.barbers%rowtype;
begin
  if p_date < current_date or extract(dow from p_date) = 0
    or p_time not in (
      '09:00', '09:40', '10:20', '11:00', '11:40',
      '13:20', '14:00', '14:40', '15:20', '16:00',
      '16:40', '17:20', '18:00', '18:40', '19:20'
    ) then
    raise exception 'Data ou horário inválido.';
  end if;

  if length(trim(p_customer_name)) = 0
    or length(regexp_replace(p_customer_phone, '[^0-9]', '', 'g')) < 10 then
    raise exception 'Informe nome e telefone válidos.';
  end if;

  select * into selected_service from public.services where id = p_service_id;
  if not found then raise exception 'Serviço não encontrado.'; end if;

  if p_barber_id = 'any' then
    for candidate in select * from public.barbers order by id loop
      if not exists (
        select 1 from public.appointments a
        where a.appointment_date = p_date and a.appointment_time = p_time
          and a.barber_id = candidate.id and a.status <> 'cancelled'
      ) and not exists (
        select 1 from public.blocked_slots bs
        where bs.slot_date = p_date and bs.slot_time = p_time
          and (bs.barber_id = candidate.id or bs.barber_id = 'all')
      ) then
        begin
          insert into public.appointments (
            customer_name, customer_phone, service_id, service_name,
            service_price, service_duration, barber_id, barber_name,
            appointment_date, appointment_time, notes
          ) values (
            trim(p_customer_name), trim(p_customer_phone), selected_service.id,
            selected_service.name, selected_service.price, selected_service.duration_minutes,
            candidate.id, candidate.name, p_date, p_time, coalesce(trim(p_notes), '')
          ) returning * into new_appointment;
          return to_jsonb(new_appointment);
        exception when unique_violation then
          continue;
        end;
      end if;
    end loop;
    raise exception 'Este horário acabou de ser reservado. Escolha outro horário.';
  end if;

  select * into selected_barber from public.barbers where id = p_barber_id;
  if not found then raise exception 'Barbeiro não encontrado.'; end if;

  if exists (
    select 1 from public.blocked_slots bs
    where bs.slot_date = p_date and bs.slot_time = p_time
      and (bs.barber_id = p_barber_id or bs.barber_id = 'all')
  ) then
    raise exception 'Este horário está bloqueado. Escolha outro horário.';
  end if;

  insert into public.appointments (
    customer_name, customer_phone, service_id, service_name,
    service_price, service_duration, barber_id, barber_name,
    appointment_date, appointment_time, notes
  ) values (
    trim(p_customer_name), trim(p_customer_phone), selected_service.id,
    selected_service.name, selected_service.price, selected_service.duration_minutes,
    selected_barber.id, selected_barber.name, p_date, p_time, coalesce(trim(p_notes), '')
  ) returning * into new_appointment;
  return to_jsonb(new_appointment);
exception when unique_violation then
  raise exception 'Este horário acabou de ser reservado. Escolha outro horário.';
end;
$$;

create or replace function public.reset_scheduling_data()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Apenas administradores podem resetar os agendamentos.';
  end if;
  delete from public.appointments;
  delete from public.blocked_slots;
end;
$$;

create or replace function public.get_customer_history(p_phone text, p_code text)
returns setof public.appointments
language plpgsql
security definer
set search_path = ''
as $$
declare
  normalized_phone text := regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g');
begin
  if length(normalized_phone) < 10 or not exists (
    select 1 from public.appointments a
    where regexp_replace(a.customer_phone, '[^0-9]', '', 'g') = normalized_phone
      and upper(a.code) = upper(trim(coalesce(p_code, '')))
  ) then
    raise exception 'Telefone ou código de confirmação inválido.';
  end if;

  return query
    select a.* from public.appointments a
    where regexp_replace(a.customer_phone, '[^0-9]', '', 'g') = normalized_phone
    order by a.appointment_date desc, a.appointment_time desc;
end;
$$;

create or replace function public.cancel_customer_appointment(
  p_appointment_id uuid,
  p_phone text,
  p_code text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  normalized_phone text := regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g');
begin
  update public.appointments
  set status = 'cancelled'
  where id = p_appointment_id
    and status = 'confirmed'
    and regexp_replace(customer_phone, '[^0-9]', '', 'g') = normalized_phone
    and upper(code) = upper(trim(coalesce(p_code, '')));

  if not found then
    raise exception 'Agendamento não encontrado ou código inválido.';
  end if;
end;
$$;

revoke all on function public.get_available_times(date, text) from public;
revoke all on function public.create_appointment(text, text, text, text, date, text, text) from public;
revoke all on function public.get_customer_history(text, text) from public;
revoke all on function public.cancel_customer_appointment(uuid, text, text) from public;
revoke all on function public.reset_scheduling_data() from public;
grant execute on function public.get_available_times(date, text) to anon, authenticated;
grant execute on function public.create_appointment(text, text, text, text, date, text, text) to anon, authenticated;
grant execute on function public.get_customer_history(text, text) to anon, authenticated;
grant execute on function public.cancel_customer_appointment(uuid, text, text) to anon, authenticated;
grant execute on function public.reset_scheduling_data() to authenticated;

insert into public.barbers (id, name, role, specialty, avatar, rating, review_count, bio, available_days)
values
  ('barber-1', 'Gabriel Silva', 'Master Barber', 'Degradê navalhado & Texturização', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80', 4.98, 312, 'Mais de 8 anos transformando estilos com precisão geométrica e técnica afiada.', array[1, 2, 3, 4, 5, 6]),
  ('barber-2', 'Marcos Vinícius', 'Barber Stylist', 'Barba terapia com toalha quente', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80', 4.95, 248, 'Especialista em visagismo facial, alinhamento de barba e rituais de relaxamento.', array[1, 2, 3, 4, 5, 6]),
  ('barber-3', 'Diego Ferreira', 'Hair Artist', 'Cortes clássicos na tesoura & Penteados', 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80', 4.92, 184, 'Referência em cortes elegantes, clássicos executivos e manutenção de textura natural.', array[2, 3, 4, 5, 6])
on conflict (id) do nothing;

insert into public.services (id, name, category, price, duration_minutes, description, popular)
values
  ('srv-combo', 'Combo BarberFlow (Cabelo + Barba)', 'combo', 95, 60, 'Corte completo personalizado + Barba terapia com toalha quente, alinhamento navalhado e massagem facial.', true),
  ('srv-corte', 'Corte Masculino Premium', 'corte', 55, 40, 'Degradê, social ou clássico com tesoura. Inclui lavagem com shampoo revigorante e finalização com pomada matte.', true),
  ('srv-barba', 'Barba Terapia Tradicional', 'barba', 45, 35, 'Ritual completo com toalha quente aromatizada, esfoliação facial, navalha afiada e balm hidratante.', false),
  ('srv-pezinho', 'Acabamento & Pezinho', 'corte', 30, 20, 'Alinhamento dos contornos com navalha, limpeza do pescoço e alinhamento sutil de sobrancelha.', false),
  ('srv-camuflagem', 'Camuflagem de Barba / Cabelo', 'tratamento', 50, 30, 'Pigmentação suave e ultra natural para cobrir fios brancos ou preencher imperfeições de forma imperceptível.', false),
  ('srv-hidratacao', 'Hidratação & Detox Capilar', 'tratamento', 45, 30, 'Limpeza profunda do couro cabeludo, hidratação de alto impacto e massagem capilar relaxante.', false)
on conflict (id) do nothing;

insert into public.company_settings (id, name, slogan, logo_url, phone, address, open_hours)
values (1, 'BarberFlow', 'Studio & Grooming', '', '5511999998888', 'Rua Oscar Freire, 1000 - Jardins, SP', '09h às 20h')
on conflict (id) do nothing;
