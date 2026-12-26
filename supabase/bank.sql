-- Livre: Bankverbindung über Enable Banking.
-- Einmal im SQL Editor ausführen, darf wiederholt werden. Ändert nichts an den anderen Tabellen.
-- Nur die Server-Funktion "bank" kommt an diese Tabelle, die App selbst nicht.
create table if not exists public.fixum_bank (
  user_id uuid primary key
    references auth.users(id) on delete cascade,
  app text,
  key_enc text,
  state text unique,
  state_at timestamptz,
  bank text,
  sess text,
  sid text,
  accounts jsonb not null default '[]',
  valid_until timestamptz,
  updated_at timestamptz not null default now()
);

alter table public.fixum_bank
  enable row level security;

revoke all on public.fixum_bank
  from anon, authenticated, public;
grant select, insert, update, delete
  on public.fixum_bank to service_role;
