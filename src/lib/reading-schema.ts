import { formatShanghaiDate } from "./time";
import type {
  ReadingDigestCounts,
  ReadingDomain,
  ReadingItem,
  ReadingItemType,
  ReadingSnapshotPayload,
} from "./types";

export const MAX_READING_BODY_BYTES = 512 * 1024;
const MAX_READING_ITEMS = 24;
const MAX_READING_TAGS = 6;

const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const ALLOWED_HF_HOSTS = new Set(["huggingface.co", "www.huggingface.co"]);
const HF_PAPER_PATH_REGEX = /^\/papers\/([0-9]{4}\.[0-9]{4,5}(?:v[0-9]+)?)\/?$/i;

export type ReadingValidationResult =
  | {
      ok: true;
      fetchedAtIso: string;
      source: string;
      digestSummaryZh?: string;
      counts: ReadingDigestCounts;
      payload: ReadingSnapshotPayload;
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

function parseOptionalPublishedAt(value: unknown): {
  valid: boolean;
  publishedAt?: string;
  publishedAtShanghai?: string;
} {
  if (value === undefined || value === null || value === "") {
    return { valid: true };
  }
  if (typeof value !== "string") {
    return { valid: false };
  }
  const trimmed = value.trim();
  if (!trimmed) {
    return { valid: true };
  }
  if (DATE_ONLY_REGEX.test(trimmed)) {
    const parsed = new Date(`${trimmed}T00:00:00.000Z`);
    if (
      Number.isNaN(parsed.getTime()) ||
      parsed.toISOString().slice(0, 10) !== trimmed
    ) {
      return { valid: false };
    }
    return {
      valid: true,
      publishedAt: trimmed,
      publishedAtShanghai: trimmed,
    };
  }
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    return { valid: false };
  }
  const iso = parsed.toISOString();
  return {
    valid: true,
    publishedAt: iso,
    publishedAtShanghai: formatShanghaiDate(iso),
  };
}

export function sanitizeHttpsUrl(rawUrl: string): string | null {
  if (!rawUrl || /[\s\u0000-\u001F\u007F]/.test(rawUrl)) {
    return null;
  }
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:") return null;
    if (parsed.username || parsed.password) return null;
    const host = parsed.hostname.toLowerCase();
    if (!host || host === "localhost" || !host.includes(".")) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function sanitizeHfPaperUrl(rawUrl: string): string | null {
  if (!rawUrl || /[\s\u0000-\u001F\u007F]/.test(rawUrl)) {
    return null;
  }
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:") return null;
    if (!ALLOWED_HF_HOSTS.has(parsed.hostname.toLowerCase())) return null;
    if (parsed.username || parsed.password) return null;
    if (parsed.search || parsed.hash) return null;
    const match = parsed.pathname.match(HF_PAPER_PATH_REGEX);
    if (!match) return null;
    return `https://huggingface.co/papers/${match[1]}`;
  } catch {
    return null;
  }
}

