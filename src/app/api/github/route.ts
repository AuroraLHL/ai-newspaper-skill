import { requireIdentity } from "../../../../cursor/identity";
import { getLatestGithubTrending } from "@/lib/github-service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;

  try {
    const board = await getLatestGithubTrending();
    return Response.json(board, {
      status: 200,
      headers: {
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return Response.json(
      {
        error: "github_fetch_failed",
        message: "服务端读取 GitHub 热门项目快照失败，请稍后重试。",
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
