-- Empire Exchange: secure admin dashboard database
-- Run this in Supabase SQL Editor after creating the first Auth user.
-- Replace the UUID below with the Auth user's ID from Authentication > Users.

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.exchange_requests (
  id uuid primary key default gen_random_uuid(),
  request_type text not null check (request_type in ('خرید','فروش','تبدیل ارز به ارز')),
  asset text not null,
  amount numeric not null check (amount > 0),
  unit text not null,
  customer_name text not null,
  contact text not null,
  notes text,
  status text not null default 'جدید'
    check (status in ('جدید','در حال بررسی','پاسخ داده شد')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;
alter table public.exchange_requests enable row level security;

drop policy if exists "Admins can view own admin record" on public.admin_users;
create policy "Admins can view own admin record"
on public.admin_users for select
to authenticated
using (user_id = auth.uid());

drop policy if exists "Admins can read requests" on public.exchange_requests;
create policy "Admins can read requests"
on public.exchange_requests for select
to authenticated
using (exists (
  select 1 from public.admin_users a where a.user_id = auth.uid()
));

drop policy if exists "Admins can update requests" on public.exchange_requests;
create policy "Admins can update requests"
on public.exchange_requests for update
to authenticated
using (exists (
  select 1 from public.admin_users a where a.user_id = auth.uid()
))
with check (exists (
  select 1 from public.admin_users a where a.user_id = auth.uid()
));

-- Do not create public INSERT policies. The public website currently sends
-- requests to Formspree; a trusted server-side integration is required before
-- syncing submissions into this table.
