import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import { z } from "zod";
import { SAMPLE_RIGS, SAMPLE_TRIGGERS } from "./sampleData";
import { normalizeWhitespace } from "./db";
import {
  ResearchJobRecord,
  ResearchResult,
  ResearchSource,
  ResearchType,
  ServerConfig
} from "./types";

const researchOutputSchema = z.object({
  summary: z.string(),
  rigs: z.array(
    z.object({
      name: z.string(),
      type: z.string(),
      contractor: z.string(),
      operator: z.string(),
      region: z.string(),
      asset: z.string(),
      status: z.string(),
      contractEnd: z.string(),
      nextAssignment: z.string(),
      dayRate: z.number(),
      waterDepth: z.string(),
      pipeSize: z.string(),
      notes: z.string()
    })
  ),
  triggers: z.array(
    z.object({
      rig: z.string(),
      operator: z.string(),
      fromAsset: z.string(),
      toOperator: z.string(),
      toAsset: z.string(),
      region: z.string(),
      opportunity: z.string(),
      pipeSizes: z.string(),
      notes: z.string(),
      action: z.string()
    })
  )
});

function basePrompt(type: ResearchType, subject: string, customQuery: string): string {
  if (type === "contractor_fleet") {
    return `Research the latest offshore drilling fleet status for ${subject}. Find current rig statuses, operators, contract end dates, day rates, and near-term rig transitions that could create surplus OCTG opportunities.`;
  }
  if (type === "operator_earnings") {
    return `Research the latest earnings or operations updates for ${subject}. Focus on drilling programs, rig additions or releases, project wind-downs, completions, and signals of surplus OCTG pipe.`;
  }
  if (type === "operator_website") {
    return `Research the latest operations pages, project pages, and press releases for ${subject}. Look for project completions, drilling milestones, rig releases, and decommissioning signals tied to surplus OCTG pipe.`;
  }
  if (type === "market_intel") {
    return "Research the latest offshore rig market intelligence, focusing on contract fixtures, utilization shifts, released rigs, stacked rigs, and day rate trends.";
  }
  return customQuery;
}

function stripHtml(html: string): string {
  return normalizeWhitespace(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/&#39;/g, "'")
      .replace(/&quot;/g, '"')
  );
}

async function fetchPageExcerpt(url: string): Promise<string> {
  try {
    const response = await fetch(url, {
      headers: {
        "user-agent": "RigPulseBot/1.0 (+https://rigpulse.local)"
      },
      signal: AbortSignal.timeout(10_000)
    });
    if (!response.ok) {
      return "";
    }
    const contentType = response.headers.get("content-type") || "";
    if (!contentType.includes("text/html") && !contentType.includes("application/xhtml")) {
      return "";
    }
    const html = await response.text();
    return stripHtml(html).slice(0, 4000);
  } catch {
    return "";
  }
}

