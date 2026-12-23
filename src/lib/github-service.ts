import { sql } from "./db";
import { formatShanghaiDate, formatShanghaiFull } from "./time";
import type {
  GithubHistoryItem,
  GithubSnapshotPayload,
  GithubTrendingBoard,
  GithubTrendingCounts,
} from "./types";

interface GithubSnapshotRow {
  id: string | number;
  fetched_at: string | Date;
  source: string;
  daily_count: number;
  weekly_count: number;
  payload_json: GithubSnapshotPayload | string;
}

interface GithubHistoryRow {
  id: string | number;
  fetched_at: string | Date;
  daily_count: number;
  weekly_count: number;
}

function toIso(value: string | Date): string {
  return value instanceof Date
    ? value.toISOString()
    : new Date(value).toISOString();
}

function parsePayload(
  raw: GithubSnapshotPayload | string,
): GithubSnapshotPayload {
  if (typeof raw === "string") {
    return JSON.parse(raw) as GithubSnapshotPayload;
  }
  return raw;
}

export function buildWaitingGithubBoard(
  history: GithubHistoryItem[] = [],
): GithubTrendingBoard {
  return {
    id: null,
    status: "waiting",
    fetchedAt: null,
    fetchedAtShanghai: "等待首次推送",
    source: "grok-bot-github-trending",
    daily: [],
    weekly: [],
    counts: {
      daily: 0,
      weekly: 0,
    },
    history,
  };
}

async function fetchGithubHistory(): Promise<GithubHistoryItem[]> {
  try {
    const rows = await sql<GithubHistoryRow>(
      `select id, fetched_at, daily_count, weekly_count
       from github_snapshots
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
        dailyCount: Number(row.daily_count ?? 0),
        weeklyCount: Number(row.weekly_count ?? 0),
      };
    });
  } catch {
    return [];
  }
}

function hydrateGithubRow(
  row: GithubSnapshotRow,
  history: GithubHistoryItem[],
): GithubTrendingBoard {
  const payload = parsePayload(row.payload_json);
  const daily = payload.daily ?? [];
  const weekly = payload.weekly ?? [];
  const fetchedIso = toIso(row.fetched_at);

  return {
    id: Number(row.id),
    status: "live",
    fetchedAt: fetchedIso,
    fetchedAtShanghai: formatShanghaiFull(fetchedIso),
    source: row.source || payload.source || "grok-bot-github-trending",
    daily,
    weekly,
    counts: {
      daily: daily.length,
      weekly: weekly.length,
    },
    history,
  };
}

export async function getLatestGithubTrending(): Promise<GithubTrendingBoard> {
  try {
    const [history, rows] = await Promise.all([
      fetchGithubHistory(),
      sql<GithubSnapshotRow>(
        `select id, fetched_at, source, daily_count, weekly_count, payload_json
         from github_snapshots
         order by fetched_at desc
         limit 1`,
      ),
    ]);

    const latest = rows[0];
    if (!latest) {
      return buildWaitingGithubBoard(history);
    }

    return hydrateGithubRow(latest, history);
  } catch {
    return buildWaitingGithubBoard([]);
  }
}

export async function saveGithubSnapshot(params: {
  fetchedAtIso: string;
  source: string;
  counts: GithubTrendingCounts;
  payload: GithubSnapshotPayload;
}): Promise<GithubTrendingBoard> {
  const rows = await sql<GithubSnapshotRow>(
    `insert into github_snapshots
      (fetched_at, source, daily_count, weekly_count, payload_json)
     values ($1, $2, $3, $4, $5::jsonb)
     returning id, fetched_at, source, daily_count, weekly_count, payload_json`,
    [
      params.fetchedAtIso,
      params.source,
      params.counts.daily,
      params.counts.weekly,
      JSON.stringify(params.payload),
    ],
  );

  // Retain the newest 30 snapshots to keep Postgres lean.
  await sql(
    `delete from github_snapshots
     where id not in (
       select id from github_snapshots order by fetched_at desc limit 30
     )`,
  ).catch(() => undefined);

  const history = await fetchGithubHistory();
  return hydrateGithubRow(rows[0], history);
}
