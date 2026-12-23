import type {
  GithubSnapshotPayload,
  GithubTrendingCounts,
  GithubTrendingRepo,
} from "./types";

export const MAX_GITHUB_BODY_BYTES = 512 * 1024;
const MAX_REPOS_PER_PERIOD = 50;

const ALLOWED_GITHUB_HOSTS = new Set(["github.com", "www.github.com"]);
const GITHUB_OWNER_REGEX = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/;
const GITHUB_REPO_REGEX = /^[A-Za-z0-9._-]{1,100}$/;
const RESERVED_GITHUB_PATHS = new Set([
  "about",
  "explore",
  "features",
  "issues",
  "login",
  "marketplace",
  "notifications",
  "orgs",
  "pricing",
  "pulls",
  "search",
  "security",
  "settings",
  "sponsors",
  "topics",
  "trending",
]);

export type GithubValidationResult =
  | {
      ok: true;
      fetchedAtIso: string;
      source: string;
      counts: GithubTrendingCounts;
      payload: GithubSnapshotPayload;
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

export function parseGithubRepoUrl(
  rawUrl: string,
): { owner: string; repo: string; fullName: string; url: string } | null {
  if (!rawUrl || /[\s\u0000-\u001F\u007F]/.test(rawUrl)) {
    return null;
  }
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:") return null;
    if (!ALLOWED_GITHUB_HOSTS.has(parsed.hostname.toLowerCase())) return null;
    if (parsed.username || parsed.password) return null;
    if (parsed.search || parsed.hash) return null;

    const segments = parsed.pathname.replace(/\/+$/, "").split("/").filter(Boolean);
    if (segments.length !== 2) return null;

    const [owner, rawRepo] = segments;
    const repo = rawRepo.endsWith(".git") ? rawRepo.slice(0, -4) : rawRepo;
    if (
      !GITHUB_OWNER_REGEX.test(owner) ||
      !GITHUB_REPO_REGEX.test(repo) ||
      repo === "." ||
      repo === ".." ||
      RESERVED_GITHUB_PATHS.has(owner.toLowerCase())
    ) {
      return null;
    }

    const fullName = `${owner}/${repo}`;
    return {
      owner,
      repo,
      fullName,
      url: `https://github.com/${fullName}`,
    };
  } catch {
    return null;
  }
}

function parseRequiredNonNegativeInt(
  value: unknown,
  fieldPath: string,
  errors: string[],
): number | null {
  if (
    typeof value !== "number" ||
    !Number.isInteger(value) ||
    value < 0
  ) {
    errors.push(`${fieldPath} 必须为非负整数`);
    return null;
  }
  return value;
}

function parseGithubRepoItem(
  raw: unknown,
  index: number,
  fieldPrefix: string,
  errors: string[],
): GithubTrendingRepo | null {
  if (!isPlainObject(raw)) {
    errors.push(`${fieldPrefix} 必须为对象`);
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

  const rawUrl = asTrimmedString(raw.url, 300);
  const parsedUrl = parseGithubRepoUrl(rawUrl);
  if (!parsedUrl) {
    errors.push(
      `${fieldPrefix}.url 必须是合法的 https://github.com/<owner>/<repo> 仓库链接`,
    );
    return null;
  }

  const rawFullName = asTrimmedString(raw.fullName, 160);
  let fullName = parsedUrl.fullName;
  if (rawFullName) {
    const parts = rawFullName.split("/");
    if (
      parts.length !== 2 ||
      !GITHUB_OWNER_REGEX.test(parts[0]) ||
      !GITHUB_REPO_REGEX.test(parts[1])
    ) {
      errors.push(`${fieldPrefix}.fullName 必须为合法的 owner/repo 格式`);
      return null;
    }
    if (rawFullName.toLowerCase() !== parsedUrl.fullName.toLowerCase()) {
      errors.push(`${fieldPrefix}.fullName 与 url 中的仓库名不一致`);
      return null;
    }
    fullName = rawFullName;
  }

  const stars = parseRequiredNonNegativeInt(
    raw.stars,
    `${fieldPrefix}.stars`,
    errors,
  );
  const starsGained = parseRequiredNonNegativeInt(
    raw.starsGained,
    `${fieldPrefix}.starsGained`,
    errors,
  );

  const summaryZh = asTrimmedString(raw.summaryZh, 600);
  if (!summaryZh) {
    errors.push(`${fieldPrefix}.summaryZh 为必填中文简介`);
  }

  let language: string | undefined;
  if (raw.language !== undefined && raw.language !== null && raw.language !== "") {
    if (typeof raw.language !== "string") {
      errors.push(`${fieldPrefix}.language 必须为字符串`);
      return null;
    }
    language = raw.language.trim().slice(0, 40) || undefined;
  }

  if (stars === null || starsGained === null || !summaryZh) {
    return null;
  }

  return {
    rank,
    fullName,
    url: parsedUrl.url,
    stars,
    starsGained,
    language,
    summaryZh,
  };
}

function parseRepoList(
  rawList: unknown,
  fieldName: "daily" | "weekly",
  errors: string[],
): GithubTrendingRepo[] {
  if (rawList === undefined || rawList === null) {
    return [];
  }
  if (!Array.isArray(rawList)) {
    errors.push(`${fieldName} 必须为数组`);
    return [];
  }
  if (rawList.length > MAX_REPOS_PER_PERIOD) {
    errors.push(`${fieldName} 最多允许 ${MAX_REPOS_PER_PERIOD} 条项目`);
    return [];
  }

  const result: GithubTrendingRepo[] = [];
  const seen = new Set<string>();
  for (let i = 0; i < rawList.length; i++) {
    const parsed = parseGithubRepoItem(
      rawList[i],
      i,
      `${fieldName}[${i}]`,
      errors,
    );
    if (parsed) {
      const key = parsed.fullName.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        result.push(parsed);
      }
    }
  }
  // Preserve caller's given order.
  return result;
}

export function validateAndNormalizeGithubPayload(
  input: unknown,
): GithubValidationResult {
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
    asTrimmedString(input.source, 80) || "grok-bot-github-trending";

  const daily = parseRepoList(input.daily, "daily", errors);
  const weekly = parseRepoList(input.weekly, "weekly", errors);

  if (daily.length === 0 && weekly.length === 0) {
    errors.push("daily 与 weekly 不能同时为空，至少需提供 1 个真实 GitHub 仓库");
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    fetchedAtIso: safeFetchedAtIso,
    source,
    counts: {
      daily: daily.length,
      weekly: weekly.length,
    },
    payload: {
      source,
      daily,
      weekly,
    },
  };
}