function parseReadingItem(
  raw: unknown,
  fieldPrefix: string,
  errors: string[],
): ReadingItem | null {
  if (!isPlainObject(raw)) {
    errors.push(`${fieldPrefix} 必须为对象`);
    return null;
  }

  const id = asTrimmedString(raw.id, 160);
  if (!id) {
    errors.push(`${fieldPrefix}.id 为必填字符串`);
    return null;
  }

  const rawType = asTrimmedString(raw.type, 16).toLowerCase();
  if (rawType !== "paper" && rawType !== "blog") {
    errors.push(`${fieldPrefix}.type 必须为 "paper" 或 "blog"`);
    return null;
  }
  const type: ReadingItemType = rawType;

  const rawDomain = asTrimmedString(raw.domain, 16).toLowerCase();
  if (rawDomain !== "llm-rl" && rawDomain !== "web-dev") {
    errors.push(`${fieldPrefix}.domain 必须为 "llm-rl" 或 "web-dev"`);
    return null;
  }
  const domain: ReadingDomain = rawDomain;

  const titleZh = asTrimmedString(raw.titleZh, 300);
  if (!titleZh) {
    errors.push(`${fieldPrefix}.titleZh 为必填中文标题`);
    return null;
  }

  const title = asTrimmedString(raw.title, 300) || titleZh;

  const summaryZh = asTrimmedString(raw.summaryZh, 1200);
  if (!summaryZh) {
    errors.push(`${fieldPrefix}.summaryZh 为必填中文核心摘要`);
    return null;
  }

  const whyReadZh = asTrimmedString(raw.whyReadZh, 400) || undefined;

  let topicZh: string | undefined;
  if (raw.topicZh !== undefined && raw.topicZh !== null && raw.topicZh !== "") {
    if (typeof raw.topicZh !== "string") {
      errors.push(`${fieldPrefix}.topicZh 必须为字符串`);
      return null;
    }
    topicZh = raw.topicZh.trim().slice(0, 40) || undefined;
  }

  let hfUpvotes: number | undefined;
  if (raw.hfUpvotes !== undefined && raw.hfUpvotes !== null) {
    if (
      typeof raw.hfUpvotes !== "number" ||
      !Number.isInteger(raw.hfUpvotes) ||
      raw.hfUpvotes < 0
    ) {
      errors.push(`${fieldPrefix}.hfUpvotes 必须为非负整数`);
      return null;
    }
    hfUpvotes = raw.hfUpvotes;
  }

  let hfUrl: string | undefined;
  if (raw.hfUrl !== undefined && raw.hfUrl !== null && raw.hfUrl !== "") {
    if (typeof raw.hfUrl !== "string") {
      errors.push(
        `${fieldPrefix}.hfUrl 必须是合法的 https://huggingface.co/papers/<arxiv-id> 链接`,
      );
      return null;
    }
    const safeHfUrl = sanitizeHfPaperUrl(raw.hfUrl.trim());
    if (!safeHfUrl) {
      errors.push(
        `${fieldPrefix}.hfUrl 必须是合法的 https://huggingface.co/papers/<arxiv-id> 链接`,
      );
      return null;
    }
    hfUrl = safeHfUrl;
  }

  const sourceName = asTrimmedString(raw.sourceName, 80);
  if (!sourceName) {
    errors.push(`${fieldPrefix}.sourceName 为必填来源名`);
    return null;
  }

  const authors = asTrimmedString(raw.authors, 200) || undefined;

  const publishedParsed = parseOptionalPublishedAt(raw.publishedAt);
  if (!publishedParsed.valid) {
    errors.push(`${fieldPrefix}.publishedAt 必须为合法 ISO 日期或时间字符串`);
    return null;
  }

  let tags: string[] = [];
  if (raw.tags !== undefined && raw.tags !== null) {
    if (!Array.isArray(raw.tags)) {
      errors.push(`${fieldPrefix}.tags 必须为字符串数组`);
      return null;
    }
    const seenTags = new Set<string>();
    for (const rawTag of raw.tags) {
      if (typeof rawTag !== "string") continue;
      const cleaned = rawTag.trim().slice(0, 32);
      if (!cleaned) continue;
      const key = cleaned.toLowerCase();
      if (!seenTags.has(key)) {
        seenTags.add(key);
        tags.push(cleaned);
      }
      if (tags.length >= MAX_READING_TAGS) break;
    }
  }

  const rawUrl = asTrimmedString(raw.url, 1000);
  const safeUrl = sanitizeHttpsUrl(rawUrl);
  if (!safeUrl) {
    errors.push(`${fieldPrefix}.url 必须是合法的 https:// 链接`);
    return null;
  }

  const item: ReadingItem = {
    id,
    type,
    domain,
    title,
    titleZh,
    summaryZh,
    whyReadZh,
    sourceName,
    authors,
    publishedAt: publishedParsed.publishedAt,
    publishedAtShanghai: publishedParsed.publishedAtShanghai,
    tags,
    url: safeUrl,
  };

  if (topicZh !== undefined) item.topicZh = topicZh;
  if (hfUpvotes !== undefined) item.hfUpvotes = hfUpvotes;
  if (hfUrl !== undefined) item.hfUrl = hfUrl;

  return item;
}

export function validateAndNormalizeReadingPayload(
  input: unknown,
): ReadingValidationResult {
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

  const source =
    asTrimmedString(input.source, 80) || "grok-bot-daily-reading";
  const digestSummaryZh =
    asTrimmedString(input.digestSummaryZh, 600) || undefined;

  if (!Array.isArray(input.items)) {
    errors.push("items 必须为数组");
  } else if (input.items.length === 0) {
    errors.push("items 不能为空，至少需提供 1 条真实论文或博客");
  } else if (input.items.length > MAX_READING_ITEMS) {
    errors.push(`items 最多允许 ${MAX_READING_ITEMS} 条`);
  }

  const items: ReadingItem[] = [];
  const seenIds = new Set<string>();
  if (Array.isArray(input.items)) {
    for (let i = 0; i < input.items.length; i++) {
      const parsed = parseReadingItem(input.items[i], `items[${i}]`, errors);
      if (parsed && !seenIds.has(parsed.id)) {
        seenIds.add(parsed.id);
        items.push(parsed);
      }
    }
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  const counts: ReadingDigestCounts = {
    total: items.length,
    paper: items.filter((item) => item.type === "paper").length,
    blog: items.filter((item) => item.type === "blog").length,
    llmRl: items.filter((item) => item.domain === "llm-rl").length,
    webDev: items.filter((item) => item.domain === "web-dev").length,
  };

  return {
    ok: true,
    fetchedAtIso: safeFetchedAtIso,
    source,
    digestSummaryZh,
    counts,
    payload: {
      source,
      digestSummaryZh,
      items,
    },
  };
}
