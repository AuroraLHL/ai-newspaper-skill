export interface PostMetrics {
  likes: number;
  reposts: number;
  quotes: number;
  replies: number;
  views: number;
}

export type PostCategory = "official" | "research" | "broader_ai";

export interface RawXPost {
  id: string;
  text: string;
  createdAt: string;
  lang?: string;
  authorId: string;
  authorName: string;
  authorHandle: string;
  authorAvatarUrl?: string;
  authorVerified: boolean;
  authorFollowers?: number;
  metrics: PostMetrics;
  sourceBucket: "llm_core" | "research_methods" | "broader_ai" | "official_labs";
}

export interface RankedPost {
  id: string;
  rank: number;
  url: string;
  authorName: string;
  authorHandle: string;
  authorAvatarUrl?: string;
  authorVerified: boolean;
  authorFollowers?: number;
  createdAt: string;
  createdAtShanghai: string;
  text: string;
  summaryZh: string;
  summarySource: "grok-bot" | "rule";
  lang?: string;
  category: PostCategory;
  companyId?: string;
  companyName?: string;
  isUnofficialResearchPick: boolean;
  topicTags: string[];
  metrics: PostMetrics;
  compositeScore: number;
}

export interface CompanyOfficialUpdate {
  companyId: string;
  companyName: string;
  companyNameZh: string;
  accentColor: string;
  handles: string[];
  digestSummaryZh: string;
  totalEngagement: number;
  posts: RankedPost[];
}

export interface XTodayNewsItem {
  id: string;
  title: string;
  titleZh: string;
  summaryZh: string;
  category: string;
  topics: string[];
  updatedAt?: string;
  updatedAtShanghai?: string;
  url: string;
}

export interface XTrendingTopic {
  rank: number;
  name: string;
  tweetCount: number | null;
  location: string;
  url: string;
}

export type ReadingItemType = "paper" | "blog";
export type ReadingDomain = "llm-rl" | "web-dev";

export interface ReadingItem {
  id: string;
  type: ReadingItemType;
  domain: ReadingDomain;
  title: string;
  titleZh: string;
  summaryZh: string;
  whyReadZh?: string;
  topicZh?: string;
  hfUpvotes?: number;
  hfUrl?: string;
  sourceName: string;
  authors?: string;
  publishedAt?: string;
  publishedAtShanghai?: string;
  tags: string[];
  url: string;
}

export interface ReadingHistoryItem {
  id: number;
  fetchedAt: string;
  fetchedAtShanghai: string;
  dateShanghai: string;
  itemCount: number;
  paperCount: number;
  blogCount: number;
  llmRlCount: number;
  webDevCount: number;
  digestSummaryZh?: string;
}

export interface ReadingSnapshotPayload {
  source: string;
  digestSummaryZh?: string;
  items: ReadingItem[];
}

export interface ReadingDigestCounts {
  total: number;
  paper: number;
  blog: number;
  llmRl: number;
  webDev: number;
}

export interface ReadingDigest {
  id: number | null;
  status: "live" | "waiting";
  fetchedAt: string | null;
  fetchedAtShanghai: string;
  source: string;
  digestSummaryZh: string | null;
  items: ReadingItem[];
  counts: ReadingDigestCounts;
  history: ReadingHistoryItem[];
}

export interface GithubTrendingRepo {
  rank: number;
  fullName: string;
  url: string;
  stars: number;
  starsGained: number;
  language?: string;
  summaryZh: string;
}

export interface GithubHistoryItem {
  id: number;
  fetchedAt: string;
  fetchedAtShanghai: string;
  dateShanghai: string;
  dailyCount: number;
  weeklyCount: number;
}

export interface GithubSnapshotPayload {
  source: string;
  daily: GithubTrendingRepo[];
  weekly: GithubTrendingRepo[];
}

export interface GithubTrendingCounts {
  daily: number;
  weekly: number;
}

export interface GithubTrendingBoard {
  id: number | null;
  status: "live" | "waiting";
  fetchedAt: string | null;
  fetchedAtShanghai: string;
  source: string;
  daily: GithubTrendingRepo[];
  weekly: GithubTrendingRepo[];
  counts: GithubTrendingCounts;
  history: GithubHistoryItem[];
}

export type SnapshotStatus = "live" | "waiting" | "error";

export interface SnapshotDiagnostics {
  source: string;
  retrievedTotal: number;
  afterFilterTotal: number;
  droppedNoiseCount: number;
  droppedOffTopicCount: number;
  officialCompaniesChecked: number;
  officialCompaniesWithPosts: number;
  skippedCompanies: string[];
  windowHoursOverall: number;
  windowHoursOfficial: number;
  retrievalNote?: string;
}

export interface SnapshotHistoryItem {
  id: number;
  fetchedAt: string;
  fetchedAtShanghai: string;
  status: SnapshotStatus;
  retrievedCount: number;
  filteredCount: number;
}

export interface RankingSnapshotPayload {
  overallPosts: RankedPost[];
  officialUpdates: CompanyOfficialUpdate[];
  xTodayNews: XTodayNewsItem[];
  xTrendingTopics: XTrendingTopic[];
  diagnostics: SnapshotDiagnostics;
}

export interface RankingSnapshot extends RankingSnapshotPayload {
  id: number | null;
  status: SnapshotStatus;
  reason: string | null;
  errorMessage: string | null;
  fetchedAt: string | null;
  fetchedAtShanghai: string;
  nextRefreshAt: string | null;
  nextRefreshAtShanghai: string;
  refreshIntervalMinutes: number;
  isOverdue: boolean;
  aiSummarized: boolean;
  history: SnapshotHistoryItem[];
  readingDigest: ReadingDigest;
  githubTrending: GithubTrendingBoard;
}
