import {
  OFFICIAL_WINDOW_HOURS,
  OVERALL_WINDOW_HOURS,
  REFRESH_INTERVAL_MINUTES,
  REFRESH_INTERVAL_MS,
  TRACKED_COMPANIES,
} from "./constants";
import { sql } from "./db";
import { getLatestGithubTrending } from "./github-service";
import { getLatestReadingDigest } from "./reading-service";
import { formatShanghaiFull } from "./time";
import type {
  GithubTrendingBoard,
  RankingSnapshot,
  RankingSnapshotPayload,
  ReadingDigest,
  SnapshotHistoryItem,
  SnapshotStatus,
} from "./types";

interface SnapshotRow {
  id: string | number;
  fetched_at: string | Date;
  status: SnapshotStatus;
  reason: string | null;
  error_message: string | null;
  retrieved_count: number;
  filtered_count: number;
  ai_summarized: boolean;
  payload_json: RankingSnapshotPayload | string;
}

const OVERDUE_THRESHOLD_MS = 75 * 60 * 1000;

function toIso(value: string | Date): string {
  return value instanceof Date
    ? value.toISOString()
    : new Date(value).toISOString();
}

function parsePayload(
  raw: RankingSnapshotPayload | string,
): RankingSnapshotPayload {
  if (typeof raw === "string") {
    return JSON.parse(raw) as RankingSnapshotPayload;
  }
  return raw;
}

async function fetchSnapshotHistory(): Promise<SnapshotHistoryItem[]> {
  try {
    const rows = await sql<{
      id: string | number;
      fetched_at: string | Date;
      status: SnapshotStatus;
      retrieved_count: number;
      filtered_count: number;
    }>(
      `select id, fetched_at, status, retrieved_count, filtered_count
       from ranking_snapshots
       where status = 'live'
       order by fetched_at desc
       limit 12`,
    );
    return rows.map((r) => {
      const iso = toIso(r.fetched_at);
      return {
        id: Number(r.id),
        fetchedAt: iso,
        fetchedAtShanghai: formatShanghaiFull(iso),
        status: r.status,
        retrievedCount: Number(r.retrieved_count ?? 0),
        filteredCount: Number(r.filtered_count ?? 0),
      };
    });
  } catch {
    return [];
  }
}

function hydrateLiveRow(
  row: SnapshotRow,
  history: SnapshotHistoryItem[],
  readingDigest: ReadingDigest,
  githubTrending: GithubTrendingBoard,
): RankingSnapshot {
  const payload = parsePayload(row.payload_json);
  const fetchedIso = toIso(row.fetched_at);
  const fetchedMs = new Date(fetchedIso).getTime();
  const nextRefreshIso = new Date(fetchedMs + REFRESH_INTERVAL_MS).toISOString();
  const isOverdue = Date.now() - fetchedMs > OVERDUE_THRESHOLD_MS;

  return {
    id: Number(row.id),
    status: "live",
    reason: null,
    errorMessage: null,
    fetchedAt: fetchedIso,
    fetchedAtShanghai: formatShanghaiFull(fetchedIso),
    nextRefreshAt: nextRefreshIso,
    nextRefreshAtShanghai: formatShanghaiFull(nextRefreshIso),
    refreshIntervalMinutes: REFRESH_INTERVAL_MINUTES,
    isOverdue,
    aiSummarized: Boolean(row.ai_summarized),
    overallPosts: payload.overallPosts ?? [],
    officialUpdates: payload.officialUpdates ?? [],
    xTodayNews: payload.xTodayNews ?? [],
    xTrendingTopics: payload.xTrendingTopics ?? [],
    diagnostics: {
      source: payload.diagnostics?.source || "grok-bot-hourly",
      retrievedTotal: Number(
        payload.diagnostics?.retrievedTotal ?? row.retrieved_count ?? 0,
      ),
      afterFilterTotal: Number(
        payload.diagnostics?.afterFilterTotal ?? row.filtered_count ?? 0,
      ),
      droppedNoiseCount: Number(payload.diagnostics?.droppedNoiseCount ?? 0),
      droppedOffTopicCount: Number(
        payload.diagnostics?.droppedOffTopicCount ?? 0,
      ),
      officialCompaniesChecked:
        payload.diagnostics?.officialCompaniesChecked ??
        TRACKED_COMPANIES.length,
      officialCompaniesWithPosts:
        payload.diagnostics?.officialCompaniesWithPosts ??
        (payload.officialUpdates?.length ?? 0),
      skippedCompanies: payload.diagnostics?.skippedCompanies ?? [],
      windowHoursOverall:
        payload.diagnostics?.windowHoursOverall ?? OVERALL_WINDOW_HOURS,
      windowHoursOfficial:
        payload.diagnostics?.windowHoursOfficial ?? OFFICIAL_WINDOW_HOURS,
      retrievalNote: payload.diagnostics?.retrievalNote,
    },
    history,
    readingDigest,
    githubTrending,
  };
}

