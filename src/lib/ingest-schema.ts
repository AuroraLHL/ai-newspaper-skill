import {
  HANDLE_TO_COMPANY,
  OFFICIAL_WINDOW_HOURS,
  OVERALL_WINDOW_HOURS,
  TRACKED_COMPANIES,
  type TrackedCompany,
} from "./constants";
import {
  buildSafeXUrl,
  computeCompositeScore,
  sanitizeHandle,
} from "./filter-and-rank";
import { formatShanghaiShort } from "./time";
import type {
  CompanyOfficialUpdate,
  PostCategory,
  PostMetrics,
  RankedPost,
  RankingSnapshotPayload,
  XTodayNewsItem,
  XTrendingTopic,
} from "./types";

export const MAX_INGEST_BODY_BYTES = 512 * 1024;
const MAX_OVERALL_POSTS = 60;
const MAX_OFFICIAL_COMPANIES = 10;
const MAX_POSTS_PER_COMPANY = 20;
const MAX_X_TODAY_NEWS = 20;
const MAX_X_TRENDING_TOPICS = 30;
const MAX_NEWS_TOPICS = 6;

const ALLOWED_X_HOSTS = new Set([
  "x.com",
  "www.x.com",
  "twitter.com",
  "www.twitter.com",
]);

const COMPANY_ALIASES: Record<string, string> = {
  anthropic: "anthropic",
  claude: "anthropic",
  "claude / anthropic": "anthropic",
  openai: "openai",
  google: "google",
  gemini: "google",
  deepmind: "google",
  "google deepmind": "google",
  "gemini / google deepmind": "google",
  deepseek: "deepseek",
  moonshot: "moonshot",
  kimi: "moonshot",
  "moonshot / kimi": "moonshot",
  qwen: "qwen",
  alibaba: "qwen",
  "通义千问": "qwen",
  zhipu: "zhipu",
  glm: "zhipu",
  zhipu_ai: "zhipu",
  zai: "zhipu",
  "glm / zhipu": "zhipu",
  "智谱": "zhipu",
};

const COMPANY_BY_ID = new Map<string, TrackedCompany>(
  TRACKED_COMPANIES.map((c) => [c.id, c]),
);

export type IngestValidationResult =
  | {
      ok: true;
      fetchedAtIso: string;
      retrievedCount: number;
      filteredCount: number;
      payload: RankingSnapshotPayload;
    }
  | {
      ok: false;
      errors: string[];
    };

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asTrimmedString(value: unknown, maxLen: number): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLen);
}

function parseIsoDate(value: unknown, fallbackIso: string): string | null {
  if (value === undefined || value === null || value === "") {
    return fallbackIso;
  }
  if (typeof value !== "string") return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toISOString();
}

function parseOptionalIsoDate(value: unknown): {
  valid: boolean;
  iso?: string;
} {
  if (value === undefined || value === null || value === "") {
    return { valid: true, iso: undefined };
  }
  if (typeof value !== "string") return { valid: false };
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return { valid: false };
  return { valid: true, iso: parsed.toISOString() };
}

function parseNonNegativeInt(
  value: unknown,
  fieldPath: string,
  errors: string[],
  defaultWhenUndefined?: number,
): number {
  if (value === undefined || value === null) {
    if (defaultWhenUndefined !== undefined) return defaultWhenUndefined;
    errors.push(`${fieldPath} 为必填非负整数`);
    return 0;
  }
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    errors.push(`${fieldPath} 必须为非负数字`);
    return 0;
  }
  return Math.round(value);
}

function sanitizeAllowedXUrl(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:") return null;
    if (!ALLOWED_X_HOSTS.has(parsed.hostname.toLowerCase())) return null;
    if (parsed.username || parsed.password) return null;
    return `https://x.com${parsed.pathname}${parsed.search}`;
  } catch {
    return null;
  }
}

