import {
  HANDLE_TO_COMPANY,
  MIN_UNOFFICIAL_RESEARCH_SLOTS,
  OVERALL_TOP_LIMIT,
  TRACKED_COMPANIES,
} from "./constants";
import { formatShanghaiShort } from "./time";
import type {
  CompanyOfficialUpdate,
  PostCategory,
  PostMetrics,
  RankedPost,
  RawXPost,
} from "./types";

const AD_AND_SPAM_PATTERNS: RegExp[] = [
  /\b(sponsored|giveaway|airdrop|memecoin|presale|whitelist|promo\s*code|discount\s*code|use\s+code)\b/i,
  /\b(comment\s+["'“”a-z0-9]+\s+(and\s+)?i['’]?ll\s+(dm|send)|reply\s+["'“”a-z0-9]+\s+to\s+get|dm\s+me\s+["'“”a-z0-9]+)\b/i,
  /\b(like\s*\+\s*rt|rt\s*(and|&)\s*follow|bookmark\s+this\s+thread|free\s+course|join\s+my\s+newsletter)\b/i,
  /#(ad|sponsored|airdrop|crypto|memecoin|giveaway)\b/i,
  /(转发抽奖|私信领|评论区扣|限时免费领|点击链接购买|优惠码|推广合作|加微信|进群领)/i,
  /\$[A-Z]{2,8}\b.*\b(pump|token|dex|solana|eth|coin|100x|gem)\b/i,
];

const TOOL_ROUNDUP_PATTERNS: RegExp[] = [
  /\b(top\s+\d+|best\s+\d+|\d+\s+(best|insane|mind[- ]blowing|free|must[- ]have|powerful))\s+(ai\s+)?tools?\b/i,
  /\b(stop\s+using\s+chatgpt|tools?\s+that\s+(will\s+)?replace|ai\s+tools?\s+roundup|ultimate\s+list\s+of\s+ai\s+tools?)\b/i,
  /(AI\s*工具合集|AI\s*工具推荐|神器盘点|\d+\s*个(必用|免费|宝藏|效率)\s*AI\s*工具|别再用\s*ChatGPT\s*了)/i,
];

