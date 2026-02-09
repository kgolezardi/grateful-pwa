-- ============================================
-- CREATE TYPES
-- ============================================
create type connection_status as enum ('pending', 'accepted', 'declined');
create type visibility_preference as enum ('all', 'since_connection');

-- ============================================
-- CREATE TABLES
-- ============================================

-- PROFILES
create table public.profiles (
  id uuid references auth.users(id) on delete cascade primary key,
  display_name text,
  avatar_url text,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

-- JOURNAL ENTRIES
create table public.journal_entries (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  entry_date date not null default current_date,
  items jsonb not null default '[]'::jsonb,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null,
  unique(user_id, entry_date)
);

-- PARTNER CONNECTIONS
create table public.partner_connections (
  id uuid default gen_random_uuid() primary key,
  requester_id uuid references auth.users(id) on delete cascade not null,
  target_email text not null,
  target_id uuid references auth.users(id) on delete cascade,
  status connection_status default 'pending' not null,
  requester_visibility visibility_preference default 'all' not null,
  target_visibility visibility_preference default 'all' not null,
  connected_at timestamptz,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null,
  check (requester_id != target_id)
);

-- ============================================
-- CREATE INDEXES
-- ============================================
create index idx_journal_entries_user_date on public.journal_entries(user_id, entry_date desc);
create index idx_partner_connections_requester on public.partner_connections(requester_id);
create index idx_partner_connections_target_id on public.partner_connections(target_id);
create index idx_partner_connections_target_email on public.partner_connections(target_email);

-- ============================================
-- ENABLE ROW LEVEL SECURITY
-- ============================================
alter table public.profiles enable row level security;
alter table public.journal_entries enable row level security;
alter table public.partner_connections enable row level security;

-- ============================================
-- RLS POLICIES - PROFILES
-- ============================================

-- Users can view their own profile
create policy "Users can view their own profile"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id);

-- Users can insert their own profile
create policy "Users can insert their own profile"
  on public.profiles for insert to authenticated
  with check ((select auth.uid()) = id);

-- Users can update their own profile
create policy "Users can update their own profile"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Connected partners can view profiles
create policy "Connected partners can view profiles"
  on public.profiles for select to authenticated
  using (
    id in (
      select case
        when requester_id = (select auth.uid()) then target_id
        when target_id = (select auth.uid()) then requester_id
      end
      from public.partner_connections
      where status = 'accepted'
        and (requester_id = (select auth.uid()) or target_id = (select auth.uid()))
    )
  );

-- ============================================
-- RLS POLICIES - JOURNAL ENTRIES
-- ============================================

-- Users can view their own entries
create policy "Users can view their own entries"
  on public.journal_entries for select to authenticated
  using ((select auth.uid()) = user_id);

-- Users can insert their own entries
create policy "Users can insert their own entries"
  on public.journal_entries for insert to authenticated
  with check ((select auth.uid()) = user_id);

-- Users can update their own entries
create policy "Users can update their own entries"
  on public.journal_entries for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Users can delete their own entries
create policy "Users can delete their own entries"
  on public.journal_entries for delete to authenticated
  using ((select auth.uid()) = user_id);

-- Connected partners can view entries with 'all' visibility
create policy "Connected partners can view entries with 'all' visibility"
  on public.journal_entries for select to authenticated
  using (
    exists (
      select 1
      from public.partner_connections pc
      where pc.status = 'accepted'
        and (
          -- Current user is requester, viewing target's entries
          (pc.requester_id = (select auth.uid())
           and pc.target_id = journal_entries.user_id
           and pc.target_visibility = 'all')
          or
          -- Current user is target, viewing requester's entries
          (pc.target_id = (select auth.uid())
           and pc.requester_id = journal_entries.user_id
           and pc.requester_visibility = 'all')
        )
    )
  );

-- Connected partners can view entries since connection
create policy "Connected partners can view entries since connection"
  on public.journal_entries for select to authenticated
  using (
    exists (
      select 1
      from public.partner_connections pc
      where pc.status = 'accepted'
        and pc.connected_at is not null
        and (
          -- Current user is requester, viewing target's entries since connection
          (pc.requester_id = (select auth.uid())
           and pc.target_id = journal_entries.user_id
           and pc.target_visibility = 'since_connection'
           and journal_entries.entry_date >= pc.connected_at::date)
          or
          -- Current user is target, viewing requester's entries since connection
          (pc.target_id = (select auth.uid())
           and pc.requester_id = journal_entries.user_id
           and pc.requester_visibility = 'since_connection'
           and journal_entries.entry_date >= pc.connected_at::date)
        )
    )
  );

-- ============================================
-- RLS POLICIES - PARTNER CONNECTIONS
-- ============================================

-- Users can view their own connections (as requester or target)
create policy "Users can view their own connections"
  on public.partner_connections for select to authenticated
  using (
    (select auth.uid()) = requester_id
    or (select auth.uid()) = target_id
    or target_email in (
      select email from auth.users where id = (select auth.uid())
    )
  );

-- Users can create connection requests
create policy "Users can create connection requests"
  on public.partner_connections for insert to authenticated
  with check ((select auth.uid()) = requester_id);

-- Users can update their own connections
create policy "Users can update their own connections"
  on public.partner_connections for update to authenticated
  using (
    (select auth.uid()) = requester_id
    or (select auth.uid()) = target_id
  )
  with check (
    (select auth.uid()) = requester_id
    or (select auth.uid()) = target_id
  );

-- Users can delete their own connections
create policy "Users can delete their own connections"
  on public.partner_connections for delete to authenticated
  using (
    (select auth.uid()) = requester_id
    or (select auth.uid()) = target_id
  );

-- ============================================
-- FUNCTIONS & TRIGGERS
-- ============================================

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'display_name', ''),
    coalesce(new.raw_user_meta_data ->> 'avatar_url', '')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Auto-update updated_at
create or replace function public.update_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_updated_at before update on public.profiles
  for each row execute procedure public.update_updated_at();

create trigger journal_entries_updated_at before update on public.journal_entries
  for each row execute procedure public.update_updated_at();

create trigger partner_connections_updated_at before update on public.partner_connections
  for each row execute procedure public.update_updated_at();

-- ============================================
-- STORAGE
-- ============================================

-- Create avatars bucket
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

-- Storage RLS Policies for avatars bucket

-- Upload: user can only upload to their own folder
create policy "Users can upload their own avatar"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- Update: user can overwrite their own avatar
create policy "Users can update their own avatar"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- Delete: user can delete their own avatar
create policy "Users can delete their own avatar"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- Read: anyone can view avatars (public bucket)
create policy "Anyone can view avatars"
  on storage.objects for select to public
  using (bucket_id = 'avatars');
