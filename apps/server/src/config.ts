import dotenv from "dotenv";
import { ServerConfig } from "./types";

dotenv.config();

function asNumber(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function getConfig(): ServerConfig {
  return {
    apiPort: asNumber(process.env.API_PORT, 4000),
    databaseUrl: process.env.DATABASE_URL || "postgresql://rigpulse:change-me@localhost:5432/rigpulse",
    defaultWorkspaceId: process.env.DEFAULT_WORKSPACE_ID || "default",
    devAuthBypassEmail: process.env.DEV_AUTH_BYPASS_EMAIL || "dev@rigpulse.local",
    workerPollIntervalMs: asNumber(process.env.WORKER_POLL_INTERVAL_MS, 5000),
    workspaceActiveJobLimit: asNumber(process.env.WORKSPACE_ACTIVE_JOB_LIMIT, 2),
    userActiveJobLimit: asNumber(process.env.USER_ACTIVE_JOB_LIMIT, 1),
    standardDailyJobLimit: asNumber(process.env.STANDARD_DAILY_JOB_LIMIT, 25),
    deepDailyJobLimit: asNumber(process.env.DEEP_DAILY_JOB_LIMIT, 5),
    searchCacheTtlHours: asNumber(process.env.SEARCH_CACHE_TTL_HOURS, 24),
    researchJobMaxAttempts: asNumber(process.env.RESEARCH_JOB_MAX_ATTEMPTS, 2),
    researchRetryDelaySeconds: asNumber(process.env.RESEARCH_RETRY_DELAY_SECONDS, 30),
    researchJobStaleMinutes: asNumber(process.env.RESEARCH_JOB_STALE_MINUTES, 15),
    openAiApiKey: process.env.OPENAI_API_KEY || "",
    openAiStandardModel: process.env.OPENAI_STANDARD_MODEL || "gpt-4o-mini",
    openAiDeepModel: process.env.OPENAI_DEEP_MODEL || "gpt-4o",
    tavilyApiKey: process.env.TAVILY_API_KEY || "",
    tavilyStandardResults: asNumber(process.env.TAVILY_STANDARD_RESULTS, 5),
    tavilyDeepResults: asNumber(process.env.TAVILY_DEEP_RESULTS, 8)
  };
}

