"use client";

import {
  Building2,
  Clock,
  Filter,
  Radio,
  RefreshCw,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { TRACKED_COMPANIES, X_SEARCH_QUERIES } from "@/lib/constants";
import type { RankingSnapshot } from "@/lib/types";

interface WaitingStateProps {
  snapshot: RankingSnapshot;
  activeTab: "overall" | "official" | "x_today";
  onReload: () => void;
  isRefreshing: boolean;
}

export function WaitingState({
  snapshot,
  activeTab,
  onReload,
  isRefreshing,
}: WaitingStateProps) {
  return (
    <div className="space-y-6">
      {/* Honest Waiting-for-First-Push Card */}
      <div className="rounded-2xl border border-blue-200/90 bg-white p-6 shadow-xs">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-blue-200/80 bg-blue-50 text-blue-600">
            <Radio className="h-5 w-5" />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold text-gray-900">
                等待 Grok Bot 定时任务推送首批实时 X 热榜
              </h2>
              <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700 border border-blue-200/70">
                免 X API Key · 零虚构数据
              </span>
            </div>

            <p className="mt-2 text-sm leading-relaxed text-gray-600">
              当前数据库中还没有收到任何实时快照。本应用由{" "}
              <strong className="font-semibold text-gray-800">
                Grok Bot 每小时定时任务
              </strong>{" "}
              抓取真实 X 帖子并生成中文摘要后，通过受私有应用身份鉴权保护的{" "}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-800">
                POST /api/ingest
              </code>{" "}
              接口推送入库——无需配置任何第三方或自定义密钥，也绝不展示任何模拟帖子或虚构互动数据。
            </p>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-gray-200/80 bg-slate-50/70 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-gray-900">
                    定时数据写入通道
                  </span>
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                    已就绪
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-gray-600">
                  推送端点 <code className="font-mono text-[11px]">POST /api/ingest</code>{" "}
                  直接复用私有应用身份鉴权（支持{" "}
                  <code className="font-mono text-[11px]">x-cursor-app-token</code>{" "}
                  API Key 调用），收到快照后立即持久化至 Postgres。
                </p>
              </div>

              <div className="rounded-xl border border-gray-200/80 bg-slate-50/70 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-gray-900">
                    前端自动感知更新
                  </span>
                  <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[11px] font-medium text-blue-700">
                    每 {snapshot.refreshIntervalMinutes} 分钟周期
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-gray-600">
                  首次推送入库后，页面会自动载入「综合 AI / 大模型热榜」与「7 大厂商官方动态」双视图，并在顶部以北京时间（UTC+8）标注更新时间。
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onReload}
                disabled={isRefreshing}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gray-900 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-gray-800 disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin" : ""}`}
                />
                {isRefreshing ? "正在检查数据库…" : "检查最新推送"}
              </button>
              <span className="text-xs text-gray-500">
                等待期间页面每分钟也会静默检查一次新快照。
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Read-only Blueprint (strictly configured scope, zero fake posts) */}
      {activeTab === "x_today" ? (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-gray-200/90 bg-white p-5">
            <div className="flex items-center gap-2 text-sm font-bold text-gray-900">
              <Sparkles className="h-4 w-4 text-blue-600" />
              今日焦点事件（X Today&apos;s News）
            </div>
            <p className="mt-2 text-xs leading-relaxed text-gray-600">
              覆盖 X 平台全站今日最受关注的跨领域焦点事件（不限于 AI，涵盖新闻、科技、国际、商业、娱乐与体育等），每条提供中文标题、简洁中文摘要、主题标签、北京时间更新时间戳及原事件直达链接。
            </p>
          </div>

          <div className="rounded-2xl border border-gray-200/90 bg-white p-5">
            <div className="flex items-center gap-2 text-sm font-bold text-gray-900">
              <Clock className="h-4 w-4 text-rose-600" />
              全球实时热搜词（X Worldwide Trends）
            </div>
            <p className="mt-2 text-xs leading-relaxed text-gray-600">
              紧凑展示 X 全球实时热搜排名、话题词条与讨论帖子量，点击任意词条可直接跳转至对应的 X 搜索结果页。
            </p>
          </div>
        </div>
      ) : activeTab === "official" ? (
        <div className="rounded-2xl border border-gray-200/90 bg-white p-6">
          <div className="flex items-center gap-2">
            <Building2 className="h-4.5 w-4.5 text-blue-600" />
            <h3 className="text-sm font-bold text-gray-900">
              覆盖的 7 大基座模型厂商官方账号（推送后自动分组展示）
            </h3>
          </div>
          <p className="mt-1 text-xs text-gray-500">
            每次整点推送将按厂商汇总高互动官方帖与中文速览；统计窗口内无新帖的厂商会自动跳过。
          </p>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {TRACKED_COMPANIES.map((company) => (
              <div
                key={company.id}
                className="rounded-xl border border-gray-200/80 bg-gray-50/50 p-3.5"
              >
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: company.accentColor }}
                  />
                  <span className="text-sm font-semibold text-gray-900">
                    {company.nameZh}
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {company.handles.map((handle) => (
                    <span
                      key={handle}
                      className="rounded-md border border-gray-200 bg-white px-2 py-0.5 font-mono text-[11px] text-gray-600"
                    >
                      @{handle}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-gray-200/90 bg-white p-5">
            <div className="flex items-center gap-2 text-sm font-bold text-gray-900">
              <Sparkles className="h-4 w-4 text-indigo-600" />
              覆盖主题范围
            </div>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-gray-600">
              {X_SEARCH_QUERIES.map((q) => (
                <li key={q.bucket} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-400" />
                  <span>{q.label}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-gray-200/90 bg-white p-5">
            <div className="flex items-center gap-2 text-sm font-bold text-gray-900">
              <Filter className="h-4 w-4 text-emerald-600" />
              去噪与非官方研究保底
            </div>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-gray-600">
              <li>剔除广告营销、引流抽奖、AI 工具合集盘点、入门学习路线图。</li>
              <li>剔除非 AI 帖（如 Tesla FSD、SpaceX、Starship 等无关动态）。</li>
              <li>在综合热榜中保留相关度高的非官方研究、论文与方法贴。</li>
            </ul>
          </div>

          <div className="rounded-2xl border border-gray-200/90 bg-white p-5">
            <div className="flex items-center gap-2 text-sm font-bold text-gray-900">
              <Clock className="h-4 w-4 text-blue-600" />
              排序与每小时推送说明
            </div>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-gray-600">
              <li>综合互动分结合点赞、转发+引用、回复与浏览量加权计算。</li>
              <li>每小时推送快照持久化保存至 Postgres，统一以北京时间标注。</li>
              <li className="flex items-start gap-1 text-amber-700">
                <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>
                  注意：X 搜索接口不支持按点赞数直接排序，榜单仅针对检索返回的候选帖子进行二次排序。
                </span>
              </li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
