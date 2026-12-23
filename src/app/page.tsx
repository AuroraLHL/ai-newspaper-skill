import { headers } from "next/headers";
import { Lock } from "lucide-react";
import { getIdentity } from "../../cursor/identity";
import { DashboardClient } from "@/components/DashboardClient";
import { getRankingsSnapshot } from "@/lib/ranking-service";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const reqHeaders = await headers();
  const identity = await getIdentity(reqHeaders);

  if (!identity.verified) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f7f8fa] px-4">
        <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-xs">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gray-100 text-gray-700">
            <Lock className="h-5 w-5" />
          </div>
          <h1 className="mt-4 text-lg font-bold text-gray-900">
            需要登录后访问 X AI 实时热榜
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-gray-500">
            此应用仅对授权用户开放，请通过您的账号登录后查看实时榜单与厂商动态。
          </p>
        </div>
      </main>
    );
  }

  const initialSnapshot = await getRankingsSnapshot();

  return <DashboardClient initialSnapshot={initialSnapshot} />;
}
