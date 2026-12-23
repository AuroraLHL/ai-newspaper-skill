"use client";

import { useMemo, useState } from "react";
import {
  ArrowUpRight,
  Clock,
  GitFork,
  Radio,
  RefreshCw,
  Search,
  Star,
  TrendingUp,
} from "lucide-react";
import { formatCompactNumber } from "@/lib/time";
import type { GithubTrendingBoard } from "@/lib/types";

interface GithubTrendingViewProps {
  board: GithubTrendingBoard;
  onReload: () => void;
  isRefreshing: boolean;
}

type PeriodKey = "daily" | "weekly";

const LANGUAGE_DOT_COLORS: Record<string, string> = {
  Python: "#3572A5",
  TypeScript: "#3178C6",
  JavaScript: "#F1E05A",
  Rust: "#DEA584",
  Go: "#00ADD8",
  "C++": "#F34B7D",
  C: "#555555",
  Java: "#B07219",
  Swift: "#F05138",
  Kotlin: "#A97BFF",
  Shell: "#89E051",
  HTML: "#E34C26",
  CSS: "#563D7C",
  Vue: "#41B883",
  Jupyter: "#DA5B0B",
  "Jupyter Notebook": "#DA5B0B",
};

function getRankTextClass(rank: number): string {
  if (rank === 1) return "text-amber-600 font-bold";
  if (rank === 2) return "text-slate-600 font-bold";
  if (rank === 3) return "text-orange-600 font-bold";
  return "text-gray-400 font-medium";
}

