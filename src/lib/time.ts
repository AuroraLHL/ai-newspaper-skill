const SHANGHAI_FULL_FORMATTER = new Intl.DateTimeFormat("zh-CN", {
  timeZone: "Asia/Shanghai",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
});

const SHANGHAI_SHORT_FORMATTER = new Intl.DateTimeFormat("zh-CN", {
  timeZone: "Asia/Shanghai",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

const SHANGHAI_DATE_FORMATTER = new Intl.DateTimeFormat("zh-CN", {
  timeZone: "Asia/Shanghai",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function formatShanghaiFull(input: Date | string): string {
  const date = typeof input === "string" ? new Date(input) : input;
  if (Number.isNaN(date.getTime())) return "--";
  return SHANGHAI_FULL_FORMATTER.format(date).replace(/\//g, "-");
}

export function formatShanghaiShort(input: Date | string): string {
  const date = typeof input === "string" ? new Date(input) : input;
  if (Number.isNaN(date.getTime())) return "--";
  return SHANGHAI_SHORT_FORMATTER.format(date).replace(/\//g, "-");
}

export function formatShanghaiDate(input: Date | string): string {
  const date = typeof input === "string" ? new Date(input) : input;
  if (Number.isNaN(date.getTime())) return "--";
  return SHANGHAI_DATE_FORMATTER.format(date).replace(/\//g, "-");
}

export function formatCompactNumber(value: number): string {
  if (!Number.isFinite(value) || value < 0) return "0";
  if (value >= 100_000_000) {
    return `${(value / 100_000_000).toFixed(1).replace(/\.0$/, "")}亿`;
  }
  if (value >= 10_000) {
    return `${(value / 10_000).toFixed(1).replace(/\.0$/, "")}万`;
  }
  return value.toLocaleString("zh-CN");
}

export function formatCountdownZh(targetIso: string, nowMs: number): string {
  const targetMs = new Date(targetIso).getTime();
  if (Number.isNaN(targetMs)) return "--";
  const diffSec = Math.max(0, Math.floor((targetMs - nowMs) / 1000));
  if (diffSec === 0) return "即将刷新";
  const mins = Math.floor(diffSec / 60);
  const secs = diffSec % 60;
  if (mins >= 60) {
    const hrs = Math.floor(mins / 60);
    const remMins = mins % 60;
    return `${hrs}小时${remMins}分后`;
  }
  return `${mins}分${String(secs).padStart(2, "0")}秒后`;
}
