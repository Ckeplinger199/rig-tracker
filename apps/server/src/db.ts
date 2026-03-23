import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { Pool, PoolClient } from "pg";
import { getConfig } from "./config";
import { SAMPLE_RIGS, SAMPLE_TRIGGERS } from "./sampleData";
import {
  ImportResult,
  OperatorSummary,
  ResearchJobRecord,
  ResearchJobRequest,
  ResearchMode,
  ResearchResult,
  RigCandidate,
  RigRecord,
  ServerConfig,
  TriggerCandidate,
  TriggerRecord
} from "./types";

const config = getConfig();

export const pool = new Pool({
  connectionString: config.databaseUrl
});

function toIso(value: unknown): string | null {
  if (!value) {
    return null;
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  return String(value);
}

function mapRig(row: any): RigRecord {
  return {
    id: row.id,
    workspaceId: row.workspace_id,
    name: row.name,
    type: row.type,
    operator: row.operator,
    contractor: row.contractor,
    region: row.region,
    asset: row.asset,
    status: row.status,
    contractEnd: row.contract_end ? String(row.contract_end) : "",
    nextAssignment: row.next_assignment,
    dayRate: row.day_rate,
    waterDepth: row.water_depth,
    pipeSize: row.pipe_size,
    flagged: row.flagged,
    source: row.source,
    sourceJobId: row.source_job_id,
    createdBy: row.created_by,
    createdAt: toIso(row.created_at) || ""
  };
}

function mapTrigger(row: any): TriggerRecord {
  return {
    id: row.id,
    workspaceId: row.workspace_id,
    rig: row.rig,
    operator: row.operator,
    fromAsset: row.from_asset,
    toOperator: row.to_operator,
    toAsset: row.to_asset,
    region: row.region,
    opportunity: row.opportunity,
    pipeSizes: row.pipe_sizes,
    notes: row.notes,
    action: row.action,
    source: row.source,
    sourceJobId: row.source_job_id,
    createdBy: row.created_by,
    date: String(row.date),
    createdAt: toIso(row.created_at) || ""
  };
}

function mapResearchJob(row: any): ResearchJobRecord {
  return {
    id: row.id,
    workspaceId: row.workspace_id,
    createdBy: row.created_by,
    type: row.type,
    subject: row.subject,
    customQuery: row.custom_query,
    normalizedQuery: row.normalized_query,
    cacheKey: row.cache_key,
    mode: row.mode,
    status: row.status,
    cacheHit: row.cache_hit,
    searchProvider: row.search_provider,
    modelName: row.model_name,
    sources: row.sources || [],
    result: row.result || null,
    summary: row.summary || "",
    errorMessage: row.error_message || "",
    importResult: row.import_result || null,
    importedAt: toIso(row.imported_at),
    attempts: row.attempts,
    availableAt: toIso(row.available_at) || "",
    lockedAt: toIso(row.locked_at),
    lockedBy: row.locked_by || null,
    startedAt: toIso(row.started_at),
    completedAt: toIso(row.completed_at),
    createdAt: toIso(row.created_at) || "",
    updatedAt: toIso(row.updated_at) || ""
  };
}

async function withClient<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    return await fn(client);
  } finally {
    client.release();
  }
}