const ROADMAP_PATTERNS: RegExp[] = [
  /\b(roadmap\s+to\s+learn|ai\s+roadmap|ml\s+roadmap|how\s+to\s+learn\s+(ai|ml|llm)|from\s+zero\s+to\s+hero|cheat\s*sheet|beginner['’]?s?\s+guide\s+to\s+ai)\b/i,
  /(学习路线|完整路线图|零基础学\s*AI|入门指南|保姆级教程|速成指南|一图看懂\s*AI\s*入门)/i,
];

const NON_AI_OFFTOPIC_PATTERNS: RegExp[] = [
  /\b(tesla\s*fsd|full\s+self[- ]driving|\bfsd\s*v\d+|\bfsd\b|cybertruck|supercharger|model\s+[3syx]|spacex|starship|starlink|falcon\s*9|mars\s+mission|boring\s+company|neuralink|dogecoin)\b/i,
  /(特斯拉\s*FSD|自动驾驶\s*FSD|星舰|星链|猎鹰9号|SpaceX\s*发射)/i,
];

const STRONG_LLM_AI_PATTERNS: RegExp[] = [
  /\b(llm|large\s+language\s+model|foundation\s+model|frontier\s+model|leading\s+model|reasoning\s+model|ai\s+model|open[- ]weights?|claude|anthropic|openai|gpt-?\d|o[134]-?(mini|pro)?|gemini|deepmind|deepseek|qwen|kimi|moonshot|glm-?\d|zhipu|llama|mistral|grok|xai|transformer|rlhf|rlvr|grpo|dpo|ppo|sft|pretraining|post[- ]training|kv\s*cache|moe|mixture\s+of\s+experts|distillation|quantization|vllm|sglang|triton|flashattention|speculative\s+decoding|benchmark|evals?|agentic|ai\s+agent|mcp|multimodal|world\s+model|diffusion|arxiv)\b/i,
  /(大模型|语言模型|推理模型|基础模型|前沿模型|开源权重|论文|预训练|后训练|强化学习|微调|蒸馏|量化|多模态|智能体|世界模型|人工智能|算力|评测|基准测试)/i,
];

const RESEARCH_METHOD_PATTERNS: RegExp[] = [
  /\b(arxiv|paper|preprint|ablation|pretraining|post[- ]training|rlhf|rlvr|grpo|dpo|ppo|sft|kv\s*cache|flashattention|attention|moe|mixture\s+of\s+experts|scaling\s+law|distillation|quantization|fp8|fp4|speculative\s+decoding|inference\s+engine|vllm|sglang|triton|cuda\s+kernel|synthetic\s+data|mechanistic\s+interpretability|eval|benchmark|architecture|optimizer|muon|lora|qlora|github\.com\/|huggingface\.co\/)\b/i,
  /(论文|研究方法|架构|消融实验|预训练|后训练|强化学习|推理优化|显存优化|算子|开源代码|技术报告|权重开源|基准评测)/i,
];

export function sanitizeHandle(handle: string): string {
  return handle.replace(/^@+/, "").replace(/[^A-Za-z0-9_]/g, "");
}

export function buildSafeXUrl(handle: string, id: string): string {
  const safeId = id.replace(/[^0-9]/g, "");
  const safeHandle = sanitizeHandle(handle) || "i";
  if (!safeId) return "https://x.com";
  return `https://x.com/${safeHandle}/status/${safeId}`;
}

export function computeCompositeScore(metrics: PostMetrics): number {
  const likes = Math.max(0, metrics.likes);
  const repostsAndQuotes = Math.max(0, metrics.reposts + metrics.quotes);
  const replies = Math.max(0, metrics.replies);
  const views = Math.max(0, metrics.views);

  const score =
    likes * 1.0 +
    repostsAndQuotes * 2.5 +
    replies * 1.5 +
    Math.log10(views + 1) * 40 +
    (views / 1000) * 0.4;

  return Math.round(score * 10) / 10;
}

export type FilterDecision =
  | { keep: true }
  | { keep: false; bucket: "noise" | "offtopic"; reason: string };

export function evaluatePostFilter(post: RawXPost): FilterDecision {
  const text = post.text.trim();
  if (text.length < 18) {
    return { keep: false, bucket: "noise", reason: "文本过短" };
  }

  const handleLower = sanitizeHandle(post.authorHandle).toLowerCase();
  const officialCompany = HANDLE_TO_COMPANY.get(handleLower);

  // Official posts from the 7 tracked foundation-model labs are preserved unless empty/pure link.
  if (officialCompany) {
    const withoutUrls = text.replace(/https?:\/\/\S+/g, "").trim();
    if (withoutUrls.length < 8) {
      return { keep: false, bucket: "noise", reason: "仅含链接无正文" };
    }
    return { keep: true };
  }

  for (const pattern of AD_AND_SPAM_PATTERNS) {
    if (pattern.test(text)) {
      return { keep: false, bucket: "noise", reason: "广告/营销/引流贴" };
    }
  }

  for (const pattern of TOOL_ROUNDUP_PATTERNS) {
    if (pattern.test(text)) {
      return { keep: false, bucket: "noise", reason: "工具合集/盘点贴" };
    }
  }

  for (const pattern of ROADMAP_PATTERNS) {
    if (pattern.test(text)) {
      return { keep: false, bucket: "noise", reason: "学习路线/入门教程贴" };
    }
  }

  const hasStrongAiSignal = STRONG_LLM_AI_PATTERNS.some((p) => p.test(text));

  if (NON_AI_OFFTOPIC_PATTERNS.some((p) => p.test(text)) && !hasStrongAiSignal) {
    return { keep: false, bucket: "offtopic", reason: "非AI主题（Tesla/FSD/SpaceX等）" };
  }

  if (!hasStrongAiSignal) {
    return { keep: false, bucket: "offtopic", reason: "缺少明确AI/大模型信号" };
  }

  return { keep: true };
}

export function classifyPost(post: RawXPost): {
  category: PostCategory;
  companyId?: string;
  companyName?: string;
  topicTags: string[];
} {
  const handleLower = sanitizeHandle(post.authorHandle).toLowerCase();
  const company = HANDLE_TO_COMPANY.get(handleLower);
  const text = post.text;

  const tags: string[] = [];
  if (company) tags.push(company.nameZh);
  if (/\b(arxiv|paper|preprint|技术报告|论文)\b/i.test(text)) tags.push("论文/报告");
  if (/\b(rlhf|rlvr|grpo|post[- ]training|pretraining|scaling|distillation|sft|微调|后训练|强化学习|预训练)\b/i.test(text)) {
    tags.push("训练方法");
  }
  if (/\b(vllm|sglang|kv\s*cache|quantization|fp8|fp4|triton|cuda|latency|throughput|speculative|推理|加速)\b/i.test(text)) {
    tags.push("推理/系统");
  }
  if (/\b(open[- ]weights?|open[- ]source|github\.com|huggingface\.co|apache\s*2|mit\s*license|开源)\b/i.test(text)) {
    tags.push("开源");
  }
  if (/\b(agent|agentic|mcp|tool\s*use|coding|swe-?bench|智能体|编程)\b/i.test(text)) {
    tags.push("Agent/编程");
  }
  if (/\b(multimodal|vision|video|audio|image|diffusion|world\s+model|多模态|视频|世界模型)\b/i.test(text)) {
    tags.push("多模态");
  }
  if (/\b(benchmark|eval|arena|leaderboard|sota|评测|榜单)\b/i.test(text)) {
    tags.push("评测");
  }
  if (tags.length === 0) {
    tags.push("大模型/AI");
  }

  if (company) {
    return {
      category: "official",
      companyId: company.id,
      companyName: company.nameZh,
      topicTags: tags.slice(0, 3),
    };
  }

  const isResearch =
    post.sourceBucket === "research_methods" ||
    RESEARCH_METHOD_PATTERNS.some((p) => p.test(text));

  return {
    category: isResearch ? "research" : "broader_ai",
    topicTags: tags.slice(0, 3),
  };
}

export interface RankBuildResult {
  overallPosts: RankedPost[];
  officialUpdates: CompanyOfficialUpdate[];
  skippedCompanies: string[];
  droppedNoiseCount: number;
  droppedOffTopicCount: number;
  afterFilterTotal: number;
}

export function buildRankingsFromRawPosts(
  rawPosts: RawXPost[],
  overallCutoffIso: string,
): RankBuildResult {
  // Deduplicate by tweet id, keeping highest metric snapshot if seen in multiple queries.
  const deduped = new Map<string, RawXPost>();
  for (const post of rawPosts) {
    const existing = deduped.get(post.id);
    if (!existing) {
      deduped.set(post.id, post);
    } else {
      // Preserve research_methods bucket tag if either matched it.
      const mergedBucket =
        existing.sourceBucket === "official_labs" || post.sourceBucket === "official_labs"
          ? "official_labs"
          : existing.sourceBucket === "research_methods" || post.sourceBucket === "research_methods"
            ? "research_methods"
            : existing.sourceBucket;
      const existingScore = computeCompositeScore(existing.metrics);
      const nextScore = computeCompositeScore(post.metrics);
      deduped.set(post.id, {
        ...(nextScore >= existingScore ? post : existing),
        sourceBucket: mergedBucket,
      });
    }
  }

  let droppedNoiseCount = 0;
  let droppedOffTopicCount = 0;
  const kept: RankedPost[] = [];

  for (const post of deduped.values()) {
    const decision = evaluatePostFilter(post);
    if (!decision.keep) {
      if (decision.bucket === "noise") droppedNoiseCount += 1;
      else droppedOffTopicCount += 1;
      continue;
    }

    const { category, companyId, companyName, topicTags } = classifyPost(post);
    const compositeScore = computeCompositeScore(post.metrics);

    kept.push({
      id: post.id,
      rank: 0,
      url: buildSafeXUrl(post.authorHandle, post.id),
      authorName: post.authorName,
      authorHandle: sanitizeHandle(post.authorHandle),
      authorAvatarUrl: post.authorAvatarUrl,
      authorVerified: post.authorVerified,
      authorFollowers: post.authorFollowers,
      createdAt: post.createdAt,
      createdAtShanghai: formatShanghaiShort(post.createdAt),
      text: post.text,
      summaryZh: "",
      summarySource: "rule",
      lang: post.lang,
      category,
      companyId,
      companyName,
      isUnofficialResearchPick: false,
      topicTags,
      metrics: post.metrics,
      compositeScore,
    });
  }

  // 1. Build Overall Hot Ranking (past 24h window, with guaranteed unofficial research picks).
  const cutoffMs = new Date(overallCutoffIso).getTime();
  const overallCandidates = kept
    .filter((p) => {
      const ts = new Date(p.createdAt).getTime();
      return Number.isNaN(ts) || ts >= cutoffMs;
    })
    .sort((a, b) => b.compositeScore - a.compositeScore);

  const topGeneral = overallCandidates.slice(0, OVERALL_TOP_LIMIT);
  const selectedIds = new Set(topGeneral.map((p) => p.id));

  // Count how many unofficial research posts already made Top 25 naturally.
  const currentResearchCount = topGeneral.filter((p) => p.category === "research").length;
  const neededResearch = Math.max(0, MIN_UNOFFICIAL_RESEARCH_SLOTS - currentResearchCount);

  let finalOverall = [...topGeneral];

  if (neededResearch > 0) {
    const extraResearchCandidates = overallCandidates
      .filter(
        (p) =>
          p.category === "research" &&
          !selectedIds.has(p.id) &&
          (p.metrics.likes >= 15 || p.metrics.reposts + p.metrics.quotes >= 5 || p.metrics.views >= 2000),
      )
      .slice(0, neededResearch)
      .map((p) => ({ ...p, isUnofficialResearchPick: true }));

    if (extraResearchCandidates.length > 0) {
      // Replace the lowest-ranked non-research slots at the tail so total stays <= OVERALL_TOP_LIMIT.
      const keepList = [...finalOverall];
      for (let i = keepList.length - 1; i >= 0 && keepList.length + extraResearchCandidates.length > OVERALL_TOP_LIMIT; i--) {
        if (keepList[i].category !== "research") {
          keepList.splice(i, 1);
        }
      }
      finalOverall = [...keepList, ...extraResearchCandidates];
    }
  }

  // Sort by composite score descending; mark unofficial research posts with badge if promoted or notable.
  finalOverall.sort((a, b) => b.compositeScore - a.compositeScore);
  finalOverall = finalOverall.slice(0, OVERALL_TOP_LIMIT).map((post, index) => ({
    ...post,
    rank: index + 1,
    isUnofficialResearchPick:
      post.isUnofficialResearchPick || post.category === "research",
  }));

  // 2. Build Official Foundation-Model Company Updates (48h window, skipping companies with 0 posts).
  const postsByCompany = new Map<string, RankedPost[]>();
  for (const post of kept) {
    if (post.category === "official" && post.companyId) {
      const list = postsByCompany.get(post.companyId) ?? [];
      list.push(post);
      postsByCompany.set(post.companyId, list);
    }
  }

  const officialUpdates: CompanyOfficialUpdate[] = [];
  const skippedCompanies: string[] = [];

  for (const company of TRACKED_COMPANIES) {
    const companyPosts = postsByCompany.get(company.id) ?? [];
    if (companyPosts.length === 0) {
      skippedCompanies.push(company.nameZh);
      continue;
    }

    const sortedCompanyPosts = [...companyPosts]
      .sort((a, b) => b.compositeScore - a.compositeScore)
      .slice(0, 6)
      .map((p, idx) => ({ ...p, rank: idx + 1 }));

    const totalEngagement = sortedCompanyPosts.reduce(
      (sum, p) => sum + p.metrics.likes + p.metrics.reposts + p.metrics.quotes + p.metrics.replies,
      0,
    );

    officialUpdates.push({
      companyId: company.id,
      companyName: company.name,
      companyNameZh: company.nameZh,
      accentColor: company.accentColor,
      handles: company.handles,
      digestSummaryZh: "",
      totalEngagement,
      posts: sortedCompanyPosts,
    });
  }

  officialUpdates.sort((a, b) => b.totalEngagement - a.totalEngagement);

  return {
    overallPosts: finalOverall,
    officialUpdates,
    skippedCompanies,
    droppedNoiseCount,
    droppedOffTopicCount,
    afterFilterTotal: kept.length,
  };
}
