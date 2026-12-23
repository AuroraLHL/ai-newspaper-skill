export const REFRESH_INTERVAL_MINUTES = 60;
export const REFRESH_INTERVAL_MS = REFRESH_INTERVAL_MINUTES * 60 * 1000;
export const MANUAL_REFRESH_COOLDOWN_MS = 5 * 60 * 1000;
export const OVERALL_WINDOW_HOURS = 24;
export const OFFICIAL_WINDOW_HOURS = 48;
export const OVERALL_TOP_LIMIT = 25;
export const MIN_UNOFFICIAL_RESEARCH_SLOTS = 6;

export interface TrackedCompany {
  id: string;
  name: string;
  nameZh: string;
  accentColor: string;
  handles: string[];
}

export const TRACKED_COMPANIES: TrackedCompany[] = [
  {
    id: "anthropic",
    name: "Claude / Anthropic",
    nameZh: "Claude / Anthropic",
    accentColor: "#D97757",
    handles: ["AnthropicAI", "claudeai"],
  },
  {
    id: "openai",
    name: "OpenAI",
    nameZh: "OpenAI",
    accentColor: "#10A37F",
    handles: ["OpenAI", "OpenAIDevs"],
  },
  {
    id: "google",
    name: "Gemini / Google DeepMind",
    nameZh: "Gemini / Google DeepMind",
    accentColor: "#4285F4",
    handles: ["GoogleDeepMind", "GeminiApp", "GoogleAI"],
  },
  {
    id: "deepseek",
    name: "DeepSeek",
    nameZh: "DeepSeek",
    accentColor: "#4D6BFE",
    handles: ["deepseek_ai"],
  },
  {
    id: "moonshot",
    name: "Moonshot / Kimi",
    nameZh: "Moonshot / Kimi",
    accentColor: "#0EA5E9",
    handles: ["Kimi_Moonshot", "MoonshotAI"],
  },
  {
    id: "qwen",
    name: "Qwen",
    nameZh: "通义千问 Qwen",
    accentColor: "#7C3AED",
    handles: ["Alibaba_Qwen"],
  },
  {
    id: "zhipu",
    name: "GLM / Zhipu",
    nameZh: "GLM / 智谱",
    accentColor: "#2563EB",
    handles: ["Zai_org", "Zhipu_AI", "ChatGLM"],
  },
];

export const HANDLE_TO_COMPANY: Map<string, TrackedCompany> = new Map(
  TRACKED_COMPANIES.flatMap((company) =>
    company.handles.map((handle) => [handle.toLowerCase(), company] as const),
  ),
);

export interface SearchQueryDefinition {
  bucket: "llm_core" | "research_methods" | "broader_ai" | "official_labs";
  label: string;
  query: string;
  windowHours: number;
  maxResults: number;
  sortOrder: "relevancy" | "recency";
}

const OFFICIAL_FROM_CLAUSE = TRACKED_COMPANIES.flatMap((c) => c.handles)
  .map((h) => `from:${h}`)
  .join(" OR ");

export const X_SEARCH_QUERIES: SearchQueryDefinition[] = [
  {
    bucket: "official_labs",
    label: "7 大基础模型官方账号近 48h 动态",
    query: `(${OFFICIAL_FROM_CLAUSE}) -is:retweet -is:reply`,
    windowHours: OFFICIAL_WINDOW_HOURS,
    maxResults: 100,
    sortOrder: "recency",
  },
  {
    bucket: "llm_core",
    label: "大模型核心发布与热点讨论",
    query:
      '("LLM" OR "large language model" OR "大模型" OR "Claude" OR "OpenAI" OR "DeepSeek" OR "Gemini" OR "Qwen" OR "Kimi" OR "GLM" OR "Grok" OR "xAI" OR "Anthropic" OR "DeepMind" OR "open weights" OR "reasoning model") -is:retweet -is:reply (lang:en OR lang:zh)',
    windowHours: OVERALL_WINDOW_HOURS,
    maxResults: 100,
    sortOrder: "relevancy",
  },
  {
    bucket: "research_methods",
    label: "非官方研究方法、论文与系统优化",
    query:
      '("arXiv" OR "pretraining" OR "post-training" OR "RLHF" OR "GRPO" OR "KV cache" OR "MoE" OR "distillation" OR "eval" OR "benchmark" OR "transformer" OR "vLLM" OR "SGLang" OR "论文") ("AI" OR "LLM" OR "model" OR "模型") -is:retweet -is:reply (lang:en OR lang:zh)',
    windowHours: OVERALL_WINDOW_HOURS,
    maxResults: 100,
    sortOrder: "relevancy",
  },
  {
    bucket: "broader_ai",
    label: "泛 AI 前沿（Agent / 多模态 / 编程 / 世界模型）",
    query:
      '("AI agent" OR "agentic" OR "multimodal" OR "world model" OR "video generation" OR "AI coding" OR "MCP" OR "diffusion" OR "人工智能" OR "多模态") -is:retweet -is:reply (lang:en OR lang:zh)',
    windowHours: OVERALL_WINDOW_HOURS,
    maxResults: 100,
    sortOrder: "relevancy",
  },
];
