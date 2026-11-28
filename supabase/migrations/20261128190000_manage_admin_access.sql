create or replace function public.require_admin_invite_for_signup()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.email is null or not exists (
    select 1
    from public.admin_invites as invite
    where invite.email = lower(new.email)
  ) then
    raise exception 'Este e-mail não possui convite de administrador.';
  end if;

  return new;
end;
$$;

revoke all on function public.require_admin_invite_for_signup() from public, anon, authenticated;

drop trigger if exists require_admin_invite_before_signup on auth.users;
create trigger require_admin_invite_before_signup
  before insert on auth.users
  for each row execute function public.require_admin_invite_for_signup();

create or replace function public.list_admin_access()
returns table (
  email text,
  status text,
  is_current_user boolean
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Apenas administradores podem consultar os acessos.';
  end if;

  return query
    select
      lower(account.email)::text,
      'active'::text,
      admin_record.user_id = (select auth.uid())
    from public.admin_users as admin_record
    join auth.users as account on account.id = admin_record.user_id
    where account.email is not null

    union all

    select invite.email, 'pending'::text, false
    from public.admin_invites as invite
    where not exists (
      select 1
      from public.admin_users as active_admin
      join auth.users as active_account on active_account.id = active_admin.user_id
      where lower(active_account.email) = invite.email
    )
    order by 1;
end;
$$;

create or replace function public.grant_admin_access(p_email text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  normalized_email text := lower(btrim(coalesce(p_email, '')));
begin
  if not public.is_admin() then
    raise exception 'Apenas administradores podem autorizar acessos.';
  end if;

  if normalized_email !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$' then
    raise exception 'Informe um e-mail válido.';
  end if;

  if exists (
    select 1
    from auth.users as account
    where lower(account.email) = normalized_email
      and account.email_confirmed_at is not null
  ) then
    insert into public.admin_users (user_id)
    select account.id
    from auth.users as account
    where lower(account.email) = normalized_email
      and account.email_confirmed_at is not null
    on conflict (user_id) do nothing;

    delete from public.admin_invites
    where email = normalized_email;

    return 'active';
  end if;

  insert into public.admin_invites (email)
  values (normalized_email)
  on conflict (email) do nothing;

  return 'pending';
end;
$$;

create or replace function public.revoke_admin_access(p_email text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  normalized_email text := lower(btrim(coalesce(p_email, '')));
  target_user_id uuid;
begin
  if not public.is_admin() then
    raise exception 'Apenas administradores podem revogar acessos.';
  end if;

  if normalized_email !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$' then
    raise exception 'Informe um e-mail válido.';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(731904, 1);

  select admin_record.user_id
  into target_user_id
  from public.admin_users as admin_record
  join auth.users as account on account.id = admin_record.user_id
  where lower(account.email) = normalized_email;

  if target_user_id is not null then
    if target_user_id = (select auth.uid()) then
      raise exception 'Você não pode revogar seu próprio acesso.';
    end if;

    if (select count(*) from public.admin_users) <= 1 then
      raise exception 'O último administrador não pode ser removido.';
    end if;

    delete from public.admin_users
    where user_id = target_user_id;

    delete from public.admin_invites
    where email = normalized_email;

    return;
  end if;

  delete from public.admin_invites
  where email = normalized_email;

  if not found then
    raise exception 'Não há convite ou acesso para esse e-mail.';
  end if;
end;
$$;

revoke all on function public.list_admin_access() from public, anon, authenticated;
revoke all on function public.grant_admin_access(text) from public, anon, authenticated;
revoke all on function public.revoke_admin_access(text) from public, anon, authenticated;

grant execute on function public.list_admin_access() to authenticated;
grant execute on function public.grant_admin_access(text) to authenticated;
grant execute on function public.revoke_admin_access(text) to authenticated;
