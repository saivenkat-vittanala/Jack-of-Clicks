create type public.app_role as enum ('admin', 'moderator', 'user');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "Users can read their own roles" on public.user_roles
  for select to authenticated using (user_id = auth.uid());

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_roles where user_id = _user_id and role = _role
  )
$$;

create table public.owner_emails (
  email text primary key check (email = lower(email))
);
grant all on public.owner_emails to service_role;
alter table public.owner_emails enable row level security;
insert into public.owner_emails (email) values
  ('vnarsimhan@gmail.com'),
  ('jackofclicks@gmail.com');

-- Gives the signed-in caller the admin role when their verified email is an owner email,
-- and removes it when it no longer is. Returns whether the caller is an admin.
create or replace function public.claim_owner_role()
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  eligible boolean;
begin
  if auth.uid() is null then
    return false;
  end if;
  select exists (
    select 1
    from auth.users u
    join public.owner_emails o on o.email = lower(u.email)
    where u.id = auth.uid() and u.email_confirmed_at is not null
  ) into eligible;
  if eligible then
    insert into public.user_roles (user_id, role)
    values (auth.uid(), 'admin')
    on conflict (user_id, role) do nothing;
  else
    delete from public.user_roles where user_id = auth.uid() and role = 'admin';
  end if;
  return eligible;
end;
$$;
revoke execute on function public.claim_owner_role() from public, anon;
grant execute on function public.claim_owner_role() to authenticated, service_role;

create table public.seo_reports (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null,
  created_at timestamptz not null default now(),
  period_label text not null default '',
  summary text not null,
  recommendations jsonb not null,
  query_count integer not null default 0,
  page_count integer not null default 0
);
create index seo_reports_created_at_idx on public.seo_reports (created_at desc);
grant select, insert, delete on public.seo_reports to authenticated;
grant all on public.seo_reports to service_role;
alter table public.seo_reports enable row level security;
create policy "Admins can read reports" on public.seo_reports
  for select to authenticated using (public.has_role(auth.uid(), 'admin'));
create policy "Admins can save reports" on public.seo_reports
  for insert to authenticated with check (created_by = auth.uid() and public.has_role(auth.uid(), 'admin'));
create policy "Admins can delete reports" on public.seo_reports
  for delete to authenticated using (public.has_role(auth.uid(), 'admin'));

do $$
begin
  if exists (select 1 from pg_policies where roles && array['public', 'anon']::name[] and concat(qual, ' ', with_check) ~ '(^|[^A-Za-z0-9_.]|public\.)has_role\(') then
    raise exception 'a policy that calls has_role still applies to anon: add to authenticated before this revoke';
  end if;
end $$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;