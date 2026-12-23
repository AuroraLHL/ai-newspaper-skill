import { requireIdentity } from "../../../../cursor/identity";
import { reloadLatestSnapshot } from "@/lib/ranking-service";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;

  try {
    const snapshot = await reloadLatestSnapshot();
    return Response.json(snapshot, {
      status: 200,
      headers: {
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return Response.json(
      {
        error: "reload_failed",
        message: "读取最新持久化榜单失败，请稍后重试。",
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
