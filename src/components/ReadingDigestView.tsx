"use client";

import { useMemo, useState } from "react";
import {
  ArrowUpRight,
  BookOpen,
  Calendar,
  Clock,
  Code2,
  Cpu,
  FileText,
  Radio,
  RefreshCw,
  Search,
  Sparkles,
} from "lucide-react";
import { formatCompactNumber } from "@/lib/time";
import type {
  ReadingDigest,
  ReadingDomain,
  ReadingItemType,
} from "@/lib/types";

interface ReadingDigestViewProps {
  digest: ReadingDigest;
  onReload: () => void;
  isRefreshing: boolean;
}

type DomainFilter = "all" | ReadingDomain;
type TypeFilter = "all" | ReadingItemType;

const DOMAIN_META: Record<
  ReadingDomain,
  { label: string; badgeClass: string }
> = {
  "llm-rl": {
    label: "LLM-RL",
    badgeClass: "bg-purple-50 text-purple-700",
  },
  "web-dev": {
    label: "Web-Dev",
    badgeClass: "bg-sky-50 text-sky-700",
  },
};

const TYPE_META: Record<
  ReadingItemType,
  { label: string; badgeClass: string }
> = {
  paper: {
    label: "Paper",
    badgeClass: "bg-indigo-50 text-indigo-700",
  },
  blog: {
    label: "Blog",
    badgeClass: "bg-emerald-50 text-emerald-700",
  },
};