export function normalizeWhitespace(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

export function makeFingerprint(parts: Array<string | number | boolean | null | undefined>): string {
  const normalized = parts.map((part) => normalizeWhitespace(String(part ?? "").toLowerCase())).join("|");
  return crypto.createHash("sha256").update(normalized).digest("hex");
}

export function normalizeQuery(request: ResearchJobRequest): string {
  return normalizeWhitespace(
    [request.type, request.subject, request.customQuery, request.mode]
      .filter(Boolean)
      .join(" ")
  );
}

function rigFlagged(status: string): boolean {
  return ["Moving", "Stacked", "Available", "Warm Stacked", "Cold Stacked"].includes(status);
}

function rigFingerprint(candidate: RigCandidate): string {
  return makeFingerprint([
    candidate.name,
    candidate.operator,
    candidate.contractor,
    candidate.region,
    candidate.asset,
    candidate.status,
    candidate.contractEnd
  ]);
}

function triggerFingerprint(candidate: TriggerCandidate): string {
  return makeFingerprint([
    candidate.rig,
    candidate.operator,
    candidate.fromAsset,
    candidate.toOperator,
    candidate.toAsset,
    candidate.region,
    candidate.opportunity,
    candidate.action
  ]);
}

export async function runMigrations(): Promise<void> {
  const migrationsDir = path.resolve(__dirname, "../../../db/migrations");
  const files = (await fs.readdir(migrationsDir)).filter((file) => file.endsWith(".sql")).sort();
  await withClient(async (client) => {
    await client.query("create table if not exists schema_migrations (name text primary key, run_at timestamptz not null default now())");
    for (const file of files) {
      const exists = await client.query("select 1 from schema_migrations where name = $1", [file]);
      if (exists.rowCount) {
        continue;
      }
      const sql = await fs.readFile(path.join(migrationsDir, file), "utf8");
      await client.query("begin");
      try {
        await client.query(sql);
        await client.query("insert into schema_migrations(name) values ($1)", [file]);
        await client.query("commit");
      } catch (error) {
        await client.query("rollback");
        throw error;
      }
    }
  });
}

export async function seedInitialData(): Promise<void> {
  const workspaceId = config.defaultWorkspaceId;
  const existing = await pool.query("select count(*)::int as count from rigs where workspace_id = $1", [workspaceId]);
  if (existing.rows[0]?.count > 0) {
    return;
  }
  for (const rig of SAMPLE_RIGS) {
    await createRig(workspaceId, rig, "system", "Manual", null);
  }
  for (const trigger of SAMPLE_TRIGGERS) {
    await createTrigger(workspaceId, trigger, "system", "Manual", null);
  }
}

export async function insertAuditEvent(
  workspaceId: string,
  actorEmail: string,
  entityType: string,
  entityId: string,
  action: string,
  payload: unknown
): Promise<void> {
  await pool.query(
    `insert into audit_events (workspace_id, actor_email, entity_type, entity_id, action, payload)
     values ($1, $2, $3, $4, $5, $6::jsonb)`,
    [workspaceId, actorEmail, entityType, entityId, action, JSON.stringify(payload ?? {})]
  );
}

export async function listRigs(workspaceId: string): Promise<RigRecord[]> {
  const result = await pool.query("select * from rigs where workspace_id = $1 order by created_at asc", [workspaceId]);
  return result.rows.map(mapRig);
}

export async function createRig(
  workspaceId: string,
  candidate: RigCandidate,
  actorEmail: string,
  source = "Manual",
  sourceJobId: string | null = null
): Promise<{ inserted: boolean; record: RigRecord | null }> {
  const fingerprint = rigFingerprint(candidate);
  const result = await pool.query(
    `insert into rigs (
       workspace_id, name, type, operator, contractor, region, asset, status, contract_end,
       next_assignment, day_rate, water_depth, pipe_size, flagged, source, source_job_id,
       fingerprint, created_by
     ) values (
       $1, $2, $3, $4, $5, $6, $7, $8, nullif($9, '')::date,
       $10, $11, $12, $13, $14, $15, $16, $17, $18
     )
     on conflict (fingerprint) do nothing
     returning *`,
    [
      workspaceId,
      candidate.name,
      candidate.type,
      candidate.operator,
      candidate.contractor,
      candidate.region,
      candidate.asset,
      candidate.status,
      candidate.contractEnd,
      candidate.nextAssignment,
      candidate.dayRate,
      candidate.waterDepth,
      candidate.pipeSize,
      rigFlagged(candidate.status),
      source,
      sourceJobId,
      fingerprint,
      actorEmail
    ]
  );
  return {
    inserted: (result.rowCount || 0) > 0,
    record: (result.rowCount || 0) > 0 ? mapRig(result.rows[0]) : null
  };
}

export async function listTriggers(workspaceId: string): Promise<TriggerRecord[]> {
  const result = await pool.query("select * from triggers where workspace_id = $1 order by date desc, created_at desc", [workspaceId]);
  return result.rows.map(mapTrigger);
}

export async function createTrigger(
  workspaceId: string,
  candidate: TriggerCandidate,
  actorEmail: string,
  source = "Manual",
  sourceJobId: string | null = null
): Promise<{ inserted: boolean; record: TriggerRecord | null }> {
  const fingerprint = triggerFingerprint(candidate);
  const result = await pool.query(
    `insert into triggers (
       workspace_id, rig, operator, from_asset, to_operator, to_asset, region,
       opportunity, pipe_sizes, notes, action, source, source_job_id, fingerprint, created_by
     ) values (
       $1, $2, $3, $4, $5, $6, $7,
       $8, $9, $10, $11, $12, $13, $14, $15
     )
     on conflict (fingerprint) do nothing
     returning *`,
    [
      workspaceId,
      candidate.rig,
      candidate.operator,
      candidate.fromAsset,
      candidate.toOperator,
      candidate.toAsset,
      candidate.region,
      candidate.opportunity,
      candidate.pipeSizes,
      candidate.notes,
      candidate.action,
      source,
      sourceJobId,
      fingerprint,
      actorEmail
    ]
  );
  return {
    inserted: (result.rowCount || 0) > 0,
    record: (result.rowCount || 0) > 0 ? mapTrigger(result.rows[0]) : null
  };
}

export async function getOperatorSummary(workspaceId: string): Promise<OperatorSummary[]> {
  const [rigs, triggers] = await Promise.all([listRigs(workspaceId), listTriggers(workspaceId)]);
  const map = new Map<string, OperatorSummary>();
  for (const rig of rigs) {
    const current = map.get(rig.operator) || {
      name: rig.operator,
      rigs: 0,
      moving: 0,
      stacked: 0,
      triggers: 0,
      contractors: [],
      regions: [],
      priorityScore: 0
    };
    current.rigs += 1;
    if (rig.status === "Moving") {
      current.moving += 1;
    }
    if (["Stacked", "Available", "Warm Stacked", "Cold Stacked"].includes(rig.status)) {
      current.stacked += 1;
    }
    if (rig.contractor && !current.contractors.includes(rig.contractor)) {
      current.contractors.push(rig.contractor);
    }
    if (rig.region && !current.regions.includes(rig.region)) {
      current.regions.push(rig.region);
    }
    map.set(rig.operator, current);
  }
  for (const trigger of triggers) {
    const current = map.get(trigger.operator);
    if (current) {
      current.triggers += 1;
    }
  }
  return Array.from(map.values())
    .map((entry) => ({
      ...entry,
      contractors: entry.contractors.sort(),
      regions: entry.regions.sort(),
      priorityScore: entry.moving + entry.stacked + entry.triggers
    }))
    .sort((left, right) => right.priorityScore - left.priorityScore || left.name.localeCompare(right.name));
}

export async function countDailyJobs(workspaceId: string, mode: ResearchMode): Promise<number> {
  const result = await pool.query(
    `select count(*)::int as count
     from research_jobs
     where workspace_id = $1
       and mode = $2
       and created_at >= date_trunc('day', now())`,
    [workspaceId, mode]
  );
  return result.rows[0]?.count || 0;
}

export async function countUserActiveJobs(workspaceId: string, actorEmail: string): Promise<number> {
  const result = await pool.query(
    `select count(*)::int as count
     from research_jobs
     where workspace_id = $1
       and created_by = $2
       and status in ('pending', 'running')`,
    [workspaceId, actorEmail]
  );
  return result.rows[0]?.count || 0;
}

export async function countWorkspaceActiveJobs(workspaceId: string): Promise<number> {
  const result = await pool.query(
    `select count(*)::int as count
     from research_jobs
     where workspace_id = $1
       and status in ('pending', 'running')`,
    [workspaceId]
  );
  return result.rows[0]?.count || 0;
}

export async function findActiveJobByCacheKey(
  workspaceId: string,
  cacheKey: string,
  mode: ResearchMode
): Promise<ResearchJobRecord | null> {
  const result = await pool.query(
    `select * from research_jobs
     where workspace_id = $1
       and cache_key = $2
       and mode = $3
       and status in ('pending', 'running')
     order by created_at desc
     limit 1`,
    [workspaceId, cacheKey, mode]
  );
  return result.rowCount ? mapResearchJob(result.rows[0]) : null;
}

export async function findCachedResearch(
  workspaceId: string,
  cacheKey: string,
  mode: ResearchMode
): Promise<{ sources: any[]; result: ResearchResult; summary: string; searchProvider: string; modelName: string } | null> {
  const result = await pool.query(
    `select * from research_cache
     where workspace_id = $1
       and cache_key = $2
       and mode = $3
       and expires_at > now()
     limit 1`,
    [workspaceId, cacheKey, mode]
  );
  if (!result.rowCount) {
    return null;
  }
  const row = result.rows[0];
  return {
    sources: row.sources || [],
    result: row.result,
    summary: row.summary,
    searchProvider: row.search_provider,
    modelName: row.model_name
  };
}

export async function createResearchJob(
  workspaceId: string,
  actorEmail: string,
  request: ResearchJobRequest,
  cacheKey: string,
  cacheEntry: Awaited<ReturnType<typeof findCachedResearch>> | null
): Promise<ResearchJobRecord> {
  const normalized = normalizeQuery(request);
  const status = cacheEntry ? "completed" : "pending";
  const result = await pool.query(
    `insert into research_jobs (
       workspace_id, created_by, type, subject, custom_query, normalized_query, cache_key,
       mode, status, cache_hit, search_provider, model_name, sources, result, summary,
       completed_at
     ) values (
       $1, $2, $3, $4, $5, $6, $7,
       $8, $9, $10, $11, $12, $13::jsonb, $14::jsonb, $15, $16
     )
     returning *`,
    [
      workspaceId,
      actorEmail,
      request.type,
      request.subject,
      request.customQuery,
      normalized,
      cacheKey,
      request.mode,
      status,
      Boolean(cacheEntry),
      cacheEntry?.searchProvider || "",
      cacheEntry?.modelName || "",
      JSON.stringify(cacheEntry?.sources || []),
      JSON.stringify(cacheEntry?.result || null),
      cacheEntry?.summary || "",
      cacheEntry ? new Date().toISOString() : null
    ]
  );
  return mapResearchJob(result.rows[0]);
}

export async function listResearchJobs(workspaceId: string): Promise<ResearchJobRecord[]> {
  const result = await pool.query(
    "select * from research_jobs where workspace_id = $1 order by created_at desc limit 25",
    [workspaceId]
  );
  return result.rows.map(mapResearchJob);
}

export async function getResearchJob(workspaceId: string, jobId: string): Promise<ResearchJobRecord | null> {
  const result = await pool.query(
    "select * from research_jobs where workspace_id = $1 and id = $2 limit 1",
    [workspaceId, jobId]
  );
  return result.rowCount ? mapResearchJob(result.rows[0]) : null;
}

export async function requeueStaleJobs(serverConfig: ServerConfig): Promise<void> {
  await pool.query(
    `update research_jobs
     set status = 'pending',
         locked_at = null,
         locked_by = null,
         started_at = null,
         available_at = now(),
         updated_at = now(),
         error_message = case when error_message = '' then 'Recovered after stale worker lock.' else error_message end
     where status = 'running'
       and locked_at < now() - ($1::text || ' minutes')::interval`,
    [String(serverConfig.researchJobStaleMinutes)]
  );
}

export async function claimResearchJob(workerId: string): Promise<ResearchJobRecord | null> {
  return withClient(async (client) => {
    await client.query("begin");
    try {
      const result = await client.query(
        `with candidate as (
           select id
           from research_jobs
           where status = 'pending'
             and available_at <= now()
           order by created_at asc
           for update skip locked
           limit 1
         )
         update research_jobs
         set status = 'running',
             locked_at = now(),
             locked_by = $1,
             started_at = now(),
             attempts = attempts + 1,
             updated_at = now()
         where id in (select id from candidate)
         returning *`,
        [workerId]
      );
      await client.query("commit");
      return result.rowCount ? mapResearchJob(result.rows[0]) : null;
    } catch (error) {
      await client.query("rollback");
      throw error;
    }
  });
}

export async function completeResearchJob(
  jobId: string,
  outcome: {
    summary: string;
    sources: any[];
    result: ResearchResult;
    searchProvider: string;
    modelName: string;
  }
): Promise<ResearchJobRecord> {
  const result = await pool.query(
    `update research_jobs
     set status = 'completed',
         summary = $2,
         sources = $3::jsonb,
         result = $4::jsonb,
         search_provider = $5,
         model_name = $6,
         error_message = '',
         completed_at = now(),
         locked_at = null,
         locked_by = null,
         updated_at = now()
     where id = $1
     returning *`,
    [jobId, outcome.summary, JSON.stringify(outcome.sources), JSON.stringify(outcome.result), outcome.searchProvider, outcome.modelName]
  );
  await pool.query(
    `insert into research_cache (
       cache_key, workspace_id, type, subject, normalized_query, mode, search_provider,
       model_name, sources, result, summary, expires_at
     )
     select cache_key, workspace_id, type, subject, normalized_query, mode, $2, $3, $4::jsonb, $5::jsonb, $6,
            now() + ($7::text || ' hours')::interval
     from research_jobs
     where id = $1
     on conflict (cache_key) do update
       set search_provider = excluded.search_provider,
           model_name = excluded.model_name,
           sources = excluded.sources,
           result = excluded.result,
           summary = excluded.summary,
           expires_at = excluded.expires_at`,
    [
      jobId,
      outcome.searchProvider,
      outcome.modelName,
      JSON.stringify(outcome.sources),
      JSON.stringify(outcome.result),
      outcome.summary,
      String(config.searchCacheTtlHours)
    ]
  );
  return mapResearchJob(result.rows[0]);
}

export async function failResearchJob(job: ResearchJobRecord, message: string, serverConfig: ServerConfig): Promise<void> {
  const exhausted = job.attempts >= serverConfig.researchJobMaxAttempts;
  await pool.query(
    `update research_jobs
     set status = $2,
         error_message = $3,
         available_at = case when $2 = 'pending' then now() + ($4::text || ' seconds')::interval else available_at end,
         locked_at = null,
         locked_by = null,
         started_at = case when $2 = 'pending' then null else started_at end,
         completed_at = case when $2 = 'failed' then now() else completed_at end,
         updated_at = now()
     where id = $1`,
    [job.id, exhausted ? "failed" : "pending", message, String(serverConfig.researchRetryDelaySeconds)]
  );
}

export async function importResearchJob(workspaceId: string, jobId: string, actorEmail: string): Promise<ImportResult> {
  const job = await getResearchJob(workspaceId, jobId);
  if (!job || job.status !== "completed" || !job.result) {
    throw new Error("Research job is not ready to import.");
  }
  if (job.importResult) {
    return job.importResult;
  }

  let insertedRigs = 0;
  let dedupedRigs = 0;
  let insertedTriggers = 0;
  let dedupedTriggers = 0;

  for (const rig of job.result.rigs) {
    const outcome = await createRig(workspaceId, rig, actorEmail, "AI Research", job.id);
    if (outcome.inserted) {
      insertedRigs += 1;
    } else {
      dedupedRigs += 1;
    }
  }

  for (const trigger of job.result.triggers) {
    const outcome = await createTrigger(workspaceId, trigger, actorEmail, "AI Research", job.id);
    if (outcome.inserted) {
      insertedTriggers += 1;
    } else {
      dedupedTriggers += 1;
    }
  }

  const importResult: ImportResult = {
    insertedRigs,
    dedupedRigs,
    insertedTriggers,
    dedupedTriggers
  };

  await pool.query(
    `update research_jobs
     set imported_at = now(),
         import_result = $2::jsonb,
         updated_at = now()
     where id = $1`,
    [job.id, JSON.stringify(importResult)]
  );

  return importResult;
}
