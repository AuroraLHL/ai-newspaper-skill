import { sql } from "./db";
import { formatShanghaiDate, formatShanghaiFull } from "./time";
import type {
  ReadingDigest,
  ReadingDigestCounts,
  ReadingHistoryItem,
  ReadingSnapshotPayload,
} from "./types";

interface ReadingSnapshotRow {
  id: string | number;
  fetched_at: string | Date;
  source: string;
  digest_summary_zh: string | null;
  item_count: number;
  paper_count: number;
  blog_count: number;
  llm_rl_count: number;
  web_dev_count: number;
  payload_json: ReadingSnapshotPayload | string;
}

interface ReadingHistoryRow {
  id: string | number;
  fetched_at: string | Date;
  digest_summary_zh: string | null;
  item_count: number;
  paper_count: number;
  blog_count: number;
  llm_rl_count: number;
  web_dev_count: number;
}

function toIso(value: string | Date): string {
  return value instanceof Date
    ? value.toISOString()
    : new Date(value).toISOString();
}

function parsePayload(
  raw: ReadingSnapshotPayload | string,
): ReadingSnapshotPayload {
  if (typeof raw === "string") {
    return JSON.parse(raw) as ReadingSnapshotPayload;
  }
  return raw;
}

function computeCounts(items: ReadingSnapshotPayload["items"]): ReadingDigestCounts {
  return {
    total: items.length,
    paper: items.filter((i) => i.type === "paper").length,
    blog: items.filter((i) => i.type === "blog").length,
    llmRl: items.filter((i) => i.domain === "llm-rl").length,
    webDev: items.filter((i) => i.domain === "web-dev").length,
  };
}

export function buildWaitingReadingDigest(
  history: ReadingHistoryItem[] = [],
): ReadingDigest {
  return {
    id: null,
    status: "waiting",
    fetchedAt: null,
    fetchedAtShanghai: "等待首次推送",
    source: "grok-bot-daily-reading",
    digestSummaryZh: null,
    items: [],
    counts: {
      total: 0,
      paper: 0,
      blog: 0,
      llmRl: 0,
      webDev: 0,
    },
    history,
  };
}

async function fetchReadingHistory(): Promise<ReadingHistoryItem[]> {
  try {
    const rows = await sql<ReadingHistoryRow>(
      `select id, fetched_at, digest_summary_zh,
              item_count, paper_count, blog_count, llm_rl_count, web_dev_count
       from reading_snapshots
       order by fetched_at desc
       limit 14`,
    );
    return rows.map((row) => {
      const iso = toIso(row.fetched_at);
      return {
        id: Number(row.id),
        fetchedAt: iso,
        fetchedAtShanghai: formatShanghaiFull(iso),
        dateShanghai: formatShanghaiDate(iso),
        itemCount: Number(row.item_count ?? 0),
        paperCount: Number(row.paper_count ?? 0),
        blogCount: Number(row.blog_count ?? 0),
        llmRlCount: Number(row.llm_rl_count ?? 0),
        webDevCount: Number(row.web_dev_count ?? 0),
        digestSummaryZh: row.digest_summary_zh ?? undefined,
      };
    });
  } catch {
    return [];
  }
}

function hydrateReadingRow(
  row: ReadingSnapshotRow,
  history: ReadingHistoryItem[],
): ReadingDigest {
  const payload = parsePayload(row.payload_json);
  const items = payload.items ?? [];
  const fetchedIso = toIso(row.fetched_at);
  const counts = computeCounts(items);

  return {
    id: Number(row.id),
    status: "live",
    fetchedAt: fetchedIso,
    fetchedAtShanghai: formatShanghaiFull(fetchedIso),
    source: row.source || payload.source || "grok-bot-daily-reading",
    digestSummaryZh: row.digest_summary_zh ?? payload.digestSummaryZh ?? null,
    items,
    counts,
    history,
  };
}

export async function getLatestReadingDigest(): Promise<ReadingDigest> {
  try {
    const [history, rows] = await Promise.all([
      fetchReadingHistory(),
      sql<ReadingSnapshotRow>(
        `select id, fetched_at, source, digest_summary_zh,
                item_count, paper_count, blog_count, llm_rl_count, web_dev_count, payload_json
         from reading_snapshots
         order by fetched_at desc
         limit 1`,
      ),
    ]);

    const latest = rows[0];
    if (!latest) {
      return buildWaitingReadingDigest(history);
    }

    return hydrateReadingRow(latest, history);
  } catch {
    return buildWaitingReadingDigest([]);
  }
}

export async function saveReadingSnapshot(params: {
  fetchedAtIso: string;
  source: string;
  digestSummaryZh?: string;
  counts: ReadingDigestCounts;
  payload: ReadingSnapshotPayload;
}): Promise<ReadingDigest> {
  const rows = await sql<ReadingSnapshotRow>(
    `insert into reading_snapshots
      (fetched_at, source, digest_summary_zh, item_count, paper_count, blog_count, llm_rl_count, web_dev_count, payload_json)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb)
     returning id, fetched_at, source, digest_summary_zh,
               item_count, paper_count, blog_count, llm_rl_count, web_dev_count, payload_json`,
    [
      params.fetchedAtIso,
      params.source,
      params.digestSummaryZh ?? null,
      params.counts.total,
      params.counts.paper,
      params.counts.blog,
      params.counts.llmRl,
      params.counts.webDev,
      JSON.stringify(params.payload),
    ],
  );

  // Retain the newest 30 daily snapshots to keep Postgres lean.
  await sql(
    `delete from reading_snapshots
     where id not in (
       select id from reading_snapshots order by fetched_at desc limit 30
     )`,
  ).catch(() => undefined);

  const history = await fetchReadingHistory();
  return hydrateReadingRow(rows[0], history);
}