function extractIdFromXUrl(rawUrl: string): { id: string; handle: string } | null {
  const match = rawUrl.match(
    /^https:\/\/(?:(?:www\.)?x\.com|(?:www\.)?twitter\.com)\/([A-Za-z0-9_]{1,30})\/status\/([0-9]{1,30})(?:[/?#].*)?$/i,
  );
  if (!match) return null;
  return { handle: match[1], id: match[2] };
}

function resolveCompany(
  rawCompanyId: unknown,
  authorHandle: string,
): TrackedCompany | undefined {
  if (typeof rawCompanyId === "string" && rawCompanyId.trim() !== "") {
    const normalized = rawCompanyId.trim().toLowerCase();
    const mappedId = COMPANY_ALIASES[normalized];
    if (mappedId) {
      return COMPANY_BY_ID.get(mappedId);
    }
  }
  return HANDLE_TO_COMPANY.get(authorHandle.toLowerCase());
}

function parseCategory(
  rawCategory: unknown,
  company: TrackedCompany | undefined,
  isResearchPick: boolean,
): PostCategory {
  if (
    rawCategory === "official" ||
    rawCategory === "research" ||
    rawCategory === "broader_ai"
  ) {
    return rawCategory;
  }
  if (company) return "official";
  if (isResearchPick) return "research";
  return "broader_ai";
}

function parseMetrics(
  raw: unknown,
  fieldPrefix: string,
  errors: string[],
): PostMetrics {
  if (!isPlainObject(raw)) {
    errors.push(`${fieldPrefix}.metrics 必须为对象`);
    return { likes: 0, reposts: 0, quotes: 0, replies: 0, views: 0 };
  }
  return {
    likes: parseNonNegativeInt(raw.likes, `${fieldPrefix}.metrics.likes`, errors, 0),
    reposts: parseNonNegativeInt(raw.reposts, `${fieldPrefix}.metrics.reposts`, errors, 0),
    quotes: parseNonNegativeInt(raw.quotes, `${fieldPrefix}.metrics.quotes`, errors, 0),
    replies: parseNonNegativeInt(raw.replies, `${fieldPrefix}.metrics.replies`, errors, 0),
    views: parseNonNegativeInt(raw.views, `${fieldPrefix}.metrics.views`, errors, 0),
  };
}

function parsePost(
  raw: unknown,
  fieldPrefix: string,
  defaultFetchedAtIso: string,
  errors: string[],
  forcedCompany?: TrackedCompany,
): RankedPost | null {
  if (!isPlainObject(raw)) {
    errors.push(`${fieldPrefix} 必须为对象`);
    return null;
  }

  const rawUrl = asTrimmedString(raw.url, 300);
  const urlParsed = rawUrl ? extractIdFromXUrl(rawUrl) : null;
  if (rawUrl && !urlParsed) {
    errors.push(
      `${fieldPrefix}.url 必须是合法的 https://x.com/<handle>/status/<id> 链接`,
    );
    return null;
  }

  const rawId = asTrimmedString(raw.id, 40).replace(/[^0-9]/g, "");
  const id = rawId || urlParsed?.id || "";
  if (!id) {
    errors.push(`${fieldPrefix}.id 为必填数字字符串（或提供合法 X 帖子 url）`);
    return null;
  }

  const authorHandle =
    sanitizeHandle(asTrimmedString(raw.authorHandle, 50)) ||
    sanitizeHandle(urlParsed?.handle ?? "");
  if (!authorHandle) {
    errors.push(`${fieldPrefix}.authorHandle 为必填 X 用户名`);
    return null;
  }

  const authorName =
    asTrimmedString(raw.authorName, 100) || authorHandle;

  const summaryZh = asTrimmedString(raw.summaryZh, 500);
  if (!summaryZh) {
    errors.push(`${fieldPrefix}.summaryZh 为必填中文摘要`);
    return null;
  }

  const text = asTrimmedString(raw.text, 4000) || summaryZh;
  const createdAt = parseIsoDate(raw.createdAt, defaultFetchedAtIso);
  if (!createdAt) {
    errors.push(`${fieldPrefix}.createdAt 必须为合法 ISO-8601 时间字符串`);
    return null;
  }

  const metrics = parseMetrics(raw.metrics, fieldPrefix, errors);
  const company = forcedCompany ?? resolveCompany(raw.companyId, authorHandle);
  const isUnofficialResearchPick =
    Boolean(raw.isUnofficialResearchPick) && !company;
  const category = forcedCompany
    ? "official"
    : parseCategory(raw.category, company, isUnofficialResearchPick);

  const topicTags = Array.isArray(raw.topicTags)
    ? raw.topicTags
        .filter((t): t is string => typeof t === "string" && t.trim() !== "")
        .map((t) => t.trim().slice(0, 24))
        .slice(0, 5)
    : company
      ? [company.nameZh]
      : category === "research"
        ? ["研究/方法"]
        : ["大模型/AI"];

  const rawScore =
    typeof raw.compositeScore === "number" &&
    Number.isFinite(raw.compositeScore) &&
    raw.compositeScore >= 0
      ? Math.round(raw.compositeScore * 10) / 10
      : computeCompositeScore(metrics);

  const rawRank =
    typeof raw.rank === "number" && Number.isInteger(raw.rank) && raw.rank > 0
      ? raw.rank
      : 0;

  return {
    id,
    rank: rawRank,
    url: buildSafeXUrl(authorHandle, id),
    authorName,
    authorHandle,
    authorVerified: Boolean(raw.authorVerified ?? company),
    authorFollowers:
      typeof raw.authorFollowers === "number" &&
      Number.isFinite(raw.authorFollowers) &&
      raw.authorFollowers >= 0
        ? Math.round(raw.authorFollowers)
        : undefined,
    createdAt,
    createdAtShanghai: formatShanghaiShort(createdAt),
    text,
    summaryZh,
    summarySource: "grok-bot",
    lang: asTrimmedString(raw.lang, 12) || undefined,
    category,
    companyId: company?.id,
    companyName: company?.nameZh,
    isUnofficialResearchPick:
      isUnofficialResearchPick || category === "research",
    topicTags,
    metrics,
    compositeScore: rawScore,
  };
}

function parseXTodayNewsItem(
  raw: unknown,
  fieldPrefix: string,
  errors: string[],
): XTodayNewsItem | null {
  if (!isPlainObject(raw)) {
    errors.push(`${fieldPrefix} 必须为对象`);
    return null;
  }

  const id = asTrimmedString(raw.id, 100);
  if (!id) {
    errors.push(`${fieldPrefix}.id 为必填字符串`);
    return null;
  }

  const titleZh = asTrimmedString(raw.titleZh, 300);
  const title = asTrimmedString(raw.title, 300) || titleZh;
  if (!titleZh) {
    errors.push(`${fieldPrefix}.titleZh 为必填中文标题`);
    return null;
  }

  const summaryZh = asTrimmedString(raw.summaryZh, 600);
  if (!summaryZh) {
    errors.push(`${fieldPrefix}.summaryZh 为必填中文摘要`);
    return null;
  }

  const rawUrl = asTrimmedString(raw.url, 500);
  const safeUrl = rawUrl ? sanitizeAllowedXUrl(rawUrl) : null;
  if (!safeUrl) {
    errors.push(`${fieldPrefix}.url 必须是合法的 https://x.com/... 链接`);
    return null;
  }

  const updatedParsed = parseOptionalIsoDate(raw.updatedAt);
  if (!updatedParsed.valid) {
    errors.push(`${fieldPrefix}.updatedAt 必须为合法 ISO-8601 时间字符串`);
    return null;
  }

  const category = asTrimmedString(raw.category, 40) || "Other";

  let topics: string[] = [];
  if (raw.topics !== undefined && raw.topics !== null) {
    if (!Array.isArray(raw.topics)) {
      errors.push(`${fieldPrefix}.topics 必须为字符串数组`);
      return null;
    }
    topics = raw.topics
      .filter((t): t is string => typeof t === "string" && t.trim() !== "")
      .map((t) => t.trim().slice(0, 32))
      .slice(0, MAX_NEWS_TOPICS);
  }

  return {
    id,
    title,
    titleZh,
    summaryZh,
    category,
    topics,
    updatedAt: updatedParsed.iso,
    updatedAtShanghai: updatedParsed.iso
      ? formatShanghaiShort(updatedParsed.iso)
      : undefined,
    url: safeUrl,
  };
}

function parseXTrendingTopic(
  raw: unknown,
  index: number,
  fieldPrefix: string,
  errors: string[],
): XTrendingTopic | null {
  if (!isPlainObject(raw)) {
    errors.push(`${fieldPrefix} 必须为对象`);
    return null;
  }

  const name = asTrimmedString(raw.name, 120);
  if (!name) {
    errors.push(`${fieldPrefix}.name 为必填热搜话题名`);
    return null;
  }

  let rank = index + 1;
  if (raw.rank !== undefined && raw.rank !== null) {
    if (
      typeof raw.rank !== "number" ||
      !Number.isInteger(raw.rank) ||
      raw.rank <= 0
    ) {
      errors.push(`${fieldPrefix}.rank 必须为正整数`);
      return null;
    }
    rank = raw.rank;
  }

  let tweetCount: number | null = null;
  if (raw.tweetCount !== undefined && raw.tweetCount !== null) {
    if (
      typeof raw.tweetCount !== "number" ||
      !Number.isFinite(raw.tweetCount) ||
      raw.tweetCount < 0
    ) {
      errors.push(`${fieldPrefix}.tweetCount 必须为非负数字或 null`);
      return null;
    }
    tweetCount = Math.round(raw.tweetCount);
  }

  const location = asTrimmedString(raw.location, 60) || "Worldwide";

  const rawUrl = asTrimmedString(raw.url, 500);
  let safeUrl: string | null;
  if (rawUrl) {
    safeUrl = sanitizeAllowedXUrl(rawUrl);
    if (!safeUrl) {
      errors.push(
        `${fieldPrefix}.url 必须是合法的 https://x.com/search?q=... 链接`,
      );
      return null;
    }
  } else {
    safeUrl = `https://x.com/search?q=${encodeURIComponent(name)}`;
  }

  return {
    rank,
    name,
    tweetCount,
    location,
    url: safeUrl,
  };
}

export function validateAndNormalizeIngestPayload(
  input: unknown,
): IngestValidationResult {
  const errors: string[] = [];

  if (!isPlainObject(input)) {
    return { ok: false, errors: ["请求体必须是 JSON 对象"] };
  }

  const nowIso = new Date().toISOString();
  const fetchedAtIso = parseIsoDate(input.fetchedAt, nowIso);
  if (!fetchedAtIso) {
    errors.push("fetchedAt 必须为合法 ISO-8601 时间字符串");
  }
  const safeFetchedAtIso = fetchedAtIso ?? nowIso;

  const source = asTrimmedString(input.source, 64) || "grok-bot-hourly";
  const preserveOrder = Boolean(input.preserveOrder);
  const windowHoursOverall = parseNonNegativeInt(
    input.windowHoursOverall,
    "windowHoursOverall",
    errors,
    OVERALL_WINDOW_HOURS,
  );
  const windowHoursOfficial = parseNonNegativeInt(
    input.windowHoursOfficial,
    "windowHoursOfficial",
    errors,
    OFFICIAL_WINDOW_HOURS,
  );

  // 1. Parse overallPosts
  const rawOverall = input.overallPosts ?? [];
  if (!Array.isArray(rawOverall)) {
    errors.push("overallPosts 必须为数组");
  } else if (rawOverall.length > MAX_OVERALL_POSTS) {
    errors.push(`overallPosts 最多允许 ${MAX_OVERALL_POSTS} 条帖子`);
  }

  const parsedOverall: RankedPost[] = [];
  const seenOverallIds = new Set<string>();
  if (Array.isArray(rawOverall)) {
    for (let i = 0; i < rawOverall.length; i++) {
      const post = parsePost(
        rawOverall[i],
        `overallPosts[${i}]`,
        safeFetchedAtIso,
        errors,
      );
      if (post && !seenOverallIds.has(post.id)) {
        seenOverallIds.add(post.id);
        parsedOverall.push(post);
      }
    }
  }

  if (!preserveOrder) {
    parsedOverall.sort((a, b) => b.compositeScore - a.compositeScore);
  }
  const finalOverall = parsedOverall.map((post, idx) => ({
    ...post,
    rank: idx + 1,
  }));

  // 2. Parse officialUpdates
  const rawOfficial = input.officialUpdates ?? [];
  if (!Array.isArray(rawOfficial)) {
    errors.push("officialUpdates 必须为数组");
  } else if (rawOfficial.length > MAX_OFFICIAL_COMPANIES) {
    errors.push(`officialUpdates 最多允许 ${MAX_OFFICIAL_COMPANIES} 家厂商`);
  }

  const companyUpdatesMap = new Map<string, CompanyOfficialUpdate>();
  if (Array.isArray(rawOfficial)) {
    for (let i = 0; i < rawOfficial.length; i++) {
      const entry = rawOfficial[i];
      if (!isPlainObject(entry)) {
        errors.push(`officialUpdates[${i}] 必须为对象`);
        continue;
      }

      const rawCompanyId = asTrimmedString(
        entry.companyId ?? entry.companyName,
        64,
      );
      const company = resolveCompany(rawCompanyId, "");
      if (!company) {
        errors.push(
          `officialUpdates[${i}].companyId 无效（支持：anthropic, openai, google, deepseek, moonshot, qwen, zhipu）`,
        );
        continue;
      }

      const rawPosts = entry.posts;
      if (!Array.isArray(rawPosts)) {
        errors.push(`officialUpdates[${i}].posts 必须为数组`);
        continue;
      }
      if (rawPosts.length > MAX_POSTS_PER_COMPANY) {
        errors.push(
          `officialUpdates[${i}].posts 最多允许 ${MAX_POSTS_PER_COMPANY} 条`,
        );
        continue;
      }

      if (rawPosts.length === 0) {
        continue;
      }

      const parsedPosts: RankedPost[] = [];
      const seenIds = new Set<string>();
      for (let j = 0; j < rawPosts.length; j++) {
        const post = parsePost(
          rawPosts[j],
          `officialUpdates[${i}].posts[${j}]`,
          safeFetchedAtIso,
          errors,
          company,
        );
        if (post && !seenIds.has(post.id)) {
          seenIds.add(post.id);
          parsedPosts.push(post);
        }
      }

      if (parsedPosts.length === 0) continue;

      if (!preserveOrder) {
        parsedPosts.sort((a, b) => b.compositeScore - a.compositeScore);
      }
      const rankedCompanyPosts = parsedPosts.map((p, idx) => ({
        ...p,
        rank: idx + 1,
      }));

      const totalEngagement = rankedCompanyPosts.reduce(
        (sum, p) =>
          sum +
          p.metrics.likes +
          p.metrics.reposts +
          p.metrics.quotes +
          p.metrics.replies,
        0,
      );

      const digestSummaryZh =
        asTrimmedString(entry.digestSummaryZh, 400) ||
        `近 ${windowHoursOfficial} 小时共收录 ${rankedCompanyPosts.length} 条高互动官方动态：${rankedCompanyPosts[0].summaryZh}`;

      companyUpdatesMap.set(company.id, {
        companyId: company.id,
        companyName: company.name,
        companyNameZh: company.nameZh,
        accentColor: company.accentColor,
        handles: company.handles,
        digestSummaryZh,
        totalEngagement,
        posts: rankedCompanyPosts,
      });
    }
  }

  const officialUpdates = Array.from(companyUpdatesMap.values()).sort(
    (a, b) => b.totalEngagement - a.totalEngagement,
  );

  const skippedCompanies = TRACKED_COMPANIES.filter(
    (c) => !companyUpdatesMap.has(c.id),
  ).map((c) => c.nameZh);

  // 3. Parse xTodayNews (optional, backward-compatible)
  const rawXTodayNews = input.xTodayNews ?? [];
  if (!Array.isArray(rawXTodayNews)) {
    errors.push("xTodayNews 必须为数组");
  } else if (rawXTodayNews.length > MAX_X_TODAY_NEWS) {
    errors.push(`xTodayNews 最多允许 ${MAX_X_TODAY_NEWS} 条热点事件`);
  }

  const xTodayNews: XTodayNewsItem[] = [];
  const seenNewsIds = new Set<string>();
  if (Array.isArray(rawXTodayNews)) {
    for (let i = 0; i < rawXTodayNews.length; i++) {
      const item = parseXTodayNewsItem(
        rawXTodayNews[i],
        `xTodayNews[${i}]`,
        errors,
      );
      if (item && !seenNewsIds.has(item.id)) {
        seenNewsIds.add(item.id);
        xTodayNews.push(item);
      }
    }
  }

  // 4. Parse xTrendingTopics (optional, backward-compatible)
  const rawXTrendingTopics = input.xTrendingTopics ?? [];
  if (!Array.isArray(rawXTrendingTopics)) {
    errors.push("xTrendingTopics 必须为数组");
  } else if (rawXTrendingTopics.length > MAX_X_TRENDING_TOPICS) {
    errors.push(`xTrendingTopics 最多允许 ${MAX_X_TRENDING_TOPICS} 条热搜词`);
  }

  const parsedTrends: XTrendingTopic[] = [];
  const seenTrendNames = new Set<string>();
  if (Array.isArray(rawXTrendingTopics)) {
    for (let i = 0; i < rawXTrendingTopics.length; i++) {
      const topic = parseXTrendingTopic(
        rawXTrendingTopics[i],
        i,
        `xTrendingTopics[${i}]`,
        errors,
      );
      if (topic) {
        const key = topic.name.toLowerCase();
        if (!seenTrendNames.has(key)) {
          seenTrendNames.add(key);
          parsedTrends.push(topic);
        }
      }
    }
  }
  const xTrendingTopics = parsedTrends.sort((a, b) => a.rank - b.rank);

  if (
    finalOverall.length === 0 &&
    officialUpdates.length === 0 &&
    xTodayNews.length === 0 &&
    xTrendingTopics.length === 0
  ) {
    errors.push(
      "overallPosts、officialUpdates、xTodayNews 与 xTrendingTopics 不能同时为空，至少需提供 1 条真实数据",
    );
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  const uniqueIds = new Set<string>();
  for (const p of finalOverall) uniqueIds.add(p.id);
  for (const c of officialUpdates) {
    for (const p of c.posts) uniqueIds.add(p.id);
  }
  const afterFilterTotal = uniqueIds.size;

  const droppedNoiseCount = parseNonNegativeInt(
    input.droppedNoiseCount,
    "droppedNoiseCount",
    errors,
    0,
  );
  const droppedOffTopicCount = parseNonNegativeInt(
    input.droppedOffTopicCount,
    "droppedOffTopicCount",
    errors,
    0,
  );
  const retrievedTotal = Math.max(
    afterFilterTotal,
    parseNonNegativeInt(
      input.retrievedTotal,
      "retrievedTotal",
      errors,
      afterFilterTotal + droppedNoiseCount + droppedOffTopicCount,
    ),
  );

  const retrievalNote = asTrimmedString(input.retrievalNote, 300) || undefined;

  return {
    ok: true,
    fetchedAtIso: safeFetchedAtIso,
    retrievedCount: retrievedTotal,
    filteredCount: afterFilterTotal,
    payload: {
      overallPosts: finalOverall,
      officialUpdates,
      xTodayNews,
      xTrendingTopics,
      diagnostics: {
        source,
        retrievedTotal,
        afterFilterTotal,
        droppedNoiseCount,
        droppedOffTopicCount,
        officialCompaniesChecked: TRACKED_COMPANIES.length,
        officialCompaniesWithPosts: officialUpdates.length,
        skippedCompanies,
        windowHoursOverall: windowHoursOverall || OVERALL_WINDOW_HOURS,
        windowHoursOfficial: windowHoursOfficial || OFFICIAL_WINDOW_HOURS,
        retrievalNote,
      },
    },
  };
}
