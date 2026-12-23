import { requireIdentity } from "../../../../cursor/identity";
import { getRankingsSnapshot } from "@/lib/ranking-service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;

  try {
    const snapshot = await getRankingsSnapshot();
    return Response.json(snapshot, {
      status: 200,
      headers: {
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return Response.json(
      {
        error: "ranking_fetch_failed",
        message: "服务端读取排行榜快照失败，请稍后重试。",
      },
      {
        status: 500,
        headers: {
          "Cache-Control": "private, no-store",
        },
      },
    );
  }
}
