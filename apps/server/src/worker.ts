import { getConfig } from "./config";
import {
  claimResearchJob,
  completeResearchJob,
  failResearchJob,
  insertAuditEvent,
  requeueStaleJobs,
  runMigrations,
  seedInitialData
} from "./db";
import { executeResearchJob } from "./research";

const config = getConfig();

function sleep(milliseconds: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, milliseconds);
  });
}

async function tick(workerId: string): Promise<void> {
  await requeueStaleJobs(config);
  const job = await claimResearchJob(workerId);
  if (!job) {
    await sleep(config.workerPollIntervalMs);
    return;
  }

  try {
    const outcome = await executeResearchJob(job, config);
    const completed = await completeResearchJob(job.id, outcome);
    await insertAuditEvent(job.workspaceId, job.createdBy, "research_job", job.id, "research.job.completed", {
      summary: completed.summary,
      sourceCount: completed.sources.length,
      mode: completed.mode
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown worker failure.";
    await failResearchJob(job, message, config);
    await insertAuditEvent(job.workspaceId, job.createdBy, "research_job", job.id, "research.job.failed", {
      error: message,
      attempt: job.attempts
    });
  }
}

async function start(): Promise<void> {
  await runMigrations();
  await seedInitialData();
  const workerId = `worker-${process.pid}`;
  console.log(`Rig Pulse worker started as ${workerId}`);
  while (true) {
    await tick(workerId);
  }
}

start().catch((error) => {
  console.error(error);
  process.exit(1);
});

