create table if not exists public.admin_invites (
  email text primary key check (email = lower(email)),
  created_at timestamptz not null default now()
);

alter table public.admin_invites enable row level security;
revoke all on table public.admin_invites from public, anon, authenticated;

insert into public.admin_invites (email)
values ('dionisiosamuel61@gmail.com')
on conflict (email) do nothing;

create or replace function public.handle_invited_admin_signup()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.email is not null
    and new.email_confirmed_at is not null
    and exists (
    select 1
    from public.admin_invites
    where email = lower(new.email)
  ) then
    insert into public.admin_users (user_id)
    values (new.id)
    on conflict (user_id) do nothing;

    delete from public.admin_invites
    where email = lower(new.email);
  end if;

  return new;
end;
$$;

revoke all on function public.handle_invited_admin_signup() from public, anon, authenticated;

drop trigger if exists on_auth_user_created_assign_admin on auth.users;
create trigger on_auth_user_created_assign_admin
  after insert on auth.users
  for each row execute function public.handle_invited_admin_signup();

drop trigger if exists on_auth_user_confirmed_assign_admin on auth.users;
create trigger on_auth_user_confirmed_assign_admin
  after update of email_confirmed_at on auth.users
  for each row execute function public.handle_invited_admin_signup();

insert into public.admin_users (user_id)
select users.id
from auth.users as users
join public.admin_invites as invites
  on invites.email = lower(users.email)
where users.email_confirmed_at is not null
on conflict (user_id) do nothing;

delete from public.admin_invites as invites
using auth.users as users
where invites.email = lower(users.email)
  and users.email_confirmed_at is not null;
