"use client";

import { Building2, Info } from "lucide-react";
import { formatCompactNumber } from "@/lib/time";
import type { CompanyOfficialUpdate } from "@/lib/types";
import { PostCard } from "./PostCard";

interface OfficialUpdatesViewProps {
  updates: CompanyOfficialUpdate[];
  skippedCompanies: string[];
  windowHours: number;
}

export function OfficialUpdatesView({
  updates,
  skippedCompanies,
  windowHours,
}: OfficialUpdatesViewProps) {
  if (updates.length === 0) {
    return (
      <div className="border-y border-gray-200/80 bg-white px-4 py-8 text-center">
        <Building2 className="mx-auto h-7 w-7 text-gray-300" />
        <h3 className="mt-2 text-sm font-semibold text-gray-900">
          近 {windowHours} 小时暂未检索到 7 家基础模型厂商的官方新帖
        </h3>
        <p className="mt-1 text-xs text-gray-500">
          按规则，无新帖的厂商已自动跳过。已监测范围：Claude / Anthropic、OpenAI、Gemini / Google DeepMind、DeepSeek、Moonshot / Kimi、Qwen、GLM / 智谱。
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Compact Jump Bar */}
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 border-b border-gray-200/80 pb-2.5 text-xs">
        <span className="text-[11px] font-medium text-gray-500">
          活跃厂商（{updates.length}）：
        </span>
        {updates.map((company) => (
          <a
            key={company.companyId}
            href={`#company-${company.companyId}`}
            className="inline-flex items-center gap-1 rounded bg-white px-2 py-0.5 text-[11px] font-medium text-gray-700 transition-colors hover:bg-gray-100"
          >
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: company.accentColor }}
            />
            {company.companyNameZh}
            <span className="text-gray-400 tabular-nums">
              {company.posts.length}
            </span>
          </a>
        ))}
      </div>

      {/* Flat Company Sections */}
      <div className="space-y-5">
        {updates.map((company) => (
          <section
            key={company.companyId}
            id={`company-${company.companyId}`}
            className="bg-white border-y border-gray-200/80"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-gray-200/80 bg-slate-50/70 px-3 py-2 sm:px-4">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: company.accentColor }}
                />
                <h2 className="text-sm font-bold text-gray-900">
                  {company.companyNameZh}
                </h2>
                <span className="text-[11px] text-gray-500 tabular-nums">
                  {company.posts.length} 条
                </span>
                <span className="hidden text-gray-300 sm:inline">·</span>
                <span className="font-mono text-[10.5px] text-gray-400">
                  {company.handles.map((h) => `@${h}`).join(" ")}
                </span>
              </div>

              <div className="text-[11px] text-gray-500 tabular-nums">
                总互动{" "}
                <strong className="font-semibold text-gray-800">
                  {formatCompactNumber(company.totalEngagement)}
                </strong>
              </div>
            </div>

            {company.digestSummaryZh && (
              <p className="border-b border-gray-100 bg-blue-50/30 px-3 py-1.5 text-xs leading-snug text-slate-600 sm:px-4">
                <span className="font-semibold text-blue-900">速览：</span>
                {company.digestSummaryZh}
              </p>
            )}

            <div className="divide-y divide-gray-200/75">
              {company.posts.map((post, idx) => (
                <PostCard
                  key={post.id}
                  post={post}
                  displayRank={idx + 1}
                  compactOfficial
                />
              ))}
            </div>
          </section>
        ))}
      </div>

      {/* Skipped companies footnote */}
      {skippedCompanies.length > 0 && (
        <div className="flex items-start gap-1.5 px-1 text-[11px] text-gray-500">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gray-400" />
          <p className="leading-snug">
            <span className="font-medium text-gray-600">
              近 {windowHours} 小时无新帖已跳过：
            </span>
            {skippedCompanies.join("、")}。
          </p>
        </div>
      )}
    </div>
  );
}
