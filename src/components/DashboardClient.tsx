"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowUpDown,
  BookOpen,
  Building2,
  Clock,
  Flame,
  GitFork,
  Globe,
  Info,
  RefreshCw,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import { formatCountdownZh } from "@/lib/time";
import type { PostCategory, RankingSnapshot } from "@/lib/types";
import { GithubTrendingView } from "./GithubTrendingView";
import { OfficialUpdatesView } from "./OfficialUpdatesView";
import { PostCard } from "./PostCard";
import { ReadingDigestView } from "./ReadingDigestView";
import { ScopeModal } from "./ScopeModal";
import { WaitingState } from "./WaitingState";
import { XTodayView } from "./XTodayView";

interface DashboardClientProps {
  initialSnapshot: RankingSnapshot;
}

type TabKey = "overall" | "official" | "x_today" | "reading" | "github";
type CategoryFilter = "all" | PostCategory;
type SortKey = "score" | "likes" | "amplification" | "views" | "latest";

export function DashboardClient({ initialSnapshot }: DashboardClientProps) {
  const [snapshot, setSnapshot] = useState<RankingSnapshot>(initialSnapshot);
  const [activeTab, setActiveTab] = useState<TabKey>("overall");
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("all");
  const [sortBy, setSortBy] = useState<SortKey>("score");
  const [searchTerm, setSearchTerm] = useState("");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [notice, setNotice] = useState<{
    type: "info" | "warn";
    text: string;
  } | null>(null);
  const [scopeOpen, setScopeOpen] = useState(false);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const lastAutoPollRef = useRef<number>(0);

  const pollLatestSnapshot = useCallback(async (isAuto: boolean) => {
    setIsRefreshing(true);
    try {
      const response = await fetch("/api/rankings", {
        method: "GET",
        cache: "no-store",
      });
      if (!response.ok) {
        if (!isAuto) {
          setNotice({ type: "warn", text: "读取最新榜单失败，请稍后重试。" });
        }
        return;
      }
      const next = (await response.json()) as RankingSnapshot;
      setSnapshot((prev) => {
        if (isAuto && next.status === "live" && next.id !== prev.id) {
          setNotice({
            type: "info",
            text: `已自动加载新一期推送榜单（更新时间：${next.fetchedAtShanghai} 北京时间）`,
          });
        } else if (
          isAuto &&
          next.readingDigest.status === "live" &&
          next.readingDigest.id !== prev.readingDigest.id
        ) {
          setNotice({
            type: "info",
            text: `已自动加载新一期论文与博客精选（更新时间：${next.readingDigest.fetchedAtShanghai} 北京时间）`,
          });
        } else if (
          isAuto &&
          next.githubTrending.status === "live" &&
          next.githubTrending.id !== prev.githubTrending.id
        ) {
          setNotice({
            type: "info",
            text: `已自动加载新一期 GitHub 热门项目（更新时间：${next.githubTrending.fetchedAtShanghai} 北京时间）`,
          });
        }
        return next;
      });
    } catch {
      if (!isAuto) {
        setNotice({ type: "warn", text: "网络连接异常，暂时无法刷新数据。" });
      }
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  const handleManualReload = useCallback(async () => {
    setIsRefreshing(true);
    setNotice(null);
    const prevId = snapshot.id;
    const prevReadingId = snapshot.readingDigest.id;
    const prevGithubId = snapshot.githubTrending.id;
    try {
      const response = await fetch("/api/refresh", {
        method: "POST",
        cache: "no-store",
      });
      const body = (await response.json().catch(() => null)) as
        | RankingSnapshot
        | { message?: string }
        | null;

      if (!response.ok || !body || !("status" in body)) {
        setNotice({
          type: "warn",
          text:
            (body && "message" in body && body.message) ||
            "刷新失败，请稍后重试。",
        });
        return;
      }

      setSnapshot(body);
      if (body.id !== prevId && body.status === "live") {
        setNotice({
          type: "info",
          text: `已加载最新推送榜单（${body.fetchedAtShanghai} 北京时间，共检索 ${body.diagnostics.retrievedTotal} 条候选帖）。`,
        });
      } else if (
        body.readingDigest.id !== prevReadingId &&
        body.readingDigest.status === "live"
      ) {
        setNotice({
          type: "info",
          text: `已加载最新一期论文与博客精选（${body.readingDigest.fetchedAtShanghai} 北京时间，共 ${body.readingDigest.items.length} 篇）。`,
        });
      } else if (
        body.githubTrending.id !== prevGithubId &&
        body.githubTrending.status === "live"
      ) {
        setNotice({
          type: "info",
          text: `已加载最新一期 GitHub 热门项目（${body.githubTrending.fetchedAtShanghai} 北京时间，每日 ${body.githubTrending.counts.daily} / 每周 ${body.githubTrending.counts.weekly}）。`,
        });
      } else if (
        body.status === "waiting" &&
        body.readingDigest.status === "waiting" &&
        body.githubTrending.status === "waiting"
      ) {
        setNotice({
          type: "info",
          text: "已重新检查数据库，当前尚未收到 Grok Bot 的首次数据推送。",
        });
      } else if (activeTab === "reading" && body.readingDigest.status === "live") {
        setNotice({
          type: "info",
          text: `当前已是最新一期论文与博客精选（更新于 ${body.readingDigest.fetchedAtShanghai} 北京时间）。`,
        });
      } else if (activeTab === "github" && body.githubTrending.status === "live") {
        setNotice({
          type: "info",
          text: `当前已是最新一期 GitHub 热门项目（更新于 ${body.githubTrending.fetchedAtShanghai} 北京时间）。`,
        });
      } else if (body.status === "live") {
        setNotice({
          type: "info",
          text: `当前已是最新持久化榜单（更新于 ${body.fetchedAtShanghai} 北京时间）。`,
        });
      } else {
        setNotice({
          type: "info",
          text: "已重新检查数据库，当前栏目仍在等待首次推送。",
        });
      }
    } catch {
      setNotice({ type: "warn", text: "请求超时或网络异常，请稍后重试。" });
    } finally {
      setIsRefreshing(false);
    }
  }, [
    snapshot.id,
    snapshot.readingDigest.id,
    snapshot.githubTrending.id,
    activeTab,
  ]);

  // Live 1s countdown + automatic polling when hourly push is due or waiting for first push.
  useEffect(() => {
    const timer = window.setInterval(() => {
      const current = Date.now();
      setNowMs(current);

      if (document.visibilityState !== "visible") return;

      if (snapshot.status === "waiting") {
        if (current - lastAutoPollRef.current >= 60_000) {
          lastAutoPollRef.current = current;
          void pollLatestSnapshot(true);
        }
        return;
      }

      if (snapshot.nextRefreshAt) {
        const targetMs = new Date(snapshot.nextRefreshAt).getTime();
        if (
          !Number.isNaN(targetMs) &&
          current >= targetMs &&
          current - lastAutoPollRef.current >= 60_000
        ) {
          lastAutoPollRef.current = current;
          void pollLatestSnapshot(true);
        }
      }
    }, 1000);

    return () => window.clearInterval(timer);
  }, [snapshot.status, snapshot.nextRefreshAt, pollLatestSnapshot]);

  // Re-check immediately when the user switches back to this browser tab.
  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.visibilityState !== "visible") return;
      const current = Date.now();
      setNowMs(current);
      if (current - lastAutoPollRef.current < 30_000) return;

      const due =
        snapshot.status === "waiting" ||
        (snapshot.nextRefreshAt !== null &&
          current >= new Date(snapshot.nextRefreshAt).getTime());
      if (due) {
        lastAutoPollRef.current = current;
        void pollLatestSnapshot(true);
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () =>
      document.removeEventListener("visibilitychange", onVisibilityChange);
  }, [snapshot.status, snapshot.nextRefreshAt, pollLatestSnapshot]);

  const hasLiveContent =
    snapshot.status === "live" &&
    (snapshot.overallPosts.length > 0 ||
      snapshot.officialUpdates.length > 0 ||
      snapshot.xTodayNews.length > 0 ||
      snapshot.xTrendingTopics.length > 0);

  const xTodayTotalCount =
    snapshot.xTodayNews.length + snapshot.xTrendingTopics.length;
  const readingItemCount = snapshot.readingDigest.items.length;
  const githubBadgeCount =
    snapshot.githubTrending.counts.daily > 0
      ? snapshot.githubTrending.counts.daily
      : snapshot.githubTrending.counts.weekly;

  const categoryCounts = useMemo(() => {
    const counts = { all: 0, official: 0, research: 0, broader_ai: 0 };
    for (const p of snapshot.overallPosts) {
      counts.all += 1;
      counts[p.category] += 1;
    }
    return counts;
  }, [snapshot.overallPosts]);

  const filteredOverallPosts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const list = snapshot.overallPosts.filter((post) => {
      if (categoryFilter !== "all" && post.category !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        post.summaryZh.toLowerCase().includes(q) ||
        post.text.toLowerCase().includes(q) ||
        post.authorName.toLowerCase().includes(q) ||
        post.authorHandle.toLowerCase().includes(q) ||
        post.topicTags.some((t) => t.toLowerCase().includes(q))
      );
    });

    return [...list].sort((a, b) => {
      switch (sortBy) {
        case "likes":
          return b.metrics.likes - a.metrics.likes;
        case "amplification":
          return (
            b.metrics.reposts +
            b.metrics.quotes -
            (a.metrics.reposts + a.metrics.quotes)
          );
        case "views":
          return b.metrics.views - a.metrics.views;
        case "latest":
          return (
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
        case "score":
        default:
          return b.compositeScore - a.compositeScore;
      }
    });
  }, [snapshot.overallPosts, categoryFilter, searchTerm, sortBy]);

  const statusPill = useMemo(() => {
    if (snapshot.status === "live") {
      if (snapshot.isOverdue) {
        return {
          dot: "bg-amber-500",
          badge: "bg-amber-50 text-amber-800 border-amber-200",
          label: "实时快照 · 距上次整点推送已超 1 小时",
        };
      }
      return {
        dot: "bg-emerald-500 animate-pulse",
        badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
        label: "Grok Bot 实时推送 · 每小时更新",
      };
    }
    return {
      dot: "bg-blue-500 animate-pulse",
      badge: "bg-blue-50 text-blue-700 border-blue-200",
      label: "等待 Grok Bot 首次整点推送",
    };
  }, [snapshot.status, snapshot.isOverdue]);

  return (
    <div className="min-h-screen pb-12">
      {/* Sticky Header */}
      <header className="sticky top-0 z-30 border-b border-gray-200/90 bg-white/95 backdrop-blur-md">
        <div className="mx-auto max-w-5xl px-3 py-2.5 sm:px-5">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-gray-900 text-xs font-bold text-white">
                  X
                </span>
                <h1 className="text-base font-bold tracking-tight text-gray-900 sm:text-[17px]">
                  AI 与大模型实时热榜
                </h1>
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${statusPill.badge}`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${statusPill.dot}`}
                  />
                  {statusPill.label}
                </span>
              </div>
              <p className="mt-0.5 text-[11.5px] text-gray-500">
                全站 AI 热帖 · 7 大模型厂商官方动态 · X 今日热门 · 论文与博客 · GitHub 热门项目
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setScopeOpen(true)}
                className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-700 transition-colors hover:border-gray-300 hover:bg-gray-50"
              >
                <Info className="h-3.5 w-3.5 text-gray-500" />
                说明
              </button>
              <button
                type="button"
                onClick={handleManualReload}
                disabled={isRefreshing}
                className="inline-flex items-center gap-1 rounded-lg bg-gray-900 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-gray-800 disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin" : ""}`}
                />
                {isRefreshing ? "刷新中…" : "刷新"}
              </button>
            </div>
          </div>

          {/* Beijing Time (Asia/Shanghai) Update Telemetry Bar */}
          <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-gray-100 pt-2 text-[11px] text-gray-600">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 tabular-nums">
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3 w-3 text-gray-400" />
                <span className="text-gray-500">最近更新：</span>
                <strong className="font-semibold text-gray-900">
                  {snapshot.fetchedAtShanghai}
                </strong>
                {snapshot.fetchedAt && (
                  <span className="text-gray-400">(UTC+8)</span>
                )}
              </span>
              <span className="hidden text-gray-300 sm:inline">|</span>
              {snapshot.nextRefreshAt ? (
                <span className="inline-flex items-center gap-1">
                  <span className="text-gray-500">下次更新：</span>
                  <strong className="font-medium text-blue-700">
                    {formatCountdownZh(snapshot.nextRefreshAt, nowMs)}
                  </strong>
                  <span className="text-gray-400">
                    ({snapshot.nextRefreshAtShanghai.slice(11)})
                  </span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1">
                  <span className="text-gray-500">频率：</span>
                  <strong className="font-medium text-blue-700">
                    每 {snapshot.refreshIntervalMinutes} 分钟推送
                  </strong>
                </span>
              )}
            </div>

            {hasLiveContent && (
              <div className="flex items-center gap-2 text-[11px] text-gray-400 tabular-nums">
                <span>检索 {snapshot.diagnostics.retrievedTotal}</span>
                <span>·</span>
                <span>入选 {snapshot.diagnostics.afterFilterTotal}</span>
                <span className="hidden sm:inline">·</span>
                <span className="hidden sm:inline">
                  {snapshot.diagnostics.source}
                </span>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-3 pt-3.5 sm:px-5">
        {/* Notice Toast */}
        {notice && (
          <div
            className={`mb-3 flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs ${
              notice.type === "warn"
                ? "border-amber-200 bg-amber-50 text-amber-900"
                : "border-blue-200 bg-blue-50 text-blue-900"
            }`}
          >
            <div className="flex items-center gap-1.5">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>{notice.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="shrink-0 font-medium underline-offset-2 hover:underline"
            >
              关闭
            </button>
          </div>
        )}

        {/* Primary View Tabs */}
        <div className="mb-3.5 flex flex-col gap-1.5">
          <div
            className="inline-flex w-fit max-w-full flex-wrap gap-0.5 rounded-xl border border-gray-200/90 bg-white p-0.5"
            role="tablist"
            aria-label="榜单视图切换"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "overall"}
              onClick={() => setActiveTab("overall")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all sm:text-[13px] ${
                activeTab === "overall"
                  ? "bg-gray-900 text-white"
                  : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
              }`}
            >
              <Flame className="h-3.5 w-3.5" />
              综合 AI / 大模型热榜
              {hasLiveContent && (
                <span
                  className={`rounded-full px-1.5 py-0 text-[11px] tabular-nums ${
                    activeTab === "overall"
                      ? "bg-white/20 text-white"
                      : "bg-gray-100 text-gray-600"
                  }`}
                >
                  {snapshot.overallPosts.length}
                </span>
              )}
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "official"}
              onClick={() => setActiveTab("official")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all sm:text-[13px] ${
                activeTab === "official"
                  ? "bg-gray-900 text-white"
                  : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
              }`}
            >
              <Building2 className="h-3.5 w-3.5" />
              大模型厂商官方动态
              {hasLiveContent && (
                <span
                  className={`rounded-full px-1.5 py-0 text-[11px] tabular-nums ${
                    activeTab === "official"
                      ? "bg-white/20 text-white"
                      : "bg-gray-100 text-gray-600"
                  }`}
                >
                  {snapshot.officialUpdates.length}/7
                </span>
              )}
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "x_today"}
              onClick={() => setActiveTab("x_today")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all sm:text-[13px] ${
                activeTab === "x_today"
                  ? "bg-gray-900 text-white"
                  : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
              }`}
            >
              <Globe className="h-3.5 w-3.5" />
              X 今日热门
              {hasLiveContent && xTodayTotalCount > 0 && (
                <span
                  className={`rounded-full px-1.5 py-0 text-[11px] tabular-nums ${
                    activeTab === "x_today"
                      ? "bg-white/20 text-white"
                      : "bg-gray-100 text-gray-600"
                  }`}
                >
                  {xTodayTotalCount}
                </span>
              )}
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "reading"}
              onClick={() => setActiveTab("reading")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all sm:text-[13px] ${
                activeTab === "reading"
                  ? "bg-gray-900 text-white"
                  : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              论文与博客
              {readingItemCount > 0 && (
                <span
                  className={`rounded-full px-1.5 py-0 text-[11px] tabular-nums ${
                    activeTab === "reading"
                      ? "bg-white/20 text-white"
                      : "bg-gray-100 text-gray-600"
                  }`}
                >
                  {readingItemCount}
                </span>
              )}
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "github"}
              onClick={() => setActiveTab("github")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all sm:text-[13px] ${
                activeTab === "github"
                  ? "bg-gray-900 text-white"
                  : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
              }`}
            >
              <GitFork className="h-3.5 w-3.5" />
              GitHub 热门项目
              {githubBadgeCount > 0 && (
                <span
                  className={`rounded-full px-1.5 py-0 text-[11px] tabular-nums ${
                    activeTab === "github"
                      ? "bg-white/20 text-white"
                      : "bg-gray-100 text-gray-600"
                  }`}
                >
                  {githubBadgeCount}
                </span>
              )}
            </button>
          </div>

          <div className="px-0.5 text-[11px] text-gray-500">
            {activeTab === "overall"
              ? `统计窗口：近 ${snapshot.diagnostics.windowHoursOverall} 小时 · 含非官方研究与方法精选`
              : activeTab === "official"
                ? `统计窗口：近 ${snapshot.diagnostics.windowHoursOfficial} 小时 · 覆盖 7 大基座模型厂商（无新帖自动跳过）`
                : activeTab === "x_today"
                  ? "覆盖 X 全站今日焦点事件与全球实时热搜词（不限于 AI）"
                  : activeTab === "reading"
                    ? "每日 11:00 独立推送 · 聚焦 Web-Dev 与 LLM-RL 方向精选论文与工程博客"
                    : "GitHub Trending 每日与每周热门开源项目 · 独立持久化推送"}
          </div>
        </div>

        {/* Main Content */}
        {activeTab === "reading" ? (
          <ReadingDigestView
            digest={snapshot.readingDigest}
            onReload={handleManualReload}
            isRefreshing={isRefreshing}
          />
        ) : activeTab === "github" ? (
          <GithubTrendingView
            board={snapshot.githubTrending}
            onReload={handleManualReload}
            isRefreshing={isRefreshing}
          />
        ) : !hasLiveContent ? (
          <WaitingState
            snapshot={snapshot}
            activeTab={activeTab}
            onReload={handleManualReload}
            isRefreshing={isRefreshing}
          />
        ) : activeTab === "overall" ? (
          <div className="space-y-2.5">
            {/* Compact Post-Retrieval Ranking Caveat */}
            <div className="flex items-start gap-2 rounded-lg bg-slate-100/80 px-3 py-2 text-[11px] leading-snug text-slate-600">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
              <p>
                <span className="font-semibold text-slate-700">检索说明：</span>
                {snapshot.diagnostics.retrievalNote ? (
                  snapshot.diagnostics.retrievalNote
                ) : (
                  <>
                    X 搜索不支持按点赞数直接排序，本榜单针对本次检索返回的{" "}
                    <strong className="font-semibold text-slate-800 tabular-nums">
                      {snapshot.diagnostics.retrievedTotal}
                    </strong>{" "}
                    条候选帖去噪后按综合互动分二次排序，非 X 全站全量排行。
                  </>
                )}
              </p>
            </div>

            {/* Compact Filters & Sorting */}
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-1">
                <SlidersHorizontal className="mr-0.5 h-3 w-3 text-gray-400" />
                {(
                  [
                    { key: "all", label: "全部", count: categoryCounts.all },
                    {
                      key: "official",
                      label: "官方",
                      count: categoryCounts.official,
                    },
                    {
                      key: "research",
                      label: "研究/方法",
                      count: categoryCounts.research,
                    },
                    {
                      key: "broader_ai",
                      label: "泛 AI",
                      count: categoryCounts.broader_ai,
                    },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setCategoryFilter(item.key)}
                    className={`rounded px-2 py-1 text-[11px] font-medium transition-colors ${
                      categoryFilter === item.key
                        ? "bg-blue-50 text-blue-700"
                        : "text-gray-600 hover:bg-gray-100"
                    }`}
                  >
                    {item.label}
                    <span className="ml-1 opacity-65 tabular-nums">
                      {item.count}
                    </span>
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <div className="relative flex-1 sm:w-44 sm:flex-none">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
                  <input
                    type="search"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="筛选关键词或作者…"
                    className="w-full rounded-lg border border-gray-200 bg-white py-1 pl-7 pr-2.5 text-xs text-gray-800 placeholder:text-gray-400 focus:border-blue-400 focus:outline-none"
                  />
                </div>

                <label className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-2 py-1 text-xs text-gray-600">
                  <ArrowUpDown className="h-3 w-3 text-gray-400" />
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortKey)}
                    className="bg-transparent text-xs font-medium text-gray-800 focus:outline-none"
                    aria-label="排序方式"
                  >
                    <option value="score">综合热度</option>
                    <option value="likes">按点赞</option>
                    <option value="amplification">转发+引用</option>
                    <option value="views">按浏览</option>
                    <option value="latest">最新发布</option>
                  </select>
                </label>
              </div>
            </div>

            {filteredOverallPosts.length === 0 ? (
              <div className="border-y border-gray-200/80 bg-white px-4 py-8 text-center text-xs text-gray-500">
                当前筛选条件下暂无匹配帖子，可尝试切换分类或清空搜索词。
              </div>
            ) : (
              <div className="divide-y divide-gray-200/80 border-y border-gray-200/80 bg-white">
                {filteredOverallPosts.map((post, idx) => (
                  <PostCard
                    key={post.id}
                    post={post}
                    displayRank={
                      categoryFilter === "all" &&
                      sortBy === "score" &&
                      !searchTerm
                        ? post.rank
                        : idx + 1
                    }
                  />
                ))}
              </div>
            )}
          </div>
        ) : activeTab === "official" ? (
          <OfficialUpdatesView
            updates={snapshot.officialUpdates}
            skippedCompanies={snapshot.diagnostics.skippedCompanies}
            windowHours={snapshot.diagnostics.windowHoursOfficial}
          />
        ) : (
          <XTodayView
            news={snapshot.xTodayNews}
            trends={snapshot.xTrendingTopics}
          />
        )}
      </main>

      <ScopeModal
        open={scopeOpen}
        onClose={() => setScopeOpen(false)}
        snapshot={snapshot}
      />
    </div>
  );
}
