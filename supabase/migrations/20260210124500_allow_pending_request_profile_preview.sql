-- Allow request targets to view requester profile for incoming pending requests.
-- Needed to show requester name/avatar before acceptance.

create policy "Request targets can view requester profile for pending requests"
  on public.profiles for select to authenticated
  using (
    exists (
      select 1
      from public.partner_connections pc
      where pc.status = 'pending'
        and pc.requester_id = profiles.id
        and (
          pc.target_id = (select auth.uid())
          or lower(pc.target_email) = lower(coalesce((select auth.jwt() ->> 'email'), ''))
        )
    )
  );
