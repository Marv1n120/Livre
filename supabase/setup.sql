-- Livre: Tabelle für den Abgleich zwischen Geräten.
-- Läuft im selben Supabase-Projekt wie armoire und Lumi (ein Konto für alle drei Apps).
-- Alles heißt fixum_…, an armoire und Lumi ändert sich nichts. Darf mehrfach ausgeführt werden.

create table if not exists public.fixum_records (
  user_id    uuid not null references auth.users(id) on delete cascade default auth.uid(),
  k          text not null,
  data       jsonb,
  deleted    boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, k),
  constraint fixum_k_len check (char_length(k) between 1 and 100)
);
create index if not exists fixum_user_updated on public.fixum_records (user_id, updated_at);

-- Zeitstempel und Besitzer setzt immer der Server.
create or replace function public.fixum_touch() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  new.user_id := auth.uid();
  return new;
end $$;
drop trigger if exists fixum_touch on public.fixum_records;
create trigger fixum_touch before insert or update on public.fixum_records
for each row execute function public.fixum_touch();

-- Jede Person sieht und ändert nur ihre eigenen Einträge.
alter table public.fixum_records enable row level security;
drop policy if exists fixum_select on public.fixum_records;
drop policy if exists fixum_insert on public.fixum_records;
drop policy if exists fixum_update on public.fixum_records;
drop policy if exists fixum_delete on public.fixum_records;
create policy fixum_select on public.fixum_records for select to authenticated using (user_id = auth.uid());
create policy fixum_insert on public.fixum_records for insert to authenticated with check (user_id = auth.uid());
create policy fixum_update on public.fixum_records for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy fixum_delete on public.fixum_records for delete to authenticated using (user_id = auth.uid());

revoke all on public.fixum_records from anon, public;
grant select, insert, update, delete on public.fixum_records to authenticated;
