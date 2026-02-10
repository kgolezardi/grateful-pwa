-- Phase 5.1: per-user match celebration acknowledgment state

alter table public.partner_connections
  add column if not exists requester_match_seen_at timestamptz,
  add column if not exists target_match_seen_at timestamptz;