function buildWaitingSnapshot(
  history: SnapshotHistoryItem[],
  readingDigest: ReadingDigest,
  githubTrending: GithubTrendingBoard,
): RankingSnapshot {
  return {
    id: null,
    status: "waiting",
    reason: "awaiting_first_push",
    errorMessage: null,
    fetchedAt: null,
    fetchedAtShanghai: "等待首次推送",
    nextRefreshAt: null,
    nextRefreshAtShanghai: "每小时整点自动推送",
    refreshIntervalMinutes: REFRESH_INTERVAL_MINUTES,
    isOverdue: false,
    aiSummarized: false,
    overallPosts: [],
    officialUpdates: [],
    xTodayNews: [],
    xTrendingTopics: [],
    diagnostics: {
      source: "grok-bot-hourly",
      retrievedTotal: 0,
      afterFilterTotal: 0,
      droppedNoiseCount: 0,
      droppedOffTopicCount: 0,
      officialCompaniesChecked: TRACKED_COMPANIES.length,
      officialCompaniesWithPosts: 0,
      skippedCompanies: TRACKED_COMPANIES.map((c) => c.nameZh),
      windowHoursOverall: OVERALL_WINDOW_HOURS,
      windowHoursOfficial: OFFICIAL_WINDOW_HOURS,
    },
    history,
    readingDigest,
    githubTrending,
  };
}

export async function getRankingsSnapshot(): Promise<RankingSnapshot> {
  const [history, readingDigest, githubTrending, rows] = await Promise.all([
    fetchSnapshotHistory(),
    getLatestReadingDigest(),
    getLatestGithubTrending(),
    sql<SnapshotRow>(
      `select id, fetched_at, status, reason, error_message,
              retrieved_count, filtered_count, ai_summarized, payload_json
       from ranking_snapshots
       where status = 'live'
       order by fetched_at desc
       limit 1`,
    ),
  ]);

  const latest = rows[0];
  if (!latest) {
    return buildWaitingSnapshot(history, readingDigest, githubTrending);
  }

  return hydrateLiveRow(latest, history, readingDigest, githubTrending);
}

export async function saveIngestedSnapshot(params: {
  fetchedAtIso: string;
  retrievedCount: number;
  filteredCount: number;
  payload: RankingSnapshotPayload;
}): Promise<RankingSnapshot> {
  const rows = await sql<SnapshotRow>(
    `insert into ranking_snapshots
      (fetched_at, status, reason, error_message, retrieved_count, filtered_count, ai_summarized, payload_json)
     values ($1, 'live', null, null, $2, $3, true, $4::jsonb)
     returning id, fetched_at, status, reason, error_message,
               retrieved_count, filtered_count, ai_summarized, payload_json`,
    [
      params.fetchedAtIso,
      params.retrievedCount,
      params.filteredCount,
      JSON.stringify(params.payload),
    ],
  );

  await sql(
    `update refresh_control
     set last_attempt_at = $1, last_live_at = $1, in_progress_until = null
     where id = 1`,
    [params.fetchedAtIso],
  ).catch(() => undefined);

  // Retain the newest 48 hourly snapshots to keep Postgres lean.
  await sql(
    `delete from ranking_snapshots
     where id not in (
       select id from ranking_snapshots order by fetched_at desc limit 48
     )`,
  ).catch(() => undefined);

  const [history, readingDigest, githubTrending] = await Promise.all([
    fetchSnapshotHistory(),
    getLatestReadingDigest(),
    getLatestGithubTrending(),
  ]);
  return hydrateLiveRow(rows[0], history, readingDigest, githubTrending);
}

export async function reloadLatestSnapshot(): Promise<RankingSnapshot> {
  return getRankingsSnapshot();
}
