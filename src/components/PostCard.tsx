"use client";

import { useState } from "react";
import {
  ArrowUpRight,
  BadgeCheck,
  ChevronDown,
  ChevronUp,
  Eye,
  FlaskConical,
  Heart,
  MessageCircle,
  Quote,
  Repeat2,
} from "lucide-react";
import { formatCompactNumber } from "@/lib/time";
import type { RankedPost } from "@/lib/types";

interface PostCardProps {
  post: RankedPost;
  displayRank?: number;
  compactOfficial?: boolean;
}

function getRankTextClass(rank: number): string {
  if (rank === 1) return "text-amber-600 font-bold";
  if (rank === 2) return "text-slate-600 font-bold";
  if (rank === 3) return "text-orange-600 font-bold";
  return "text-gray-400 font-medium";
}

function getCategoryTag(post: RankedPost): {
  label: string;
  className: string;
  isResearch?: boolean;
} {
  if (post.category === "official") {
    return {
      label: post.companyName ? `官方·${post.companyName}` : "官方",
      className: "bg-blue-50 text-blue-700",
    };
  }
  if (post.category === "research") {
    return {
      label: post.isUnofficialResearchPick ? "研究精选" : "研究",
      className: "bg-violet-50 text-violet-700",
      isResearch: true,
    };
  }
  return {
    label: "泛 AI",
    className: "bg-emerald-50 text-emerald-700",
  };
}

export function PostCard({ post, displayRank, compactOfficial }: PostCardProps) {
  const [expanded, setExpanded] = useState(false);
  const rankNumber = displayRank ?? post.rank;
  const catTag = getCategoryTag(post);
  const visibleTags = post.topicTags.slice(0, compactOfficial ? 1 : 2);

  return (
    <article className="group px-3 py-2.5 transition-colors hover:bg-slate-50/75 sm:px-4">
      <div className="flex items-start gap-2.5 sm:gap-3">
        <div
          className={`w-5 shrink-0 pt-0.5 text-right text-xs tabular-nums sm:w-6 ${getRankTextClass(rankNumber)}`}
          aria-label={`排名第 ${rankNumber}`}
        >
          {rankNumber}
        </div>

        <div className="min-w-0 flex-1">
          {/* Author, time, and minimal tags */}
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
            <div className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs">
              <span className="max-w-[160px] truncate text-[13px] font-semibold text-gray-900 sm:max-w-none">
                {post.authorName}
              </span>
              {post.authorVerified && (
                <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-sky-500" />
              )}
              <span className="truncate text-gray-500">
                @{post.authorHandle}
              </span>
              <span className="text-gray-300">·</span>
              <time
                dateTime={post.createdAt}
                className="text-[11px] text-gray-400 tabular-nums"
                title="发布时间（北京时间 Asia/Shanghai）"
              >
                {post.createdAtShanghai}
              </time>
            </div>

            <div className="flex flex-wrap items-center gap-1">
              {!compactOfficial && (
                <span
                  className={`inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-medium leading-none ${catTag.className}`}
                >
                  {catTag.isResearch && <FlaskConical className="h-2.5 w-2.5" />}
                  {catTag.label}
                </span>
              )}
              {visibleTags.map((tag) => (
                <span
                  key={tag}
                  className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] leading-none text-gray-500"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>

          {/* Chinese Summary */}
          <p className="mt-1 text-[13.5px] leading-[1.45] text-gray-800">
            {post.summaryZh}
          </p>

          {/* Compact Metrics + Actions */}
          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[11px] text-gray-500 tabular-nums">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 sm:gap-x-3.5">
              <span className="inline-flex items-center gap-1" title="点赞数">
                <Heart className="h-3 w-3 text-rose-400" />
                <span className="font-medium text-gray-700">
                  {formatCompactNumber(post.metrics.likes)}
                </span>
              </span>
              <span className="inline-flex items-center gap-1" title="转发数">
                <Repeat2 className="h-3 w-3 text-emerald-500" />
                <span className="font-medium text-gray-700">
                  {formatCompactNumber(post.metrics.reposts)}
                </span>
              </span>
              <span className="inline-flex items-center gap-1" title="引用数">
                <Quote className="h-3 w-3 text-indigo-400" />
                <span className="font-medium text-gray-700">
                  {formatCompactNumber(post.metrics.quotes)}
                </span>
              </span>
              <span className="inline-flex items-center gap-1" title="回复数">
                <MessageCircle className="h-3 w-3 text-sky-400" />
                <span className="font-medium text-gray-700">
                  {formatCompactNumber(post.metrics.replies)}
                </span>
              </span>
              <span className="inline-flex items-center gap-1" title="浏览量">
                <Eye className="h-3 w-3 text-gray-400" />
                <span className="font-medium text-gray-700">
                  {formatCompactNumber(post.metrics.views)}
                </span>
              </span>
              <span
                className="hidden text-[10.5px] text-gray-400 sm:inline"
                title="综合热度分"
              >
                热度 {post.compositeScore.toLocaleString("zh-CN")}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setExpanded((prev) => !prev)}
                className="inline-flex items-center gap-0.5 text-[11px] font-medium text-gray-500 transition-colors hover:text-gray-800"
              >
                {expanded ? (
                  <>
                    <ChevronUp className="h-3 w-3" />
                    收起
                  </>
                ) : (
                  <>
                    <ChevronDown className="h-3 w-3" />
                    原帖
                  </>
                )}
              </button>
              <a
                href={post.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-0.5 text-[11px] font-medium text-blue-600 transition-colors hover:text-blue-800"
              >
                在 X 查看
                <ArrowUpRight className="h-3 w-3" />
              </a>
            </div>
          </div>

          {expanded && (
            <p className="mt-1.5 whitespace-pre-wrap break-words border-l-2 border-gray-200 pl-2.5 text-xs leading-relaxed text-gray-600">
              {post.text}
            </p>
          )}
        </div>
      </div>
    </article>
  );
}
