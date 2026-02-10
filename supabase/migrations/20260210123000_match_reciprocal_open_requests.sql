-- If user A sends a request to user B, and B already has an open outgoing request
-- (pending or declined-but-not-withdrawn) to A, create an immediate accepted match.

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
  reciprocal_open_request_id uuid;
  reciprocal_requester_visibility visibility_preference;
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
      select pc.id, pc.requester_visibility
        into reciprocal_open_request_id, reciprocal_requester_visibility
      from public.partner_connections pc
      where pc.requester_id = target_user_id
        and lower(pc.target_email) = requester_email_value
        and pc.status in ('pending', 'declined')
      order by pc.created_at desc
      limit 1;

      -- Reciprocal open request exists -> match immediately.
      if reciprocal_open_request_id is not null then
        new.status := 'accepted';
        new.target_visibility := reciprocal_requester_visibility;
        new.connected_at := coalesce(new.connected_at, now());
        new.withdrawn_at := null;

        -- Close the reciprocal open request so it cannot keep waiting indicators alive.
        update public.partner_connections pc
        set status = 'withdrawn',
            withdrawn_at = coalesce(pc.withdrawn_at, now())
        where pc.id = reciprocal_open_request_id;
      else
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

        new.connected_at := null;
        new.withdrawn_at := null;
      end if;
    end if;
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
