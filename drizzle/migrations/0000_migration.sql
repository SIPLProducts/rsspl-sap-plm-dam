create type public.app_role as enum ('admin', 'user');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.user_roles where user_id = _user_id and role = _role) $$;

create policy "Users read own roles" on public.user_roles for select to authenticated
  using (user_id = auth.uid() or public.has_role(auth.uid(), 'admin'));

-- First account becomes admin, later accounts get the user role.
create or replace function public.handle_new_user_role()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if not exists (select 1 from public.user_roles where role = 'admin') then
    insert into public.user_roles (user_id, role) values (new.id, 'admin');
  else
    insert into public.user_roles (user_id, role) values (new.id, 'user');
  end if;
  return new;
end $$;
create trigger on_auth_user_created_role after insert on auth.users
  for each row execute function public.handle_new_user_role();

-- Replace open policies on SAP configuration tables.
drop policy if exists "Public can delete sap_api_configs" on public.sap_api_configs;
drop policy if exists "Public can insert sap_api_configs" on public.sap_api_configs;
drop policy if exists "Public can read sap_api_configs" on public.sap_api_configs;
drop policy if exists "Public can update sap_api_configs" on public.sap_api_configs;
drop policy if exists "Public can delete sap_systems" on public.sap_systems;
drop policy if exists "Public can insert sap_systems" on public.sap_systems;
drop policy if exists "Public can read sap_systems" on public.sap_systems;
drop policy if exists "Public can update sap_systems" on public.sap_systems;
drop policy if exists "Public can delete sap_middleware_settings" on public.sap_middleware_settings;
drop policy if exists "Public can insert sap_middleware_settings" on public.sap_middleware_settings;
drop policy if exists "Public can read sap_middleware_settings" on public.sap_middleware_settings;
drop policy if exists "Public can update sap_middleware_settings" on public.sap_middleware_settings;

revoke all on public.sap_api_configs, public.sap_systems, public.sap_middleware_settings from anon;
grant select, insert, update, delete on public.sap_api_configs, public.sap_systems, public.sap_middleware_settings to authenticated;
grant all on public.sap_api_configs, public.sap_systems, public.sap_middleware_settings to service_role;

create policy "Staff read sap_api_configs" on public.sap_api_configs for select to authenticated
  using (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'user'));
create policy "Admins insert sap_api_configs" on public.sap_api_configs for insert to authenticated with check (public.has_role(auth.uid(), 'admin'));
create policy "Admins update sap_api_configs" on public.sap_api_configs for update to authenticated using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));
create policy "Admins delete sap_api_configs" on public.sap_api_configs for delete to authenticated using (public.has_role(auth.uid(), 'admin'));

create policy "Staff read sap_systems" on public.sap_systems for select to authenticated
  using (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'user'));
create policy "Admins insert sap_systems" on public.sap_systems for insert to authenticated with check (public.has_role(auth.uid(), 'admin'));
create policy "Admins update sap_systems" on public.sap_systems for update to authenticated using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));
create policy "Admins delete sap_systems" on public.sap_systems for delete to authenticated using (public.has_role(auth.uid(), 'admin'));

create policy "Staff read sap_middleware_settings" on public.sap_middleware_settings for select to authenticated
  using (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'user'));
create policy "Admins insert sap_middleware_settings" on public.sap_middleware_settings for insert to authenticated with check (public.has_role(auth.uid(), 'admin'));
create policy "Admins update sap_middleware_settings" on public.sap_middleware_settings for update to authenticated using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));
create policy "Admins delete sap_middleware_settings" on public.sap_middleware_settings for delete to authenticated using (public.has_role(auth.uid(), 'admin'));