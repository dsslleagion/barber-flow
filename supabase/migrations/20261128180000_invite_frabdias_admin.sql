insert into public.admin_invites (email)
values ('frabdias.querino@gmail.com')
on conflict (email) do nothing;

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
