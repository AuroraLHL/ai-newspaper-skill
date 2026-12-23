import { requireIdentity } from "../../../../cursor/identity";
import { getLatestReadingDigest } from "@/lib/reading-service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;

  try {
    const digest = await getLatestReadingDigest();
    return Response.json(digest, {
      status: 200,
      headers: {
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return Response.json(
      {
        error: "reading_fetch_failed",
        message: "服务端读取论文与博客快照失败，请稍后重试。",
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
