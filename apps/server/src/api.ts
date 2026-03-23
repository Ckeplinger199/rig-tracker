import cors from "cors";
import express, { Request, Response } from "express";
import { getConfig } from "./config";
import {
  countDailyJobs,
  countUserActiveJobs,
  countWorkspaceActiveJobs,
  createResearchJob,
  createRig,
  createTrigger,
  findActiveJobByCacheKey,
  findCachedResearch,
  getOperatorSummary,
  getResearchJob,
  importResearchJob,
  insertAuditEvent,
  listResearchJobs,
  listRigs,
  listTriggers,
  normalizeQuery,
  pool,
  runMigrations,
  seedInitialData
} from "./db";
import { ResearchJobRequest, ResearchMode, ResearchType, RigCandidate, TriggerCandidate } from "./types";

const config = getConfig();
const app = express();

app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: "1mb" }));

function getActorEmail(request: Request): string {
  const headerEmail =
    request.header("x-auth-request-email") ||
    request.header("x-dev-user-email") ||
    request.header("x-forwarded-email");
  if (headerEmail) {
    return headerEmail.trim().toLowerCase();
  }
  return config.devAuthBypassEmail;
}

function getWorkspaceId(): string {
  return config.defaultWorkspaceId;
}

function respondError(response: Response, status: number, message: string): void {
  response.status(status).json({ error: message });
}

function parseResearchType(value: unknown): ResearchType {
  const allowed: ResearchType[] = ["contractor_fleet", "operator_earnings", "operator_website", "market_intel", "custom"];
  if (typeof value !== "string" || !allowed.includes(value as ResearchType)) {
    throw new Error("Invalid research type.");
  }
  return value as ResearchType;
}

function parseResearchMode(value: unknown): ResearchMode {
  if (value === "deep_research") {
    return "deep_research";
  }
  return "standard";
}

function parseResearchRequest(body: any): ResearchJobRequest {
  const type = parseResearchType(body?.type);
  const mode = parseResearchMode(body?.mode);
  const subject = typeof body?.subject === "string" ? body.subject.trim() : "";
  const customQuery = typeof body?.customQuery === "string" ? body.customQuery.trim() : "";
  if (type === "custom" && !customQuery) {
    throw new Error("Custom research requires a customQuery.");
  }
  if (type !== "custom" && !subject && type !== "market_intel") {
    throw new Error("This research type requires a subject.");
  }
  return { type, subject, customQuery, mode };
}

function parseRig(body: any): RigCandidate {
  const dayRate = Number(body?.dayRate ?? 0);
  if (typeof body?.name !== "string" || typeof body?.operator !== "string") {
    throw new Error("Rig name and operator are required.");
  }
  return {
    name: body.name.trim(),
    type: String(body?.type || "Drillship"),
    operator: body.operator.trim(),
    contractor: String(body?.contractor || ""),
    region: String(body?.region || "Global"),
    asset: String(body?.asset || ""),
    status: String(body?.status || "Active"),
    contractEnd: String(body?.contractEnd || ""),
    nextAssignment: String(body?.nextAssignment || ""),
    dayRate: Number.isFinite(dayRate) ? dayRate : 0,
    waterDepth: String(body?.waterDepth || ""),
    pipeSize: String(body?.pipeSize || ""),
    notes: String(body?.notes || "")
  };
}

function parseTrigger(body: any): TriggerCandidate {
  if (typeof body?.rig !== "string" || typeof body?.operator !== "string") {
    throw new Error("Trigger rig and operator are required.");
  }
  return {
    rig: body.rig.trim(),
    operator: body.operator.trim(),
    fromAsset: String(body?.fromAsset || ""),
    toOperator: String(body?.toOperator || ""),
    toAsset: String(body?.toAsset || ""),
    region: String(body?.region || "Global"),
    opportunity: String(body?.opportunity || "Medium"),
    pipeSizes: String(body?.pipeSizes || ""),
    notes: String(body?.notes || ""),
    action: String(body?.action || "Email")
  };
}

