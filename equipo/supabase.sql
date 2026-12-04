-- La Santa Siesta: base de datos del equipo en Supabase
-- Pegar todo esto en Supabase > SQL Editor > New query > Run (una sola vez).

-- 1. Quiénes son del equipo. Solo estos mails pueden entrar a la app.
create table if not exists public.miembros (
  email text primary key,
  integrante text not null check (integrante in ('elias','flor','tiago','mel','cande','anto','rebe'))
);

-- 2. Todos los datos de la app (eventos, tareas, guiones, pizarrones, ajustes).
--    col = la sección (por ejemplo 'eventos' o 'pizarras/abc/notas'), id = el elemento, data = su contenido.
create table if not exists public.docs (
  col text not null,
  id text not null,
  data jsonb not null default '{}'::jsonb,
  por uuid default auth.uid(),
  updated_at timestamptz not null default now(),
  primary key (col, id),
  constraint docs_tamano check (pg_column_size(data) < 262144)
);

create or replace function public.tocar_docs() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := now(); new.por := auth.uid(); return new; end $$;
drop trigger if exists docs_tocar on public.docs;
create trigger docs_tocar before insert or update on public.docs for each row execute function public.tocar_docs();

-- 3. ¿La persona que entró está en la lista del equipo?
create or replace function public.es_miembro() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.miembros where lower(email) = lower(auth.jwt() ->> 'email'));
$$;
revoke execute on function public.es_miembro() from public, anon;
grant execute on function public.es_miembro() to authenticated;

-- 4. Seguridad: sin estar en la lista no se ve ni se cambia nada.
alter table public.miembros enable row level security;
alter table public.docs enable row level security;

drop policy if exists miembros_leer on public.miembros;
create policy miembros_leer on public.miembros for select to authenticated using (public.es_miembro());

drop policy if exists docs_leer on public.docs;
drop policy if exists docs_crear on public.docs;
drop policy if exists docs_cambiar on public.docs;
drop policy if exists docs_borrar on public.docs;
create policy docs_leer on public.docs for select to authenticated using (public.es_miembro());
create policy docs_crear on public.docs for insert to authenticated with check (public.es_miembro());
create policy docs_cambiar on public.docs for update to authenticated using (public.es_miembro()) with check (public.es_miembro());
create policy docs_borrar on public.docs for delete to authenticated using (public.es_miembro());

-- 4b. Permisos de la API: solo quien inició sesión puede usar estas tablas (las reglas de arriba deciden qué ve).
grant usage on schema public to authenticated;
grant select on public.miembros to authenticated;
grant select, insert, update, delete on public.docs to authenticated;
revoke all on public.miembros, public.docs from anon;

-- 5. Cambios en vivo (que todos vean lo que escribe el resto al instante).
alter table public.docs replica identity full;
do $$ begin
  alter publication supabase_realtime add table public.docs;
exception when duplicate_object then null; end $$;

-- 6. Cargar los mails del equipo (cambiá los mails por los reales y corré esta parte).
-- insert into public.miembros (email, integrante) values
--   ('elias@ejemplo.com','elias'),
--   ('flor@ejemplo.com','flor'),
--   ('tiago@ejemplo.com','tiago'),
--   ('mel@ejemplo.com','mel'),
--   ('cande@ejemplo.com','cande'),
--   ('anto@ejemplo.com','anto'),
--   ('rebe@ejemplo.com','rebe')
-- on conflict (email) do update set integrante = excluded.integrante;
