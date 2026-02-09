create type profile_usage_mode as enum ('individual', 'add_partner');

alter table public.profiles
  add column onboarding_completed boolean not null default false,
  add column usage_mode profile_usage_mode;
