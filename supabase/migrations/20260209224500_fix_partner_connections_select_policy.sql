-- Fix RLS policy to avoid querying auth.users directly (causes 42501 for authenticated role)

drop policy if exists "Users can view their own connections" on public.partner_connections;

create policy "Users can view their own connections"
  on public.partner_connections for select to authenticated
  using (
    (select auth.uid()) = requester_id
    or (select auth.uid()) = target_id
    or lower(target_email) = lower(coalesce((select auth.jwt() ->> 'email'), ''))
  );
