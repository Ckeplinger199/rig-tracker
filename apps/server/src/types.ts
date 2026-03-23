export type ResearchType =
  | "contractor_fleet"
  | "operator_earnings"
  | "operator_website"
  | "market_intel"
  | "custom";

export type ResearchMode = "standard" | "deep_research";
export type ResearchJobStatus = "pending" | "running" | "completed" | "failed";

export interface RigRecord {
  id: string;
  workspaceId: string;
  name: string;
  type: string;
  operator: string;
  contractor: string;
  region: string;
  asset: string;
  status: string;
  contractEnd: string;
  nextAssignment: string;
  dayRate: number;
  waterDepth: string;
  pipeSize: string;
  flagged: boolean;
  source: string;
  sourceJobId: string | null;
  createdBy: string;
  createdAt: string;
}

export interface TriggerRecord {
  id: string;
  workspaceId: string;
  rig: string;
  operator: string;
  fromAsset: string;
  toOperator: string;
  toAsset: string;
  region: string;
  opportunity: string;
  pipeSizes: string;
  notes: string;
  action: string;
  source: string;
  sourceJobId: string | null;
  createdBy: string;
  date: string;
  createdAt: string;
}

export interface ResearchSource {
  title: string;
  url: string;
  snippet: string;
  extractedText: string;
}

export interface RigCandidate {
  name: string;
  type: string;
  contractor: string;
  operator: string;
  region: string;
  asset: string;
  status: string;
  contractEnd: string;
  nextAssignment: string;
  dayRate: number;
  waterDepth: string;
  pipeSize: string;
  notes: string;
}

export interface TriggerCandidate {
  rig: string;
  operator: string;
  fromAsset: string;
  toOperator: string;
  toAsset: string;
  region: string;
  opportunity: string;
  pipeSizes: string;
  notes: string;
  action: string;
}

export interface ResearchResult {
  summary: string;
  rigs: RigCandidate[];
  triggers: TriggerCandidate[];
}

export interface ResearchJobRecord {
  id: string;
  workspaceId: string;
  createdBy: string;
  type: ResearchType;
  subject: string;
  customQuery: string;
  normalizedQuery: string;
  cacheKey: string;
  mode: ResearchMode;
  status: ResearchJobStatus;
  cacheHit: boolean;
  searchProvider: string;
  modelName: string;
  sources: ResearchSource[];
  result: ResearchResult | null;
  summary: string;
  errorMessage: string;
  importResult: ImportResult | null;
  importedAt: string | null;
  attempts: number;
  availableAt: string;
  lockedAt: string | null;
  lockedBy: string | null;
  startedAt: string | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ImportResult {
  insertedRigs: number;
  dedupedRigs: number;
  insertedTriggers: number;
  dedupedTriggers: number;
}

export interface OperatorSummary {
  name: string;
  rigs: number;
  moving: number;
  stacked: number;
  triggers: number;
  contractors: string[];
  regions: string[];
  priorityScore: number;
}

export interface ResearchJobRequest {
  type: ResearchType;
  subject: string;
  customQuery: string;
  mode: ResearchMode;
}

export interface ServerConfig {
  apiPort: number;
  databaseUrl: string;
  defaultWorkspaceId: string;
  devAuthBypassEmail: string;
  workerPollIntervalMs: number;
  workspaceActiveJobLimit: number;
  userActiveJobLimit: number;
  standardDailyJobLimit: number;
  deepDailyJobLimit: number;
  searchCacheTtlHours: number;
  researchJobMaxAttempts: number;
  researchRetryDelaySeconds: number;
  researchJobStaleMinutes: number;
  openAiApiKey: string;
  openAiStandardModel: string;
  openAiDeepModel: string;
  tavilyApiKey: string;
  tavilyStandardResults: number;
  tavilyDeepResults: number;
}

