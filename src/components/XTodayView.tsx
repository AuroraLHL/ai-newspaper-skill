"use client";

import { useMemo, useState } from "react";
import {
  ArrowUpRight,
  Clock,
  Globe,
  Hash,
  Newspaper,
  TrendingUp,
} from "lucide-react";
import { formatCompactNumber } from "@/lib/time";
import type { XTodayNewsItem, XTrendingTopic } from "@/lib/types";

interface XTodayViewProps {
  news: XTodayNewsItem[];
  trends: XTrendingTopic[];
}

const CATEGORY_META: Record<string, { label: string; badgeClass: string }> = {
  Technology: {
    label: "科技",
    badgeClass: "bg-indigo-50 text-indigo-700",
  },
  News: {
    label: "新闻",
    badgeClass: "bg-blue-50 text-blue-700",
  },
  World: {
    label: "国际",
    badgeClass: "bg-sky-50 text-sky-700",
  },
  Business: {
    label: "商业",
    badgeClass: "bg-emerald-50 text-emerald-700",
  },
  Entertainment: {
    label: "娱乐",
    badgeClass: "bg-rose-50 text-rose-700",
  },
  Sports: {
    label: "体育",
    badgeClass: "bg-amber-50 text-amber-700",
  },
  Other: {
    label: "其他",
    badgeClass: "bg-slate-100 text-slate-600",
  },
};

function getCategoryMeta(category: string): {
  label: string;
  badgeClass: string;
} {
  return (
    CATEGORY_META[category] ?? {
      label: category || "热点",
      badgeClass: "bg-slate-100 text-slate-600",
    }
  );
}

function getRankTextClass(rank: number): string {
  if (rank === 1) return "text-amber-600 font-bold";
  if (rank === 2) return "text-slate-600 font-bold";
  if (rank === 3) return "text-orange-600 font-bold";
  return "text-gray-400 font-medium";
}

function formatLocationLabel(location: string): string {
  if (!location || location.toLowerCase() === "worldwide") return "全球";
  return location;
}

