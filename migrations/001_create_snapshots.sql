create table if not exists ranking_snapshots (
  id bigserial primary key,
  fetched_at timestamptz not null default now(),
  status text not null check (status in ('live', 'unavailable', 'error')),
  reason text,
  error_message text,
  retrieved_count integer not null default 0,
  filtered_count integer not null default 0,
  ai_summarized boolean not null default false,
  payload_json jsonb not null
);

create index if not exists idx_ranking_snapshots_fetched_at
  on ranking_snapshots (fetched_at desc);

create index if not exists idx_ranking_snapshots_status_fetched_at
  on ranking_snapshots (status, fetched_at desc);

create table if not exists refresh_control (
  id integer primary key check (id = 1),
  last_attempt_at timestamptz,
  last_live_at timestamptz,
  in_progress_until timestamptz
);

insert into refresh_control (id) values (1) on conflict (id) do nothing;
