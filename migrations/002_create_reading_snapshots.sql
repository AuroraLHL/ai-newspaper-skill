create table if not exists reading_snapshots (
  id bigserial primary key,
  fetched_at timestamptz not null default now(),
  source text not null default 'grok-bot-daily-reading',
  digest_summary_zh text,
  item_count integer not null default 0,
  paper_count integer not null default 0,
  blog_count integer not null default 0,
  llm_rl_count integer not null default 0,
  web_dev_count integer not null default 0,
  payload_json jsonb not null
);

create index if not exists idx_reading_snapshots_fetched_at
  on reading_snapshots (fetched_at desc);