async function searchTavily(
  query: string,
  mode: "standard" | "deep_research",
  config: ServerConfig
): Promise<ResearchSource[]> {
  const response = await fetch("https://api.tavily.com/search", {
    method: "POST",
    headers: {
      "content-type": "application/json"
    },
    body: JSON.stringify({
      api_key: config.tavilyApiKey,
      query,
      search_depth: mode === "deep_research" ? "advanced" : "basic",
      max_results: mode === "deep_research" ? config.tavilyDeepResults : config.tavilyStandardResults,
      include_raw_content: true
    })
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Tavily search failed with ${response.status}: ${text.slice(0, 200)}`);
  }

  const data = (await response.json()) as {
    results?: Array<{ title?: string; url?: string; content?: string; raw_content?: string }>;
  };

  const sources: ResearchSource[] = [];
  for (const item of data.results || []) {
    if (!item.url) {
      continue;
    }
    const extractedText = normalizeWhitespace(item.raw_content || item.content || "");
    const fetchedExcerpt = extractedText ? "" : await fetchPageExcerpt(item.url);
    sources.push({
      title: item.title || item.url,
      url: item.url,
      snippet: normalizeWhitespace(item.content || extractedText.slice(0, 320)),
      extractedText: (extractedText || fetchedExcerpt).slice(0, 5000)
    });
  }
  return sources;
}

function mockResearch(job: ResearchJobRecord): { summary: string; sources: ResearchSource[]; result: ResearchResult } {
  const searchText = normalizeWhitespace(`${job.subject} ${job.customQuery}`).toLowerCase();
  const matchingRigs = SAMPLE_RIGS.filter((rig) =>
    !searchText ||
    [rig.name, rig.operator, rig.contractor, rig.region, rig.asset, rig.status]
      .join(" ")
      .toLowerCase()
      .includes(searchText)
  );
  const rigs = (matchingRigs.length ? matchingRigs : SAMPLE_RIGS.filter((rig) => rig.dayRate === 0 || rig.status === "Moving")).slice(0, 6);
  const triggers = SAMPLE_TRIGGERS.filter((trigger) =>
    rigs.some((rig) => rig.name === trigger.rig || rig.operator === trigger.operator)
  ).slice(0, 6);
  return {
    summary: `Mock research returned ${rigs.length} rigs and ${triggers.length} triggers for "${job.subject || job.type}". Add OPENAI_API_KEY and TAVILY_API_KEY for live research.`,
    sources: [
      {
        title: "Mock research provider",
        url: "mock://rig-pulse",
        snippet: "Development-mode fallback generated from seeded sample records.",
        extractedText: "This result was generated locally because no live search or model credentials were configured."
      }
    ],
    result: {
      summary: `Mock research for ${job.subject || job.type}.`,
      rigs,
      triggers
    }
  };
}

async function normalizeWithModel(
  job: ResearchJobRecord,
  sources: ResearchSource[],
  config: ServerConfig
): Promise<{ summary: string; result: ResearchResult; modelName: string }> {
  if (!config.openAiApiKey) {
    const fallback = mockResearch(job);
    return {
      summary: fallback.summary,
      result: fallback.result,
      modelName: "mock"
    };
  }

  const openai = new OpenAI({ apiKey: config.openAiApiKey });
  const modelName = job.mode === "deep_research" ? config.openAiDeepModel : config.openAiStandardModel;
  const sourceText = sources
    .map((source, index) => `Source ${index + 1}: ${source.title}\nURL: ${source.url}\nSnippet: ${source.snippet}\nExtracted: ${source.extractedText}`)
    .join("\n\n");

  const response = await openai.responses.parse({
    model: modelName,
    input: [
      {
        role: "system",
        content:
          "You are an offshore rig market analyst. Return JSON only. Use the provided schema exactly. Prefer precision over recall. If data is missing, use empty strings and 0 instead of inventing specifics."
      },
      {
        role: "user",
        content: `Current date: ${new Date().toISOString().slice(0, 10)}\n\nTask: ${basePrompt(job.type, job.subject, job.customQuery)}\n\nReturn a concise summary, normalized rig candidates, and trigger candidates based only on the supplied evidence.\n\nEvidence:\n${sourceText || "No live evidence was available."}`
      }
    ],
    text: {
      format: zodTextFormat(researchOutputSchema, "research_output")
    }
  });

  for (const output of response.output) {
    if (output.type !== "message") {
      continue;
    }
    for (const item of output.content) {
      if (item.type === "refusal") {
        throw new Error(item.refusal);
      }
      if (item.type === "output_text" && "parsed" in item && item.parsed) {
        const parsed = item.parsed as ResearchResult;
        return {
          summary: parsed.summary,
          result: parsed,
          modelName
        };
      }
    }
  }

  throw new Error("Model returned no parseable structured output.");
}

export async function executeResearchJob(
  job: ResearchJobRecord,
  config: ServerConfig
): Promise<{ summary: string; sources: ResearchSource[]; result: ResearchResult; searchProvider: string; modelName: string }> {
  if (!config.tavilyApiKey) {
    const fallback = mockResearch(job);
    return {
      summary: fallback.summary,
      sources: fallback.sources,
      result: fallback.result,
      searchProvider: "mock",
      modelName: "mock"
    };
  }

  const searchQuery = basePrompt(job.type, job.subject, job.customQuery);
  const sources = await searchTavily(searchQuery, job.mode, config);
  if (!sources.length) {
    const fallback = mockResearch(job);
    return {
      summary: fallback.summary,
      sources: fallback.sources,
      result: fallback.result,
      searchProvider: "tavily-empty-fallback",
      modelName: "mock"
    };
  }

  const normalized = await normalizeWithModel(job, sources, config);
  return {
    summary: normalized.summary,
    sources,
    result: normalized.result,
    searchProvider: "tavily",
    modelName: normalized.modelName
  };
}

