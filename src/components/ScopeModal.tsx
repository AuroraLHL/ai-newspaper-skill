"use client";

import { Info, X } from "lucide-react";
import { TRACKED_COMPANIES } from "@/lib/constants";
import type { RankingSnapshot } from "@/lib/types";

interface ScopeModalProps {
  open: boolean;
  onClose: () => void;
  snapshot: RankingSnapshot;
}

export function ScopeModal({ open, onClose, snapshot }: ScopeModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="数据来源与排序说明"
      onClick={onClose}
    >
      <div
        className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-gray-200 bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-gray-100 pb-3.5">
          <div className="flex items-center gap-2">
            <Info className="h-4.5 w-4.5 text-blue-600" />
            <h2 className="text-base font-bold text-gray-900">
              数据推送机制、去噪规则与排序说明
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700"
            aria-label="关闭说明"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-5 text-xs leading-relaxed text-gray-600">
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-amber-900">
            <div className="font-semibold">关于 X 检索与排序局限的重要说明</div>
            <p className="mt-1">
              X 搜索不支持按点赞数直接排序，因此本榜单先检索近期大模型与泛 AI 主题候选帖子，再去噪并按综合互动分二次排序——
              <strong className="font-semibold">
                排行榜仅覆盖本次检索返回的帖子集合，并非 X 全站全量统计。
              </strong>
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-gray-900">1. 独立双通道的实时推送架构</h3>
            <p className="mt-1.5">
              本应用无需配置任何自定义或第三方 API Key，全部写入与读取均复用私有应用身份鉴权（支持{" "}
              <code className="font-mono text-[11px]">x-cursor-app-token</code>）：
            </p>
            <ul className="mt-1.5 list-disc space-y-1 pl-4">
              <li>
                <strong className="font-medium text-gray-800">每小时 X 热帖与全站今日热门：</strong>
                调用{" "}
                <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[11px] text-slate-800">
                  POST /api/ingest
                </code>{" "}
                写入 <code className="font-mono text-[11px]">ranking_snapshots</code>（保留最近 48 期）。
              </li>
              <li>
                <strong className="font-medium text-gray-800">每日 11:00 论文与博客精选（Web-Dev / LLM-RL）：</strong>
                调用{" "}
                <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[11px] text-slate-800">
                  POST /api/ingest/reading
                </code>{" "}
                写入独立的 <code className="font-mono text-[11px]">reading_snapshots</code>（保留最近 30 期），与每小时 X 推送完全解耦、互不覆盖。
              </li>
              <li>
                <strong className="font-medium text-gray-800">GitHub 每日 / 每周热门项目：</strong>
                调用{" "}
                <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[11px] text-slate-800">
                  POST /api/ingest/github
                </code>{" "}
                写入独立的 <code className="font-mono text-[11px]">github_snapshots</code>（保留最近 30 期），无需任何 GitHub Token，与其他榜单完全解耦。
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-gray-900">2. 综合互动分公式</h3>
            <p className="mt-1.5 rounded-lg border border-slate-200/70 bg-slate-50 px-3 py-2 font-mono text-[11px] text-slate-700">
              综合分 = 点赞×1.0 + (转发 + 引用)×2.5 + 回复×1.5 + log10(浏览量 + 1)×40 + (浏览量 / 1000)×0.4
            </p>
            <p className="mt-1.5">
              转发与引用权重高于纯点赞，以更准确反映技术社区传播深度；同时保留高相关度的非官方研究、论文与方法帖。
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-gray-900">3. 自动过滤与去噪范围</h3>
            <ul className="mt-1.5 list-disc space-y-1 pl-4">
              <li>剔除广告推广、抽奖转发、评论区引流、加密代币营销帖。</li>
              <li>剔除「Top 10 AI 工具合集」「神器盘点」类营销列表贴。</li>
              <li>剔除零基础入门教程与学习路线图（Roadmap / Cheat sheet）。</li>
              <li>剔除非 AI 帖（例如 Elon Musk 发布的 Tesla FSD、SpaceX、Starship 等内容）。</li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-gray-900">
              4. 追踪的 7 大基座模型官方厂商
            </h3>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {TRACKED_COMPANIES.map((c) => (
                <span
                  key={c.id}
                  className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-gray-50 px-2.5 py-1 text-[11px] text-gray-700"
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: c.accentColor }}
                  />
                  {c.nameZh} ({c.handles.map((h) => `@${h}`).join(", ")})
                </span>
              ))}
            </div>
          </div>

          {snapshot.history.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-gray-900">
                5. 最近推送快照记录（北京时间）
              </h3>
              <div className="mt-2 overflow-hidden rounded-xl border border-gray-200">
                <table className="w-full text-left text-[11px]">
                  <thead className="bg-gray-50 text-gray-500">
                    <tr>
                      <th className="px-3 py-2 font-medium">推送时间 (UTC+8)</th>
                      <th className="px-3 py-2 font-medium">状态</th>
                      <th className="px-3 py-2 font-medium">检索条数</th>
                      <th className="px-3 py-2 font-medium">入选条数</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {snapshot.history.slice(0, 8).map((item) => (
                      <tr key={item.id}>
                        <td className="px-3 py-2 tabular-nums text-gray-700">
                          {item.fetchedAtShanghai}
                        </td>
                        <td className="px-3 py-2 font-medium text-emerald-700">
                          实时快照
                        </td>
                        <td className="px-3 py-2 tabular-nums text-gray-600">
                          {item.retrievedCount}
                        </td>
                        <td className="px-3 py-2 tabular-nums text-gray-600">
                          {item.filteredCount}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
