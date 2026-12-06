-- DREAM STAY HOTEL: Customer portal access update
-- Run this AFTER the original schema and after confirming the existing employee dashboard works.
-- This is for the school/demo project. Test with sample accounts and sample data only.

-- Link a customer row to the signed-in Supabase Auth user.
alter table public.customers
  add column if not exists user_id uuid references auth.users(id) on delete set null;
create unique index if not exists customers_user_id_unique
  on public.customers(user_id) where user_id is not null;

-- Make sure the profile role constraint supports the project roles.
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles
  add constraint profiles_role_check
  check (role in ('admin','manager','receptionist','accountant','customer','staff'));

-- New self-registered accounts are customers by default.
-- Employee accounts should be created/approved by the administrator and assigned an employee role.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    'customer'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- A helper for policies. SECURITY DEFINER allows the role check to read profiles safely.
create or replace function public.is_hotel_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid()
      and p.role in ('admin','manager','receptionist','accountant','staff')
  );
$$;
revoke all on function public.is_hotel_staff() from public;
grant execute on function public.is_hotel_staff() to authenticated;

-- Remove the old broad policies on the hotel tables before adding narrower policies.
do $$
declare pol record;
begin
  for pol in
    select schemaname, tablename, policyname
    from pg_policies
    where schemaname = 'public'
      and tablename in ('rooms','customers','bookings','payments')
  loop
    execute format('drop policy if exists %I on %I.%I', pol.policyname, pol.schemaname, pol.tablename);
  end loop;
end $$;

-- Room details are public so visitors can browse room types, rates and availability.
grant select on public.rooms to anon, authenticated;
grant select, insert, update, delete on public.rooms, public.customers, public.bookings, public.payments to authenticated;

create policy "Anyone can browse rooms"
on public.rooms for select to anon, authenticated
using (true);
create policy "Hotel staff manage rooms"
on public.rooms for all to authenticated
using (public.is_hotel_staff())
with check (public.is_hotel_staff());

-- Customers can see and maintain only their own customer profile.
create policy "Hotel staff read customers"
on public.customers for select to authenticated
using (public.is_hotel_staff());
create policy "Customers read own profile"
on public.customers for select to authenticated
using (user_id = auth.uid());
create policy "Hotel staff insert customers"
on public.customers for insert to authenticated
with check (public.is_hotel_staff());
create policy "Customers create own profile"
on public.customers for insert to authenticated
with check (user_id = auth.uid());
create policy "Hotel staff update customers"
on public.customers for update to authenticated
using (public.is_hotel_staff()) with check (public.is_hotel_staff());
create policy "Customers update own profile"
on public.customers for update to authenticated
using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "Hotel staff delete customers"
on public.customers for delete to authenticated
using (public.is_hotel_staff());

-- Customers can create bookings only for their own customer record and see only their own bookings.
create policy "Hotel staff manage bookings"
on public.bookings for all to authenticated
using (public.is_hotel_staff())
with check (public.is_hotel_staff());
create policy "Customers read own bookings"
on public.bookings for select to authenticated
using (exists (
  select 1 from public.customers c
  where c.id = bookings.customer_id and c.user_id = auth.uid()
));
create policy "Customers create own bookings"
on public.bookings for insert to authenticated
with check (exists (
  select 1 from public.customers c
  where c.id = bookings.customer_id and c.user_id = auth.uid()
));

-- Customers can view payment records for their own bookings; only staff can create/change payments.
create policy "Hotel staff manage payments"
on public.payments for all to authenticated
using (public.is_hotel_staff())
with check (public.is_hotel_staff());
create policy "Customers read own payments"
on public.payments for select to authenticated
using (exists (
  select 1
  from public.bookings b
  join public.customers c on c.id = b.customer_id
  where b.id = payments.booking_id and c.user_id = auth.uid()
));

-- IMPORTANT:
-- The app uses demo booking requests only. It does not charge cards or process QR payments.
-- Never store card numbers, expiry dates or CVV in this database.
