create table if not exists github_snapshots (
  id bigserial primary key,
  fetched_at timestamptz not null default now(),
  source text not null default 'grok-bot-github-trending',
  daily_count integer not null default 0,
  weekly_count integer not null default 0,
  payload_json jsonb not null
);

create index if not exists idx_github_snapshots_fetched_at
  on github_snapshots (fetched_at desc);
