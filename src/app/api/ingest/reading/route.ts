import { requireIdentity } from "../../../../../cursor/identity";
import {
  MAX_READING_BODY_BYTES,
  validateAndNormalizeReadingPayload,
} from "@/lib/reading-schema";
import { saveReadingSnapshot } from "@/lib/reading-service";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;

  if (identity.kind !== "key" && identity.kind !== "person") {
    return Response.json(
      {
        error: "unauthorized",
        message: "鉴权失败：仅允许已认证的应用所有者或授权 API Key 推送数据。",
      },
      {
        status: 401,
        headers: { "Cache-Control": "private, no-store" },
      },
    );
  }

  const contentLengthHeader = request.headers.get("content-length");
  if (contentLengthHeader) {
    const declaredBytes = Number(contentLengthHeader);
    if (
      Number.isFinite(declaredBytes) &&
      declaredBytes > MAX_READING_BODY_BYTES
    ) {
      return Response.json(
        {
          error: "payload_too_large",
          message: `请求体过大，最大允许 ${MAX_READING_BODY_BYTES} 字节。`,
        },
        {
          status: 413,
          headers: { "Cache-Control": "private, no-store" },
        },
      );
    }
  }

  let rawText = "";
  try {
    rawText = await request.text();
  } catch {
    return Response.json(
      {
        error: "invalid_body",
        message: "无法读取请求体。",
      },
      {
        status: 400,
        headers: { "Cache-Control": "private, no-store" },
      },
    );
  }

  if (Buffer.byteLength(rawText, "utf8") > MAX_READING_BODY_BYTES) {
    return Response.json(
      {
        error: "payload_too_large",
        message: `请求体过大，最大允许 ${MAX_READING_BODY_BYTES} 字节。`,
      },
      {
        status: 413,
        headers: { "Cache-Control": "private, no-store" },
      },
    );
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawText);
  } catch {
    return Response.json(
      {
        error: "invalid_json",
        message: "请求体不是合法的 JSON。",
      },
      {
        status: 400,
        headers: { "Cache-Control": "private, no-store" },
      },
    );
  }

  const validated = validateAndNormalizeReadingPayload(parsedJson);
  if (!validated.ok) {
    return Response.json(
      {
        error: "validation_failed",
        message: "论文与博客推送数据结构校验失败。",
        details: validated.errors,
      },
      {
        status: 400,
        headers: { "Cache-Control": "private, no-store" },
      },
    );
  }

  try {
    const saved = await saveReadingSnapshot({
      fetchedAtIso: validated.fetchedAtIso,
      source: validated.source,
      digestSummaryZh: validated.digestSummaryZh,
      counts: validated.counts,
      payload: validated.payload,
    });

    return Response.json(
      {
        ok: true,
        snapshotId: saved.id,
        callerKind: identity.kind,
        fetchedAt: saved.fetchedAt,
        fetchedAtShanghai: saved.fetchedAtShanghai,
        itemCount: saved.counts.total,
        paperCount: saved.counts.paper,
        blogCount: saved.counts.blog,
        llmRlCount: saved.counts.llmRl,
        webDevCount: saved.counts.webDev,
      },
      {
        status: 200,
        headers: { "Cache-Control": "private, no-store" },
      },
    );
  } catch {
    return Response.json(
      {
        error: "persist_failed",
        message: "写入论文与博客 Postgres 快照失败，请稍后重试。",
      },
      {
        status: 500,
        headers: { "Cache-Control": "private, no-store" },
      },
    );
  }
}