function escapeCsvCell(value: unknown): string {
  const text = String(value ?? "");
  if (text.includes(",") || text.includes('"') || text.includes("\n")) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

async function buildCsv(type: string, workspaceId: string): Promise<string> {
  if (type === "triggers") {
    const triggers = await listTriggers(workspaceId);
    const rows = [
      [
        "Contact First Name",
        "Contact Last Name",
        "Company",
        "Tag",
        "Note",
        "Trigger Date",
        "Rig",
        "From Asset",
        "To Operator",
        "To Asset",
        "Region",
        "Opportunity",
        "Pipe Sizes",
        "Recommended Action"
      ],
      ...triggers.map((trigger) => [
        "",
        "",
        trigger.operator,
        `Pipe Trigger - ${trigger.opportunity}`,
        trigger.notes,
        trigger.date,
        trigger.rig,
        trigger.fromAsset,
        trigger.toOperator,
        trigger.toAsset,
        trigger.region,
        trigger.opportunity,
        trigger.pipeSizes,
        trigger.action
      ])
    ];
    return rows.map((row) => row.map(escapeCsvCell).join(",")).join("\n");
  }

  if (type === "rigs") {
    const rigs = await listRigs(workspaceId);
    const rows = [
      [
        "Contact First Name",
        "Contact Last Name",
        "Company",
        "Tag",
        "Note",
        "Rig Name",
        "Contractor",
        "Rig Type",
        "Region",
        "Asset",
        "Status",
        "Contract End",
        "Day Rate",
        "Water Depth",
        "Pipe Sizes",
        "Next Assignment",
        "Data Source"
      ],
      ...rigs.map((rig) => [
        "",
        "",
        rig.operator,
        "Surplus Pipe Prospect",
        `Rig: ${rig.name} | ${rig.status} | ${rig.asset}`,
        rig.name,
        rig.contractor,
        rig.type,
        rig.region,
        rig.asset,
        rig.status,
        rig.contractEnd,
        rig.dayRate,
        rig.waterDepth,
        rig.pipeSize,
        rig.nextAssignment,
        rig.source
      ])
    ];
    return rows.map((row) => row.map(escapeCsvCell).join(",")).join("\n");
  }

  if (type === "operators") {
    const operators = await getOperatorSummary(workspaceId);
    const rows = [
      ["Company", "Active Rigs", "Moving", "Stacked/Available", "Triggers", "Contractors", "Regions", "Priority Score"],
      ...operators.map((operator) => [
        operator.name,
        operator.rigs,
        operator.moving,
        operator.stacked,
        operator.triggers,
        operator.contractors.join("; "),
        operator.regions.join("; "),
        operator.priorityScore
      ])
    ];
    return rows.map((row) => row.map(escapeCsvCell).join(",")).join("\n");
  }

  throw new Error("Unsupported export type.");
}

app.get("/health", async (_request, response) => {
  await pool.query("select 1");
  response.json({ ok: true });
});

app.get("/api/session", (request, response) => {
  response.json({
    email: getActorEmail(request),
    workspaceId: getWorkspaceId()
  });
});

app.get("/api/rigs", async (_request, response) => {
  response.json(await listRigs(getWorkspaceId()));
});

app.post("/api/rigs", async (request, response) => {
  try {
    const rig = parseRig(request.body);
    const actorEmail = getActorEmail(request);
    const outcome = await createRig(getWorkspaceId(), rig, actorEmail);
    if (!outcome.inserted || !outcome.record) {
      return respondError(response, 409, "Rig already exists.");
    }
    await insertAuditEvent(getWorkspaceId(), actorEmail, "rig", outcome.record.id, "rig.created", outcome.record);
    response.status(201).json(outcome.record);
  } catch (error) {
    respondError(response, 400, error instanceof Error ? error.message : "Invalid rig payload.");
  }
});

app.get("/api/triggers", async (_request, response) => {
  response.json(await listTriggers(getWorkspaceId()));
});

app.post("/api/triggers", async (request, response) => {
  try {
    const trigger = parseTrigger(request.body);
    const actorEmail = getActorEmail(request);
    const outcome = await createTrigger(getWorkspaceId(), trigger, actorEmail);
    if (!outcome.inserted || !outcome.record) {
      return respondError(response, 409, "Trigger already exists.");
    }
    await insertAuditEvent(getWorkspaceId(), actorEmail, "trigger", outcome.record.id, "trigger.created", outcome.record);
    response.status(201).json(outcome.record);
  } catch (error) {
    respondError(response, 400, error instanceof Error ? error.message : "Invalid trigger payload.");
  }
});

app.get("/api/operators/summary", async (_request, response) => {
  response.json(await getOperatorSummary(getWorkspaceId()));
});

app.get("/api/research/jobs", async (_request, response) => {
  response.json(await listResearchJobs(getWorkspaceId()));
});

app.get("/api/research/jobs/:id", async (request, response) => {
  const job = await getResearchJob(getWorkspaceId(), request.params.id);
  if (!job) {
    return respondError(response, 404, "Research job not found.");
  }
  response.json(job);
});

app.post("/api/research/jobs", async (request, response) => {
  try {
    const actorEmail = getActorEmail(request);
    const workspaceId = getWorkspaceId();
    const researchRequest = parseResearchRequest(request.body);
    const cacheKey = normalizeQuery(researchRequest);

    const activeDuplicate = await findActiveJobByCacheKey(workspaceId, cacheKey, researchRequest.mode);
    if (activeDuplicate) {
      return response.json(activeDuplicate);
    }

    const cacheEntry = await findCachedResearch(workspaceId, cacheKey, researchRequest.mode);
    if (cacheEntry) {
      const job = await createResearchJob(workspaceId, actorEmail, researchRequest, cacheKey, cacheEntry);
      await insertAuditEvent(workspaceId, actorEmail, "research_job", job.id, "research.job.cache_hit", {
        request: researchRequest,
        cacheKey
      });
      return response.status(200).json(job);
    }

    const [userActive, workspaceActive, dailyCount] = await Promise.all([
      countUserActiveJobs(workspaceId, actorEmail),
      countWorkspaceActiveJobs(workspaceId),
      countDailyJobs(workspaceId, researchRequest.mode)
    ]);

    if (userActive >= config.userActiveJobLimit) {
      return respondError(response, 409, "You already have an active research job.");
    }
    if (workspaceActive >= config.workspaceActiveJobLimit) {
      return respondError(response, 409, "Workspace job concurrency limit reached.");
    }
    if (researchRequest.mode === "deep_research" && dailyCount >= config.deepDailyJobLimit) {
      return respondError(response, 429, "Deep research daily limit reached.");
    }
    if (researchRequest.mode === "standard" && dailyCount >= config.standardDailyJobLimit) {
      return respondError(response, 429, "Standard research daily limit reached.");
    }

    const job = await createResearchJob(workspaceId, actorEmail, researchRequest, cacheKey, null);
    await insertAuditEvent(workspaceId, actorEmail, "research_job", job.id, "research.job.created", {
      request: researchRequest,
      cacheKey
    });
    response.status(202).json(job);
  } catch (error) {
    respondError(response, 400, error instanceof Error ? error.message : "Invalid research request.");
  }
});

app.post("/api/research/jobs/:id/import", async (request, response) => {
  try {
    const actorEmail = getActorEmail(request);
    const workspaceId = getWorkspaceId();
    const importResult = await importResearchJob(workspaceId, request.params.id, actorEmail);
    await insertAuditEvent(workspaceId, actorEmail, "research_job", request.params.id, "research.job.imported", importResult);
    response.json(importResult);
  } catch (error) {
    respondError(response, 400, error instanceof Error ? error.message : "Import failed.");
  }
});

app.get("/api/export/:type", async (request, response) => {
  try {
    const csv = await buildCsv(request.params.type, getWorkspaceId());
    response.setHeader("content-type", "text/csv; charset=utf-8");
    response.setHeader(
      "content-disposition",
      `attachment; filename="rig-pulse-${request.params.type}-${new Date().toISOString().slice(0, 10)}.csv"`
    );
    response.send(csv);
  } catch (error) {
    respondError(response, 400, error instanceof Error ? error.message : "Export failed.");
  }
});

async function start(): Promise<void> {
  await runMigrations();
  await seedInitialData();
  app.listen(config.apiPort, () => {
    console.log(`Rig Pulse API listening on ${config.apiPort}`);
  });
}

start().catch((error) => {
  console.error(error);
  process.exit(1);
});
