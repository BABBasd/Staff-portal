create table if not exists public.staff_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  display_name text not null,
  rank text not null check (rank in (
    'Owner',
    'Server Operations',
    'Head Admin',
    'Senior Admin',
    'Admin',
    'New Admin',
    'Senior Mod',
    'Mod',
    'New Mod',
    'Member'
  )),
  quota jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.punishments (
  id uuid primary key default gen_random_uuid(),
  staff_id uuid not null references public.staff_profiles(id),
  punishment_type text not null,
  reason text not null,
  issued_by uuid not null references public.staff_profiles(id),
  issued_at timestamptz not null default now(),
  expires_at timestamptz,
  lifted_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.staff_profiles enable row level security;
alter table public.punishments enable row level security;

create policy "Authenticated users can read staff roster"
on public.staff_profiles for select
to authenticated using (true);

create policy "Authenticated users can read current punishments"
on public.punishments for select
to authenticated
using (
  lifted_at is null
  and (expires_at is null or expires_at > now())
);
