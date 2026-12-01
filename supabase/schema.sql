-- Run this in your Supabase SQL Editor (one-time setup)
-- Stores the portfolio JSON document in a single row ('main').

create table if not exists public.portfolio_content (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

-- Enable Row Level Security (RLS)
alter table public.portfolio_content enable row level security;

-- Lock down direct client access:
-- The Vercel serverless functions use SUPABASE_SERVICE_ROLE_KEY on the server,
-- which bypasses RLS safely without exposing credentials to the browser.
-- No anon/public insert, update, or delete policies are granted.
