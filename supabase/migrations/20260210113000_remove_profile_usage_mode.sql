-- Remove deprecated usage mode from profiles.
-- User mode is now derived from active partner connection state.

alter table public.profiles
  drop column if exists usage_mode;

do $$
begin
  if exists (select 1 from pg_type where typname = 'profile_usage_mode') then
    drop type public.profile_usage_mode;
  end if;
end $$;
