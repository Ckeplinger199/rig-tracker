create extension if not exists pgcrypto;

create table if not exists schema_migrations (
  name text primary key,
  run_at timestamptz not null default now()
);

create table if not exists research_jobs (
  id uuid primary key default gen_random_uuid(),
  workspace_id text not null,
  created_by text not null,
  type text not null,
  subject text not null default '',
  custom_query text not null default '',
  normalized_query text not null,
  cache_key text not null,
  mode text not null,
  status text not null,
  cache_hit boolean not null default false,
  search_provider text not null default '',
  model_name text not null default '',
  sources jsonb not null default '[]'::jsonb,
  result jsonb,
  summary text not null default '',
  error_message text not null default '',
  import_result jsonb,
  imported_at timestamptz,
  attempts integer not null default 0,
  available_at timestamptz not null default now(),
  locked_at timestamptz,
  locked_by text,
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists rigs (
  id uuid primary key default gen_random_uuid(),
  workspace_id text not null,
  name text not null,
  type text not null,
  operator text not null,
  contractor text not null default '',
  region text not null,
  asset text not null default '',
  status text not null,
  contract_end date,
  next_assignment text not null default '',
  day_rate integer not null default 0,
  water_depth text not null default '',
  pipe_size text not null default '',
  flagged boolean not null default false,
  source text not null default 'Manual',
  source_job_id uuid references research_jobs(id),
  fingerprint text not null unique,
  created_by text not null default 'system',
  created_at timestamptz not null default now()
);

create table if not exists triggers (
  id uuid primary key default gen_random_uuid(),
  workspace_id text not null,
  rig text not null,
  operator text not null,
  from_asset text not null default '',
  to_operator text not null default '',
  to_asset text not null default '',
  region text not null,
  opportunity text not null,
  pipe_sizes text not null default '',
  notes text not null default '',
  action text not null,
  source text not null default 'Manual',
  source_job_id uuid references research_jobs(id),
  fingerprint text not null unique,
  created_by text not null default 'system',
  date date not null default current_date,
  created_at timestamptz not null default now()
);

create table if not exists research_cache (
  cache_key text primary key,
  workspace_id text not null,
  type text not null,
  subject text not null default '',
  normalized_query text not null,
  mode text not null,
  search_provider text not null,
  model_name text not null,
  sources jsonb not null default '[]'::jsonb,
  result jsonb not null,
  summary text not null default '',
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);

create table if not exists audit_events (
  id uuid primary key default gen_random_uuid(),
  workspace_id text not null,
  actor_email text not null,
  entity_type text not null,
  entity_id text not null,
  action text not null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_rigs_workspace_created_at on rigs (workspace_id, created_at desc);
create index if not exists idx_triggers_workspace_created_at on triggers (workspace_id, created_at desc);
create index if not exists idx_research_jobs_workspace_created_at on research_jobs (workspace_id, created_at desc);
create index if not exists idx_research_jobs_status on research_jobs (status, available_at, created_at);
create index if not exists idx_research_jobs_cache_key on research_jobs (cache_key, mode);
create index if not exists idx_research_cache_expires_at on research_cache (expires_at);