export function GithubTrendingView({
  board,
  onReload,
  isRefreshing,
}: GithubTrendingViewProps) {
  const defaultPeriod: PeriodKey =
    board.daily.length > 0 || board.weekly.length === 0 ? "daily" : "weekly";
  const [period, setPeriod] = useState<PeriodKey>(defaultPeriod);
  const [searchTerm, setSearchTerm] = useState("");

  const activeRepos = period === "daily" ? board.daily : board.weekly;
  const gainedLabel = period === "daily" ? "今日新增" : "本周新增";

  const filteredRepos = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return activeRepos;
    return activeRepos.filter(
      (repo) =>
        repo.fullName.toLowerCase().includes(q) ||
        repo.summaryZh.toLowerCase().includes(q) ||
        (repo.language?.toLowerCase().includes(q) ?? false),
    );
  }, [activeRepos, searchTerm]);

  if (
    board.status === "waiting" ||
    (board.daily.length === 0 && board.weekly.length === 0)
  ) {
    return (
      <div className="space-y-4">
        <div className="border-y border-gray-200/80 bg-white px-4 py-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
              <Radio className="h-4 w-4" />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-bold text-gray-900">
                  等待首次「GitHub 热门项目」榜单推送
                </h2>
                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-700">
                  每日 + 每周 · 独立持久化
                </span>
              </div>

              <p className="mt-1.5 text-xs leading-relaxed text-gray-600">
                当前独立快照表{" "}
                <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[11px] text-slate-800">
                  github_snapshots
                </code>{" "}
                尚未收到推送数据。Grok Bot 定时任务抓取 GitHub Trending（每日 / 每周）并生成中文简介后，通过{" "}
                <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[11px] text-slate-800">
                  POST /api/ingest/github
                </code>{" "}
                独立入库，与 X 热帖及论文博客完全解耦、互不覆盖，绝不展示模拟数据。
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onReload}
                  disabled={isRefreshing}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-gray-900 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-gray-800 disabled:opacity-50"
                >
                  <RefreshCw
                    className={`h-3 w-3 ${isRefreshing ? "animate-spin" : ""}`}
                  />
                  {isRefreshing ? "正在检查…" : "检查最新榜单"}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Compact Telemetry Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200/80 pb-2 text-xs">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 tabular-nums">
          <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-700">
            <GitFork className="h-3 w-3" />
            GitHub Trending
          </span>
          <span className="inline-flex items-center gap-1 text-[11px] text-gray-600">
            <Clock className="h-3 w-3 text-gray-400" />
            最新推送：
            <strong className="font-semibold text-gray-900">
              {board.fetchedAtShanghai}
            </strong>
            <span className="text-gray-400">(UTC+8)</span>
          </span>
        </div>

        <div className="flex items-center gap-2 text-[11px] text-gray-500 tabular-nums">
          <span>每日 {board.counts.daily}</span>
          <span>·</span>
          <span>每周 {board.counts.weekly}</span>
        </div>
      </div>

      {/* Period Switcher + Quick Filter */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div
          className="inline-flex w-fit items-center gap-1 rounded-lg border border-gray-200/90 bg-white p-0.5"
          role="tablist"
          aria-label="GitHub 热门周期切换"
        >
          <button
            type="button"
            role="tab"
            aria-selected={period === "daily"}
            onClick={() => setPeriod("daily")}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium transition-colors ${
              period === "daily"
                ? "bg-gray-900 text-white"
                : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
            }`}
          >
            每日
            <span
              className={`text-[11px] tabular-nums ${
                period === "daily" ? "text-white/80" : "text-gray-400"
              }`}
            >
              {board.counts.daily}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={period === "weekly"}
            onClick={() => setPeriod("weekly")}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium transition-colors ${
              period === "weekly"
                ? "bg-gray-900 text-white"
                : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
            }`}
          >
            每周
            <span
              className={`text-[11px] tabular-nums ${
                period === "weekly" ? "text-white/80" : "text-gray-400"
              }`}
            >
              {board.counts.weekly}
            </span>
          </button>
        </div>

        <div className="relative w-full sm:w-52">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="筛选仓库、语言或简介…"
            className="w-full rounded-lg border border-gray-200 bg-white py-1 pl-7 pr-2.5 text-xs text-gray-800 placeholder:text-gray-400 focus:border-blue-400 focus:outline-none"
          />
        </div>
      </div>

      {/* Compact Flat Hairline-Divided Repository List */}
      {activeRepos.length === 0 ? (
        <div className="border-y border-gray-200/80 bg-white px-4 py-8 text-center text-xs text-gray-500">
          本期暂未推送{period === "daily" ? "每日" : "每周"}热门项目，可切换查看
          {period === "daily" ? "每周" : "每日"}榜单。
        </div>
      ) : filteredRepos.length === 0 ? (
        <div className="border-y border-gray-200/80 bg-white px-4 py-8 text-center text-xs text-gray-500">
          当前搜索条件下暂无匹配的 GitHub 项目，可清空搜索词查看全部。
        </div>
      ) : (
        <div className="divide-y divide-gray-200/80 border-y border-gray-200/80 bg-white">
          {filteredRepos.map((repo, idx) => {
            const displayRank = searchTerm.trim() ? idx + 1 : repo.rank;
            const dotColor = repo.language
              ? LANGUAGE_DOT_COLORS[repo.language] ?? "#64748b"
              : null;

            return (
              <article
                key={`${period}-${repo.fullName}`}
                className="group px-3 py-2.5 transition-colors hover:bg-slate-50/75 sm:px-4"
              >
                <div className="flex items-start gap-2.5 sm:gap-3">
                  <div
                    className={`w-5 shrink-0 pt-0.5 text-right text-xs tabular-nums ${getRankTextClass(displayRank)}`}
                    aria-label={`排名第 ${displayRank}`}
                  >
                    {displayRank}
                  </div>

                  <div className="min-w-0 flex-1">
                    {/* Top Row: Repo Link + Optional Language + Stars & Gained Stars */}
                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                      <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
                        <a
                          href={repo.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-w-0 items-center gap-1 break-all font-mono text-[13px] font-semibold text-gray-900 transition-colors hover:text-blue-700 sm:text-[13.5px]"
                        >
                          <span className="truncate">{repo.fullName}</span>
                          <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-gray-400 transition-colors group-hover:text-blue-600" />
                        </a>

                        {repo.language && (
                          <span className="inline-flex items-center gap-1 rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-medium leading-none text-gray-600">
                            {dotColor && (
                              <span
                                className="h-1.5 w-1.5 rounded-full"
                                style={{ backgroundColor: dotColor }}
                              />
                            )}
                            {repo.language}
                          </span>
                        )}
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] tabular-nums">
                        <span
                          className="inline-flex items-center gap-1 text-gray-600"
                          title={`总 Star：${repo.stars.toLocaleString("zh-CN")}`}
                        >
                          <Star className="h-3 w-3 fill-amber-400 text-amber-500" />
                          <span className="font-semibold text-gray-800">
                            {formatCompactNumber(repo.stars)}
                          </span>
                        </span>

                        <span
                          className="inline-flex items-center gap-0.5 rounded bg-emerald-50 px-1.5 py-0.5 text-[10.5px] font-semibold leading-none text-emerald-700"
                          title={`${gainedLabel}：+${repo.starsGained.toLocaleString("zh-CN")} star`}
                        >
                          <TrendingUp className="h-2.5 w-2.5" />
                          {gainedLabel} +{formatCompactNumber(repo.starsGained)}
                        </span>
                      </div>
                    </div>

                    {/* Brief Chinese Intro */}
                    <p className="mt-1 text-xs leading-[1.45] text-gray-700">
                      {repo.summaryZh}
                    </p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Compact Recent Archive Dates */}
      {board.history.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 px-1 text-[11px] text-gray-400 tabular-nums">
          <span className="font-medium text-gray-500">近期归档：</span>
          {board.history.map((entry, idx) => (
            <span
              key={entry.id}
              className={idx === 0 ? "font-medium text-slate-700" : ""}
              title={entry.fetchedAtShanghai}
            >
              {entry.dateShanghai}(日{entry.dailyCount}/周{entry.weeklyCount})
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