export function ReadingDigestView({
  digest,
  onReload,
  isRefreshing,
}: ReadingDigestViewProps) {
  const [domainFilter, setDomainFilter] = useState<DomainFilter>("all");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [searchTerm, setSearchTerm] = useState("");

  const domainCounts = useMemo(() => {
    const counts = { all: 0, "llm-rl": 0, "web-dev": 0 };
    for (const item of digest.items) {
      if (typeFilter !== "all" && item.type !== typeFilter) continue;
      counts.all += 1;
      counts[item.domain] += 1;
    }
    return counts;
  }, [digest.items, typeFilter]);

  const typeCounts = useMemo(() => {
    const counts = { all: 0, paper: 0, blog: 0 };
    for (const item of digest.items) {
      if (domainFilter !== "all" && item.domain !== domainFilter) continue;
      counts.all += 1;
      counts[item.type] += 1;
    }
    return counts;
  }, [digest.items, domainFilter]);

  const filteredItems = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return digest.items.filter((item) => {
      if (domainFilter !== "all" && item.domain !== domainFilter) return false;
      if (typeFilter !== "all" && item.type !== typeFilter) return false;
      if (!q) return true;
      return (
        item.titleZh.toLowerCase().includes(q) ||
        item.title.toLowerCase().includes(q) ||
        item.summaryZh.toLowerCase().includes(q) ||
        (item.whyReadZh?.toLowerCase().includes(q) ?? false) ||
        (item.topicZh?.toLowerCase().includes(q) ?? false) ||
        item.sourceName.toLowerCase().includes(q) ||
        (item.authors?.toLowerCase().includes(q) ?? false) ||
        item.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [digest.items, domainFilter, typeFilter, searchTerm]);

  if (digest.status === "waiting" || digest.items.length === 0) {
    return (
      <div className="space-y-4">
        <div className="border-y border-indigo-200/80 bg-white px-4 py-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <Radio className="h-4 w-4" />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-bold text-gray-900">
                  等待首次「论文与博客精选」每日推送
                </h2>
                <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[11px] font-medium text-indigo-700">
                  每日 11:00 自动更新
                </span>
              </div>

              <p className="mt-1.5 text-xs leading-relaxed text-gray-600">
                当前独立快照表{" "}
                <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[11px] text-slate-800">
                  reading_snapshots
                </code>{" "}
                尚未收到每日精选数据。定时任务每日 11:00（北京时间 UTC+8）通过{" "}
                <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[11px] text-slate-800">
                  POST /api/ingest/reading
                </code>{" "}
                独立入库，与每小时 X 热帖推送完全解耦、互不覆盖，绝不展示模拟数据。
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
                  {isRefreshing ? "正在检查…" : "检查最新精选"}
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="grid gap-3 border-y border-gray-200/80 bg-white p-4 sm:grid-cols-2">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-bold text-gray-900">
              <Cpu className="h-3.5 w-3.5 text-purple-600" />
              LLM-RL 方向精选
            </div>
            <p className="mt-1 text-xs leading-relaxed text-gray-600">
              聚焦大模型强化学习前沿（GRPO / PPO / RLVR、奖励模型、推理与 Agentic RL、Post-Training）最新论文与研究博客。
            </p>
          </div>

          <div>
            <div className="flex items-center gap-1.5 text-xs font-bold text-gray-900">
              <Code2 className="h-3.5 w-3.5 text-sky-600" />
              Web-Dev 方向精选
            </div>
            <p className="mt-1 text-xs leading-relaxed text-gray-600">
              聚焦前端、全栈架构、Web 工程性能、UI 生成与 Coding Agent 实践文章。
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Compact Telemetry & Digest Summary */}
      <div className="space-y-1.5 border-b border-gray-200/80 pb-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 tabular-nums">
            <span className="inline-flex items-center gap-1 rounded bg-indigo-50 px-1.5 py-0.5 text-[11px] font-medium text-indigo-700">
              <Calendar className="h-3 w-3" />
              每日 11:00 更新
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] text-gray-600">
              <Clock className="h-3 w-3 text-gray-400" />
              最新推送：
              <strong className="font-semibold text-gray-900">
                {digest.fetchedAtShanghai}
              </strong>
              <span className="text-gray-400">(UTC+8)</span>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[11px] text-gray-500 tabular-nums">
            <span>共 {digest.counts.total} 篇</span>
            <span>·</span>
            <span>Paper {digest.counts.paper}</span>
            <span>·</span>
            <span>Blog {digest.counts.blog}</span>
            <span>·</span>
            <span>LLM-RL {digest.counts.llmRl}</span>
            <span>·</span>
            <span>Web-Dev {digest.counts.webDev}</span>
          </div>
        </div>

        {digest.digestSummaryZh && (
          <p className="border-l-2 border-indigo-400 pl-2.5 text-xs leading-relaxed text-slate-700">
            <span className="font-semibold text-slate-900">今日导读：</span>
            {digest.digestSummaryZh}
          </p>
        )}
      </div>

      {/* Compact Combined Filter Bar */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs">
          <div className="flex flex-wrap items-center gap-1">
            <span className="text-[11px] text-gray-400">领域</span>
            {(
              [
                { key: "all", label: "全部", count: domainCounts.all },
                { key: "llm-rl", label: "LLM-RL", count: domainCounts["llm-rl"] },
                { key: "web-dev", label: "Web-Dev", count: domainCounts["web-dev"] },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setDomainFilter(opt.key)}
                className={`rounded px-2 py-1 text-[11px] font-medium transition-colors ${
                  domainFilter === opt.key
                    ? "bg-blue-50 text-blue-700"
                    : "text-gray-600 hover:bg-gray-100"
                }`}
              >
                {opt.label}
                <span className="ml-1 opacity-65 tabular-nums">{opt.count}</span>
              </button>
            ))}
          </div>

          <span className="hidden h-3.5 w-px bg-gray-200 sm:inline-block" />

          <div className="flex flex-wrap items-center gap-1">
            <span className="text-[11px] text-gray-400">类型</span>
            {(
              [
                { key: "all", label: "全部", count: typeCounts.all },
                { key: "paper", label: "Paper", count: typeCounts.paper },
                { key: "blog", label: "Blog", count: typeCounts.blog },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setTypeFilter(opt.key)}
                className={`rounded px-2 py-1 text-[11px] font-medium transition-colors ${
                  typeFilter === opt.key
                    ? "bg-indigo-50 text-indigo-700"
                    : "text-gray-600 hover:bg-gray-100"
                }`}
              >
                {opt.label}
                <span className="ml-1 opacity-65 tabular-nums">{opt.count}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="relative w-full sm:w-48">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="筛选标题、来源或标签…"
            className="w-full rounded-lg border border-gray-200 bg-white py-1 pl-7 pr-2.5 text-xs text-gray-800 placeholder:text-gray-400 focus:border-blue-400 focus:outline-none"
          />
        </div>
      </div>

      {/* Flat Hairline-Divided Reading List */}
      {filteredItems.length === 0 ? (
        <div className="border-y border-gray-200/80 bg-white px-4 py-8 text-center text-xs text-gray-500">
          当前筛选条件下暂无匹配的论文或博客，可尝试切换领域、类型或清空搜索词。
        </div>
      ) : (
        <div className="divide-y divide-gray-200/80 border-y border-gray-200/80 bg-white">
          {filteredItems.map((item, idx) => {
            const typeMeta = TYPE_META[item.type];
            const domainMeta = DOMAIN_META[item.domain];
            const showOriginalTitle =
              item.title.trim() !== "" &&
              item.title.trim().toLowerCase() !==
                item.titleZh.trim().toLowerCase();
            const visibleTags = item.tags.slice(0, 3);

            return (
              <article
                key={item.id}
                className="group px-3 py-2.5 transition-colors hover:bg-slate-50/75 sm:px-4"
              >
                <div className="flex items-start gap-2.5 sm:gap-3">
                  <div className="w-5 shrink-0 pt-0.5 text-right text-xs font-medium text-gray-400 tabular-nums">
                    {idx + 1}
                  </div>

                  <div className="min-w-0 flex-1">
                    {/* Title + Compact Type & Domain Badges */}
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

                      <div className="flex shrink-0 flex-wrap items-center gap-1">
                        {typeof item.hfUpvotes === "number" &&
                          (item.hfUrl ? (
                            <a
                              href={item.hfUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              title={`Hugging Face Papers Upvotes：${item.hfUpvotes.toLocaleString("zh-CN")}（点击查看 HF 论文页）`}
                              className="inline-flex items-center gap-0.5 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold leading-none text-amber-800 tabular-nums transition-colors hover:bg-amber-100 hover:text-amber-950"
                            >
                              HF ★ {formatCompactNumber(item.hfUpvotes)}
                            </a>
                          ) : (
                            <span
                              title={`Hugging Face Papers Upvotes：${item.hfUpvotes.toLocaleString("zh-CN")}`}
                              className="inline-flex items-center gap-0.5 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold leading-none text-amber-800 tabular-nums"
                            >
                              HF ★ {formatCompactNumber(item.hfUpvotes)}
                            </span>
                          ))}
                        {item.topicZh && (
                          <span className="rounded bg-teal-50 px-1.5 py-0.5 text-[10px] font-medium leading-none text-teal-700">
                            {item.topicZh}
                          </span>
                        )}
                        <span
                          className={`inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-semibold leading-none ${typeMeta.badgeClass}`}
                        >
                          {item.type === "paper" ? (
                            <FileText className="h-2.5 w-2.5" />
                          ) : (
                            <BookOpen className="h-2.5 w-2.5" />
                          )}
                          {typeMeta.label}
                        </span>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-semibold leading-none ${domainMeta.badgeClass}`}
                        >
                          {domainMeta.label}
                        </span>
                      </div>
                    </div>

                    {/* Original Title + Source / Authors / Date */}
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-gray-500">
                      <span className="font-medium text-gray-700">
                        {item.sourceName}
                      </span>
                      {item.authors && (
                        <>
                          <span className="text-gray-300">·</span>
                          <span className="max-w-[240px] truncate text-gray-500">
                            {item.authors}
                          </span>
                        </>
                      )}
                      {item.publishedAtShanghai && (
                        <>
                          <span className="text-gray-300">·</span>
                          <span className="text-gray-400 tabular-nums">
                            {item.publishedAtShanghai}
                          </span>
                        </>
                      )}
                      {showOriginalTitle && (
                        <>
                          <span className="hidden text-gray-300 sm:inline">
                            ·
                          </span>
                          <span className="w-full truncate text-gray-400 sm:w-auto sm:max-w-[420px]">
                            {item.title}
                          </span>
                        </>
                      )}
                    </div>

                    {/* Core Summary */}
                    <p className="mt-1 text-xs leading-[1.45] text-gray-700">
                      {item.summaryZh}
                    </p>

                    {/* Optional Why Read */}
                    {item.whyReadZh && (
                      <p className="mt-1 flex items-start gap-1 text-[11.5px] leading-snug text-amber-900/90">
                        <Sparkles className="mt-0.5 h-3 w-3 shrink-0 text-amber-500" />
                        <span>
                          <strong className="font-semibold text-amber-900">
                            值得看：
                          </strong>
                          {item.whyReadZh}
                        </span>
                      </p>
                    )}

                    {/* Minimal Tags + Link */}
                    <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <div className="flex flex-wrap items-center gap-1">
                        {visibleTags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] leading-none text-gray-500"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>

                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-0.5 font-medium text-blue-600 transition-colors hover:text-blue-800"
                      >
                        阅读原文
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

      {/* Compact Recent History Row */}
      {digest.history.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 px-1 text-[11px] text-gray-400 tabular-nums">
          <span className="font-medium text-gray-500">近期归档：</span>
          {digest.history.map((entry, idx) => (
            <span
              key={entry.id}
              className={idx === 0 ? "font-medium text-indigo-700" : ""}
              title={entry.digestSummaryZh || entry.fetchedAtShanghai}
            >
              {entry.dateShanghai}({entry.itemCount})
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
