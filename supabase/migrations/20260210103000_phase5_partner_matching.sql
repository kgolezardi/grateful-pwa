-- Phase 5: Partner matching lifecycle hardening

-- 1) Status expansion
alter type connection_status add value if not exists 'withdrawn';

-- 2) Additional lifecycle columns
alter table public.partner_connections
  add column if not exists requester_email text,
  add column if not exists declined_at timestamptz,
  add column if not exists withdrawn_at timestamptz;

-- Backfill requester_email for existing rows
update public.partner_connections pc
set requester_email = lower(au.email)
from auth.users au
where au.id = pc.requester_id
  and (pc.requester_email is null or pc.requester_email = '');

alter table public.partner_connections
  alter column requester_email set not null;

-- Ensure normalized emails
update public.partner_connections
set target_email = lower(trim(target_email)),
    requester_email = lower(trim(requester_email));

-- 3) Replace broad indexes with status-aware indexes
create index if not exists idx_partner_connections_target_email_pending
  on public.partner_connections (lower(target_email), status)
  where status = 'pending';

create index if not exists idx_partner_connections_requester_status
  on public.partner_connections (requester_id, status);

create index if not exists idx_partner_connections_target_status
  on public.partner_connections (target_id, status);

-- A requester can only keep one open outgoing request at a time.
-- We intentionally include declined so requester remains in waiting mode until they withdraw.
create unique index if not exists idx_partner_connections_one_open_outgoing
  on public.partner_connections (requester_id)
  where status in ('pending', 'declined');

-- 4) Trigger invariants
create or replace function public.enforce_partner_connection_invariants()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  requester_email_value text;
  target_user_id uuid;
  requester_has_accepted boolean;
  target_has_accepted boolean;
  target_has_open_outgoing boolean;
begin
  if new.requester_id is null then
    raise exception 'requester_id is required';
  end if;

  new.target_email := lower(trim(coalesce(new.target_email, '')));
  if new.target_email = '' then
    raise exception 'target_email is required';
  end if;

  select lower(email)
    into requester_email_value
  from auth.users
  where id = new.requester_id;

  if requester_email_value is null then
    raise exception 'requester account is invalid';
  end if;

  new.requester_email := requester_email_value;

  if new.target_email = requester_email_value then
    raise exception 'you cannot connect with yourself';
  end if;

  select id
    into target_user_id
  from auth.users
  where lower(email) = new.target_email
  limit 1;

  new.target_id := target_user_id;

  if new.status = 'pending' then
    if target_user_id is not null then
      select exists (
        select 1
        from public.partner_connections pc
        where pc.status = 'accepted'
          and (
            pc.requester_id = target_user_id
            or pc.target_id = target_user_id
          )
      ) into target_has_accepted;

      select exists (
        select 1
        from public.partner_connections pc
        where pc.requester_id = target_user_id
          and pc.status in ('pending', 'declined')
      ) into target_has_open_outgoing;

      if target_has_accepted or target_has_open_outgoing then
        new.status := 'declined';
      end if;
    end if;

    new.connected_at := null;
    new.withdrawn_at := null;
  end if;

  if new.status = 'declined' and (tg_op = 'INSERT' or old.status is distinct from 'declined') then
    new.declined_at := now();
    new.connected_at := null;
    new.withdrawn_at := null;
  end if;

  if new.status = 'withdrawn' then
    new.withdrawn_at := coalesce(new.withdrawn_at, now());
    new.connected_at := null;
  end if;

  if new.status = 'accepted' then
    if new.target_id is null then
      raise exception 'accepted connection requires a registered target';
    end if;

    select exists (
      select 1
      from public.partner_connections pc
      where pc.status = 'accepted'
        and pc.id <> coalesce(new.id, gen_random_uuid())
        and (
          pc.requester_id = new.requester_id
          or pc.target_id = new.requester_id
        )
    ) into requester_has_accepted;

    select exists (
      select 1
      from public.partner_connections pc
      where pc.status = 'accepted'
        and pc.id <> coalesce(new.id, gen_random_uuid())
        and (
          pc.requester_id = new.target_id
          or pc.target_id = new.target_id
        )
    ) into target_has_accepted;

    if requester_has_accepted or target_has_accepted then
      raise exception 'one of these users already has an active partner connection';
    end if;

    new.connected_at := coalesce(new.connected_at, now());
    new.withdrawn_at := null;
  end if;

  -- Any user who has an outgoing request or active connection should not receive actionable incoming.
  -- Convert existing incoming pending requests to declined for requester.
  if new.status in ('pending', 'declined', 'accepted') then
    update public.partner_connections pc
    set status = 'declined',
        declined_at = coalesce(pc.declined_at, now()),
        target_id = coalesce(pc.target_id, au.id)
    from auth.users au
    where pc.status = 'pending'
      and lower(pc.target_email) = requester_email_value
      and lower(au.email) = lower(pc.target_email)
      and pc.id <> new.id;

    if new.status = 'accepted' then
      -- Also decline other pending incoming addressed to target partner
      update public.partner_connections pc
      set status = 'declined',
          declined_at = coalesce(pc.declined_at, now()),
          target_id = coalesce(pc.target_id, au.id)
      from auth.users au
      where pc.status = 'pending'
        and lower(pc.target_email) = lower(new.target_email)
        and lower(au.email) = lower(pc.target_email)
        and pc.id <> new.id;
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists partner_connections_invariants on public.partner_connections;
create trigger partner_connections_invariants
  before insert or update on public.partner_connections
  for each row
  execute function public.enforce_partner_connection_invariants();

-- 5) Policy hardening (avoid auth.users reads in RLS)
drop policy if exists "Users can view their own connections" on public.partner_connections;
drop policy if exists "Users can create connection requests" on public.partner_connections;
drop policy if exists "Users can update their own connections" on public.partner_connections;
drop policy if exists "Users can delete their own connections" on public.partner_connections;

create policy "Users can view partner connections"
  on public.partner_connections for select to authenticated
  using (
    (select auth.uid()) = requester_id
    or (select auth.uid()) = target_id
    or lower(target_email) = lower(coalesce((select auth.jwt() ->> 'email'), ''))
  );

create policy "Users can create partner requests"
  on public.partner_connections for insert to authenticated
  with check (
    (select auth.uid()) = requester_id
  );

create policy "Users can update partner connections"
  on public.partner_connections for update to authenticated
  using (
    (select auth.uid()) = requester_id
    or (select auth.uid()) = target_id
    or lower(target_email) = lower(coalesce((select auth.jwt() ->> 'email'), ''))
  )
  with check (
    (select auth.uid()) = requester_id
    or (select auth.uid()) = target_id
    or lower(target_email) = lower(coalesce((select auth.jwt() ->> 'email'), ''))
  );

create policy "Users can delete partner connections"
  on public.partner_connections for delete to authenticated
  using (
    (select auth.uid()) = requester_id
    or (select auth.uid()) = target_id
  );