export function XTodayView({ news, trends }: XTodayViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of news) {
      counts.set(item.category, (counts.get(item.category) ?? 0) + 1);
    }
    return Array.from(counts.entries());
  }, [news]);

  const filteredNews = useMemo(() => {
    if (selectedCategory === "all") return news;
    return news.filter((item) => item.category === selectedCategory);
  }, [news, selectedCategory]);

  if (news.length === 0 && trends.length === 0) {
    return (
      <div className="border-y border-gray-200/80 bg-white px-4 py-8 text-center">
        <Globe className="mx-auto h-7 w-7 text-gray-300" />
        <h3 className="mt-2 text-sm font-semibold text-gray-900">
          当前快照暂未包含「X 今日热门」数据
        </h3>
        <p className="mt-1 text-xs text-gray-500">
          等待下一次整点定时推送自动补充全站今日焦点事件与全球实时热搜词，本应用不会展示任何模拟数据。
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Section 1: Today's News */}
      <section aria-labelledby="x-today-news-heading" className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-1.5">
            <Newspaper className="h-4 w-4 text-blue-600" />
            <h2
              id="x-today-news-heading"
              className="text-sm font-bold text-gray-900"
            >
              今日焦点事件
            </h2>
            <span className="text-xs text-gray-400 tabular-nums">
              ({news.length})
            </span>
          </div>

          {categories.length > 1 && (
            <div className="flex flex-wrap items-center gap-1">
              <button
                type="button"
                onClick={() => setSelectedCategory("all")}
                className={`rounded px-2 py-0.5 text-[11px] font-medium transition-colors ${
                  selectedCategory === "all"
                    ? "bg-blue-50 text-blue-700"
                    : "text-gray-500 hover:bg-gray-100 hover:text-gray-800"
                }`}
              >
                全部 {news.length}
              </button>
              {categories.map(([cat, count]) => {
                const meta = getCategoryMeta(cat);
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`rounded px-2 py-0.5 text-[11px] font-medium transition-colors ${
                      selectedCategory === cat
                        ? "bg-blue-50 text-blue-700"
                        : "text-gray-500 hover:bg-gray-100 hover:text-gray-800"
                    }`}
                  >
                    {meta.label} {count}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {filteredNews.length === 0 ? (
          <div className="border-y border-gray-200/80 bg-white px-4 py-5 text-center text-xs text-gray-500">
            {news.length === 0
              ? "本期推送暂未包含今日焦点事件，等待下次定时更新。"
              : "该分类下暂无焦点事件。"}
          </div>
        ) : (
          <div className="divide-y divide-gray-200/80 border-y border-gray-200/80 bg-white">
            {filteredNews.map((item, idx) => {
              const catMeta = getCategoryMeta(item.category);
              const showOriginalTitle =
                item.title.trim() !== "" &&
                item.title.trim().toLowerCase() !==
                  item.titleZh.trim().toLowerCase();
              const visibleTopics = item.topics.slice(0, 3);

              return (
                <article
                  key={item.id}
                  className="group px-3 py-2.5 transition-colors hover:bg-slate-50/75 sm:px-4"
                >
                  <div className="flex items-start gap-2.5 sm:gap-3">
                    <div
                      className={`w-5 shrink-0 pt-0.5 text-right text-xs tabular-nums ${getRankTextClass(idx + 1)}`}
                    >
                      {idx + 1}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                        <h3 className="text-[13.5px] font-semibold leading-snug text-gray-900">
                          <a
                            href={item.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-baseline gap-1 transition-colors hover:text-blue-700"
                          >
                            <span>{item.titleZh}</span>
                            <ArrowUpRight className="inline h-3.5 w-3.5 shrink-0 translate-y-0.5 text-gray-400 transition-colors group-hover:text-blue-600" />
                          </a>
                        </h3>

                        <div className="flex shrink-0 items-center gap-1.5">
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-medium leading-none ${catMeta.badgeClass}`}
                          >
                            {catMeta.label}
                          </span>
                          {item.updatedAtShanghai && (
                            <span
                              className="inline-flex items-center gap-0.5 text-[11px] text-gray-400 tabular-nums"
                              title="事件更新时间（北京时间 UTC+8）"
                            >
                              <Clock className="h-2.5 w-2.5" />
                              {item.updatedAtShanghai}
                            </span>
                          )}
                        </div>
                      </div>

                      {showOriginalTitle && (
                        <p className="mt-0.5 text-[11px] leading-snug text-gray-400">
                          {item.title}
                        </p>
                      )}

                      <p className="mt-1 text-xs leading-[1.45] text-gray-600">
                        {item.summaryZh}
                      </p>

                      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        <div className="flex flex-wrap items-center gap-1.5 text-[10.5px] text-gray-400">
                          {visibleTopics.map((topic) => (
                            <span key={topic}>#{topic}</span>
                          ))}
                        </div>

                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-0.5 font-medium text-blue-600 transition-colors hover:text-blue-800"
                        >
                          查看事件
                          <ArrowUpRight className="h-3 w-3" />
                        </a>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Section 2: Global Real-Time Trending Topics */}
      <section aria-labelledby="x-trending-topics-heading" className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-1.5">
            <TrendingUp className="h-4 w-4 text-rose-600" />
            <h2
              id="x-trending-topics-heading"
              className="text-sm font-bold text-gray-900"
            >
              全球实时热搜词
            </h2>
            <span className="text-xs text-gray-400 tabular-nums">
              ({trends.length})
            </span>
          </div>
          <span className="text-[11px] text-gray-400">
            点击词条直达 X 搜索页
          </span>
        </div>

        {trends.length === 0 ? (
          <div className="border-y border-gray-200/80 bg-white px-4 py-5 text-center text-xs text-gray-500">
            本期推送暂未包含全球实时热搜词，等待下次定时更新。
          </div>
        ) : (
          <div className="grid grid-cols-1 border-t border-gray-200/80 bg-white sm:grid-cols-2 lg:grid-cols-3">
            {trends.map((topic) => (
              <a
                key={`${topic.rank}-${topic.name}`}
                href={topic.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center justify-between gap-2 border-b border-gray-200/75 px-3 py-2 transition-colors hover:bg-slate-50/80 sm:border-r sm:border-gray-100"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className={`w-5 shrink-0 text-right text-xs tabular-nums ${getRankTextClass(topic.rank)}`}
                  >
                    {topic.rank}
                  </span>
                  <div className="flex min-w-0 items-center gap-1 text-[13px] font-medium text-gray-900 group-hover:text-blue-700">
                    {!topic.name.startsWith("#") && (
                      <Hash className="h-3 w-3 shrink-0 text-gray-300" />
                    )}
                    <span className="truncate">{topic.name}</span>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5 text-[11px] text-gray-400 tabular-nums">
                  {topic.tweetCount !== null ? (
                    <span className="text-gray-500">
                      {formatCompactNumber(topic.tweetCount)} 帖
                    </span>
                  ) : (
                    <span>{formatLocationLabel(topic.location)}</span>
                  )}
                  <ArrowUpRight className="h-3 w-3 text-gray-300 transition-colors group-hover:text-blue-600" />
                </div>
              </a>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
