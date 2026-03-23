import { useEffect, useMemo, useState } from "react";
import { apiRequest } from "./api";

type ResearchType = "contractor_fleet" | "operator_earnings" | "operator_website" | "market_intel" | "custom";
type ResearchMode = "standard" | "deep_research";
type TabKey = "dashboard" | "research" | "rigs" | "triggers" | "operators" | "export";

interface Session {
  email: string;
  workspaceId: string;
}

interface RigRecord {
  id: string;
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
}

interface TriggerRecord {
  id: string;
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
  date: string;
}

interface ResearchSource {
  title: string;
  url: string;
  snippet: string;
  extractedText: string;
}

interface ResearchResult {
  summary: string;
  rigs: Array<Record<string, unknown>>;
  triggers: Array<Record<string, unknown>>;
}

interface ResearchJob {
  id: string;
  type: ResearchType;
  subject: string;
  customQuery: string;
  mode: ResearchMode;
  status: "pending" | "running" | "completed" | "failed";
  cacheHit: boolean;
  searchProvider: string;
  modelName: string;
  sources: ResearchSource[];
  result: ResearchResult | null;
  summary: string;
  errorMessage: string;
  importResult: {
    insertedRigs: number;
    dedupedRigs: number;
    insertedTriggers: number;
    dedupedTriggers: number;
  } | null;
  createdBy: string;
  createdAt: string;
  completedAt: string | null;
}

interface OperatorSummary {
  name: string;
  rigs: number;
  moving: number;
  stacked: number;
  triggers: number;
  contractors: string[];
  regions: string[];
  priorityScore: number;
}

const REGIONS = ["All", "Gulf of Mexico", "North Sea", "West Africa", "Southeast Asia", "Middle East", "Brazil", "Australia", "Global"];
const RIG_TYPES = ["All", "Drillship", "Semi-Submersible", "Jack-Up", "Platform Rig"];
const STATUSES = ["All", "Active", "Moving", "Stacked", "Under Contract", "Available", "Warm Stacked", "Cold Stacked"];
const CONTRACTORS = ["Transocean", "Valaris", "Noble Corporation", "Seadrill", "Diamond Offshore", "Borr Drilling", "Shelf Drilling", "ADES Holding", "Saipem", "COSL", "Stena Drilling"];
const OPERATORS = ["Shell", "BP", "ExxonMobil", "Chevron", "TotalEnergies", "Equinor", "Petrobras", "Saudi Aramco", "ADNOC", "ConocoPhillips", "Eni", "Woodside", "Harbour Energy", "ONGC", "Petronas", "Hess", "Murphy Oil", "Kosmos Energy"];

function badgeClass(status: string): string {
  if (status === "completed") {
    return "badge green";
  }
  if (status === "failed") {
    return "badge red";
  }
  if (status === "running") {
    return "badge amber";
  }
  return "badge blue";
}

function statusColor(status: string): string {
  return {
    Active: "#22c55e",
    Moving: "#f59e0b",
    Stacked: "#ef4444",
    "Under Contract": "#3b82f6",
    Available: "#8b5cf6",
    "Warm Stacked": "#f97316",
    "Cold Stacked": "#6b7280"
  }[status] || "#6b7280";
}

function opportunityColor(opportunity: string): string {
  return {
    "Very High": "#ef4444",
    High: "#f59e0b",
    Medium: "#3b82f6",
    Low: "#6b7280"
  }[opportunity] || "#6b7280";
}

function TabButton(props: { active: boolean; label: string; onClick: () => void }) {
  return (
    <button className={`tab-button${props.active ? " active" : ""}`} onClick={props.onClick}>
      {props.label}
    </button>
  );
}

function StatCard(props: { label: string; value: string | number; sub: string; accent: string }) {
  return (
    <div className="stat-card" style={{ borderTopColor: props.accent }}>
      <div className="stat-label">{props.label}</div>
      <div className="stat-value">{props.value}</div>
      <div className="footer-note">{props.sub}</div>
    </div>
  );
}

function AddModal(props: {
  type: "rig" | "trigger";
  onClose: () => void;
  onSubmit: (payload: Record<string, unknown>) => Promise<void>;
}) {
  const [form, setForm] = useState<Record<string, string>>(
    props.type === "rig"
      ? {
          name: "",
          type: "Drillship",
          operator: "",
          contractor: "",
          region: "Gulf of Mexico",
          asset: "",
          status: "Active",
          contractEnd: "",
          nextAssignment: "",
          dayRate: "0",
          waterDepth: "",
          pipeSize: ""
        }
      : {
          rig: "",
          operator: "",
          fromAsset: "",
          toOperator: "",
          toAsset: "",
          region: "Gulf of Mexico",
          opportunity: "Medium",
          pipeSizes: "",
          notes: "",
          action: "Email"
        }
  );
  const [saving, setSaving] = useState(false);

  function update(key: string, value: string): void {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function submit(): Promise<void> {
    setSaving(true);
    try {
      await props.onSubmit(form);
      props.onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={props.onClose}>
      <div className="modal-card" onClick={(event) => event.stopPropagation()}>
        <div className="section-title">{props.type === "rig" ? "Add Rig" : "Log Trigger"}</div>
        <div className="modal-grid">
          {props.type === "rig" ? (
            <>
              <Field label="Rig Name"><input value={form.name} onChange={(event) => update("name", event.target.value)} /></Field>
              <Field label="Rig Type"><select value={form.type} onChange={(event) => update("type", event.target.value)}>{RIG_TYPES.slice(1).map((option) => <option key={option}>{option}</option>)}</select></Field>
              <Field label="Operator"><input value={form.operator} onChange={(event) => update("operator", event.target.value)} /></Field>
              <Field label="Contractor"><input value={form.contractor} onChange={(event) => update("contractor", event.target.value)} /></Field>
              <Field label="Region"><select value={form.region} onChange={(event) => update("region", event.target.value)}>{REGIONS.slice(1).map((option) => <option key={option}>{option}</option>)}</select></Field>
              <Field label="Asset"><input value={form.asset} onChange={(event) => update("asset", event.target.value)} /></Field>
              <Field label="Status"><select value={form.status} onChange={(event) => update("status", event.target.value)}>{STATUSES.slice(1).map((option) => <option key={option}>{option}</option>)}</select></Field>
              <Field label="Contract End"><input type="date" value={form.contractEnd} onChange={(event) => update("contractEnd", event.target.value)} /></Field>
              <Field label="Day Rate"><input type="number" value={form.dayRate} onChange={(event) => update("dayRate", event.target.value)} /></Field>
              <Field label="Water Depth"><input value={form.waterDepth} onChange={(event) => update("waterDepth", event.target.value)} /></Field>
              <Field label="Pipe Sizes"><input value={form.pipeSize} onChange={(event) => update("pipeSize", event.target.value)} /></Field>
              <Field label="Next Assignment"><input value={form.nextAssignment} onChange={(event) => update("nextAssignment", event.target.value)} /></Field>
            </>
          ) : (
            <>
              <Field label="Rig"><input value={form.rig} onChange={(event) => update("rig", event.target.value)} /></Field>
              <Field label="Operator"><input value={form.operator} onChange={(event) => update("operator", event.target.value)} /></Field>
              <Field label="From Asset"><input value={form.fromAsset} onChange={(event) => update("fromAsset", event.target.value)} /></Field>
              <Field label="To Operator"><input value={form.toOperator} onChange={(event) => update("toOperator", event.target.value)} /></Field>
              <Field label="To Asset"><input value={form.toAsset} onChange={(event) => update("toAsset", event.target.value)} /></Field>
              <Field label="Region"><select value={form.region} onChange={(event) => update("region", event.target.value)}>{REGIONS.slice(1).map((option) => <option key={option}>{option}</option>)}</select></Field>
              <Field label="Opportunity"><select value={form.opportunity} onChange={(event) => update("opportunity", event.target.value)}>{["Very High", "High", "Medium", "Low"].map((option) => <option key={option}>{option}</option>)}</select></Field>
              <Field label="Action"><select value={form.action} onChange={(event) => update("action", event.target.value)}>{["Call", "Email", "Visit"].map((option) => <option key={option}>{option}</option>)}</select></Field>
              <Field label="Pipe Sizes"><input value={form.pipeSizes} onChange={(event) => update("pipeSizes", event.target.value)} /></Field>
              <Field label="Notes"><input value={form.notes} onChange={(event) => update("notes", event.target.value)} /></Field>
            </>
          )}
        </div>
        <div className="toolbar" style={{ marginTop: 18, justifyContent: "flex-end" }}>
          <button className="button secondary" onClick={props.onClose}>Cancel</button>
          <button className="button primary" onClick={() => void submit()} disabled={saving}>{saving ? "Saving..." : props.type === "rig" ? "Add Rig" : "Log Trigger"}</button>
        </div>
      </div>
    </div>
  );
}

function Field(props: { label: string; children: React.ReactNode }) {
  return (
    <label className="field">
      <span className="field-label">{props.label}</span>
      {props.children}
    </label>
  );
}

export default function App() {
  const [tab, setTab] = useState<TabKey>("dashboard");
  const [session, setSession] = useState<Session | null>(null);
  const [rigs, setRigs] = useState<RigRecord[]>([]);
  const [triggers, setTriggers] = useState<TriggerRecord[]>([]);
  const [jobs, setJobs] = useState<ResearchJob[]>([]);
  const [operators, setOperators] = useState<OperatorSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modal, setModal] = useState<"rig" | "trigger" | null>(null);
  const [expandedTrigger, setExpandedTrigger] = useState<string | null>(null);
  const [filters, setFilters] = useState({ region: "All", type: "All", status: "All", search: "", flaggedOnly: false });
  const [researchType, setResearchType] = useState<ResearchType>("contractor_fleet");
  const [researchMode, setResearchMode] = useState<ResearchMode>("standard");
  const [subject, setSubject] = useState(CONTRACTORS[0]);
  const [operatorSubject, setOperatorSubject] = useState(OPERATORS[0]);
  const [customQuery, setCustomQuery] = useState("");
  const [busy, setBusy] = useState(false);

  async function loadAll(): Promise<void> {
    try {
      const [sessionData, rigData, triggerData, jobData, operatorData] = await Promise.all([
        apiRequest<Session>("/api/session"),
        apiRequest<RigRecord[]>("/api/rigs"),
        apiRequest<TriggerRecord[]>("/api/triggers"),
        apiRequest<ResearchJob[]>("/api/research/jobs"),
        apiRequest<OperatorSummary[]>("/api/operators/summary")
      ]);
      setSession(sessionData);
      setRigs(rigData);
      setTriggers(triggerData);
      setJobs(jobData);
      setOperators(operatorData);
      setError("");
    } catch (fetchError) {
      setError(fetchError instanceof Error ? fetchError.message : "Failed to load Rig Pulse.");
    } finally {
      setLoading(false);
      setBusy(false);
    }
  }

  useEffect(() => {
    void loadAll();
  }, []);

  useEffect(() => {
    if (!jobs.some((job) => job.status === "pending" || job.status === "running")) {
      return;
    }
    const interval = window.setInterval(() => {
      void loadAll();
    }, 4000);
    return () => window.clearInterval(interval);
  }, [jobs]);

  const filteredRigs = useMemo(() => {
    return rigs.filter((rig) => {
      if (filters.region !== "All" && rig.region !== filters.region) {
        return false;
      }
      if (filters.type !== "All" && rig.type !== filters.type) {
        return false;
      }
      if (filters.status !== "All" && rig.status !== filters.status) {
        return false;
      }
      if (filters.flaggedOnly && !rig.flagged) {
        return false;
      }
      if (filters.search) {
        const search = filters.search.toLowerCase();
        return [rig.name, rig.operator, rig.contractor, rig.asset].join(" ").toLowerCase().includes(search);
      }
      return true;
    });
  }, [filters, rigs]);

  const stats = useMemo(() => {
    const moving = rigs.filter((rig) => rig.status === "Moving").length;
    const stacked = rigs.filter((rig) => ["Stacked", "Available", "Warm Stacked", "Cold Stacked"].includes(rig.status)).length;
    const active = rigs.filter((rig) => rig.dayRate > 0);
    const aiRigs = rigs.filter((rig) => rig.source === "AI Research").length;
    const hotTriggers = triggers.filter((trigger) => trigger.opportunity === "Very High" || trigger.opportunity === "High").length;
    return {
      total: rigs.length,
      moving,
      stacked,
      hotTriggers,
      avgDayRate: active.length ? Math.round(active.reduce((sum, rig) => sum + rig.dayRate, 0) / active.length) : 0,
      aiRigs
    };
  }, [rigs, triggers]);

  function researchSubject(): string {
    if (researchType === "contractor_fleet") {
      return subject;
    }
    if (researchType === "operator_earnings" || researchType === "operator_website") {
      return operatorSubject;
    }
    return "";
  }

  async function startResearch(): Promise<void> {
    if (researchMode === "deep_research") {
      const confirmed = window.confirm("Deep research consumes more budget and is capped harder. Start it?");
      if (!confirmed) {
        return;
      }
    }
    setBusy(true);
    try {
      await apiRequest<ResearchJob>("/api/research/jobs", {
        method: "POST",
        body: JSON.stringify({
          type: researchType,
          subject: researchSubject(),
          customQuery,
          mode: researchMode
        })
      });
      await loadAll();
      setTab("research");
    } catch (jobError) {
      setBusy(false);
      setError(jobError instanceof Error ? jobError.message : "Failed to start research.");
    }
  }

  async function submitRig(payload: Record<string, unknown>): Promise<void> {
    await apiRequest("/api/rigs", {
      method: "POST",
      body: JSON.stringify(payload)
    });
    await loadAll();
  }

  async function submitTrigger(payload: Record<string, unknown>): Promise<void> {
    await apiRequest("/api/triggers", {
      method: "POST",
      body: JSON.stringify(payload)
    });
    await loadAll();
  }

  async function importJob(jobId: string): Promise<void> {
    setBusy(true);
    try {
      await apiRequest(`/api/research/jobs/${jobId}/import`, {
        method: "POST"
      });
      await loadAll();
    } catch (importError) {
      setBusy(false);
      setError(importError instanceof Error ? importError.message : "Import failed.");
    }
  }

  if (loading) {
    return <div className="app-shell"><div className="empty-state">Loading Rig Pulse...</div></div>;
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="brand">
          <div className="brand-mark">RP</div>
          <div>
            <div className="brand-title">RIG PULSE</div>
            <div className="brand-subtitle">Offshore rig intelligence, durable research jobs, and surplus pipe tracking.</div>
          </div>
        </div>
        <div className="muted" style={{ fontSize: 11 }}>
          {session ? `${session.email} · workspace ${session.workspaceId}` : "Auth session unavailable"}
        </div>
      </header>

      <nav className="tab-bar">
        <TabButton active={tab === "dashboard"} label={`Dashboard`} onClick={() => setTab("dashboard")} />
        <TabButton active={tab === "research"} label={`AI Research (${jobs.length})`} onClick={() => setTab("research")} />
        <TabButton active={tab === "rigs"} label={`Fleet (${rigs.length})`} onClick={() => setTab("rigs")} />
        <TabButton active={tab === "triggers"} label={`Triggers (${triggers.length})`} onClick={() => setTab("triggers")} />
        <TabButton active={tab === "operators"} label={`Operators`} onClick={() => setTab("operators")} />
        <TabButton active={tab === "export"} label={`Export`} onClick={() => setTab("export")} />
      </nav>

      <main className="content">
        {error ? <div className="panel" style={{ borderColor: "#7f1d1d", color: "#fca5a5", marginBottom: 12 }}>{error}</div> : null}

        {tab === "dashboard" ? (
          <div>
            <div className="stats-grid">
              <StatCard label="Total Rigs" value={stats.total} sub={`${operators.length} operators`} accent="#3b82f6" />
              <StatCard label="Moving" value={stats.moving} sub="Between assets" accent="#f59e0b" />
              <StatCard label="Idle" value={stats.stacked} sub="Stacked or available" accent="#ef4444" />
              <StatCard label="Hot Triggers" value={stats.hotTriggers} sub="High-priority opportunities" accent="#22c55e" />
              <StatCard label="Avg Day Rate" value={`$${Math.round(stats.avgDayRate / 1000)}K`} sub="Active rigs" accent="#8b5cf6" />
              <StatCard label="AI Sourced" value={stats.aiRigs} sub="Imported from research jobs" accent="#14b8a6" />
            </div>

            <div className="card-grid" style={{ marginTop: 12 }}>
              <section className="panel">
                <div className="panel-title">Latest Triggers</div>
                {triggers.slice(0, 5).map((trigger) => (
                  <div className="list-row" key={trigger.id}>
                    <div>
                      <div>{trigger.rig} <span className="muted">·</span> <span style={{ color: "#f59e0b" }}>{trigger.operator}</span></div>
                      <div className="footer-note">{trigger.fromAsset} → {trigger.toAsset || "No assignment"}</div>
                    </div>
                    <span className="badge" style={{ color: opportunityColor(trigger.opportunity) }}>{trigger.opportunity}</span>
                  </div>
                ))}
              </section>

              <section className="panel">
                <div className="panel-title">Top Target Operators</div>
                {operators.slice(0, 5).map((operator, index) => (
                  <div className="list-row" key={operator.name}>
                    <div>
                      <div><span style={{ color: "#f59e0b" }}>#{index + 1}</span> {operator.name}</div>
                      <div className="footer-note">{operator.rigs} rigs · {operator.contractors.join(", ")}</div>
                    </div>
                    <span className="badge" style={{ color: operator.priorityScore >= 3 ? "#ef4444" : operator.priorityScore >= 2 ? "#f59e0b" : "#3b82f6" }}>
                      {operator.priorityScore >= 3 ? "HOT" : operator.priorityScore >= 2 ? "WARM" : "MONITOR"}
                    </span>
                  </div>
                ))}
              </section>
            </div>
          </div>
        ) : null}

        {tab === "research" ? (
          <div>
            <section className="panel">
              <div className="section-title">Start Research</div>
              <div className="pill-row">
                {[
                  ["contractor_fleet", "Contractor Fleet"],
                  ["operator_earnings", "Operator Earnings"],
                  ["operator_website", "Operator Ops"],
                  ["market_intel", "Market Intel"],
                  ["custom", "Custom"]
                ].map(([value, label]) => (
                  <button key={value} className={`pill${researchType === value ? " active" : ""}`} onClick={() => setResearchType(value as ResearchType)}>
                    {label}
                  </button>
                ))}
              </div>
              <div className="toolbar" style={{ marginTop: 12 }}>
                {researchType === "contractor_fleet" ? (
                  <Field label="Contractor">
                    <select value={subject} onChange={(event) => setSubject(event.target.value)}>
                      {CONTRACTORS.map((option) => <option key={option}>{option}</option>)}
                    </select>
                  </Field>
                ) : null}
                {researchType === "operator_earnings" || researchType === "operator_website" ? (
                  <Field label="Operator">
                    <select value={operatorSubject} onChange={(event) => setOperatorSubject(event.target.value)}>
                      {OPERATORS.map((option) => <option key={option}>{option}</option>)}
                    </select>
                  </Field>
                ) : null}
                <Field label="Mode">
                  <select value={researchMode} onChange={(event) => setResearchMode(event.target.value as ResearchMode)}>
                    <option value="standard">Standard</option>
                    <option value="deep_research">Deep Research</option>
                  </select>
                </Field>
              </div>
              {researchType === "custom" ? (
                <div style={{ marginTop: 12 }}>
                  <Field label="Custom Query">
                    <textarea value={customQuery} onChange={(event) => setCustomQuery(event.target.value)} />
                  </Field>
                </div>
              ) : null}
              <div className="footer-note">
                Standard research is cached and cheaper. Deep research is explicit and budget-limited. All searches run in the worker, not your browser tab.
              </div>
              <div className="toolbar" style={{ marginTop: 12 }}>
                <button className="button primary" onClick={() => void startResearch()} disabled={busy}>
                  {busy ? "Working..." : "Start Research"}
                </button>
              </div>
            </section>

            {jobs.length === 0 ? <div className="empty-state" style={{ marginTop: 12 }}>No research jobs yet.</div> : null}
            {jobs.map((job) => (
              <article key={job.id} className={`job-card ${job.status}`}>
                <div className="job-head">
                  <div>
                    <div style={{ fontWeight: 700 }}>
                      {job.type === "custom" ? "Custom Query" : job.subject || "Market Intelligence"}
                    </div>
                    <div className="footer-note">
                      {new Date(job.createdAt).toLocaleString()} · {job.mode} · {job.createdBy}
                    </div>
                  </div>
                  <div className="job-actions">
                    <span className={badgeClass(job.status)}>{job.status}</span>
                    {job.cacheHit ? <span className="badge blue">cache hit</span> : null}
                    {job.searchProvider ? <span className="badge amber">{job.searchProvider}</span> : null}
                  </div>
                </div>
                <div className="job-body">
                  <div className="job-summary">{job.summary || job.errorMessage || "Job queued."}</div>
                  {job.status === "completed" && job.importResult ? (
                    <div className="footer-note" style={{ marginTop: 10 }}>
                      Imported: +{job.importResult.insertedRigs} rigs / +{job.importResult.insertedTriggers} triggers. Deduped: {job.importResult.dedupedRigs + job.importResult.dedupedTriggers}.
                    </div>
                  ) : null}
                  {job.status === "completed" && !job.importResult ? (
                    <div className="toolbar" style={{ marginTop: 12 }}>
                      <button className="button primary" onClick={() => void importJob(job.id)} disabled={busy}>Import to Tracker</button>
                    </div>
                  ) : null}
                  {job.sources.length ? (
                    <div className="job-source-list">
                      {job.sources.map((source) => (
                        <div className="job-source" key={`${job.id}-${source.url}`}>
                          <div style={{ fontWeight: 600 }}>{source.title}</div>
                          <div className="footer-note"><a href={source.url} target="_blank" rel="noreferrer">{source.url}</a></div>
                          <div className="footer-note" style={{ marginTop: 6 }}>{source.snippet}</div>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>
              </article>
            ))}
          </div>
        ) : null}

        {tab === "rigs" ? (
          <div>
            <div className="toolbar-wrap">
              <div className="toolbar">
                <Field label="Region"><select value={filters.region} onChange={(event) => setFilters((current) => ({ ...current, region: event.target.value }))}>{REGIONS.map((option) => <option key={option}>{option}</option>)}</select></Field>
                <Field label="Rig Type"><select value={filters.type} onChange={(event) => setFilters((current) => ({ ...current, type: event.target.value }))}>{RIG_TYPES.map((option) => <option key={option}>{option}</option>)}</select></Field>
                <Field label="Status"><select value={filters.status} onChange={(event) => setFilters((current) => ({ ...current, status: event.target.value }))}>{STATUSES.map((option) => <option key={option}>{option}</option>)}</select></Field>
                <Field label="Search"><input value={filters.search} onChange={(event) => setFilters((current) => ({ ...current, search: event.target.value }))} /></Field>
                <label className="field" style={{ minWidth: 120 }}>
                  <span className="field-label">Flagged only</span>
                  <input type="checkbox" checked={filters.flaggedOnly} onChange={(event) => setFilters((current) => ({ ...current, flaggedOnly: event.target.checked }))} />
                </label>
              </div>
              <button className="button primary" onClick={() => setModal("rig")}>Add Rig</button>
            </div>
            <div className="panel" style={{ marginTop: 12 }}>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Flag</th>
                      <th>Rig</th>
                      <th>Type</th>
                      <th>Contractor</th>
                      <th>Operator</th>
                      <th>Region</th>
                      <th>Asset</th>
                      <th>Status</th>
                      <th>End Date</th>
                      <th>Day Rate</th>
                      <th>Pipe</th>
                      <th>Next</th>
                      <th>Source</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRigs.map((rig) => (
                      <tr key={rig.id}>
                        <td>{rig.flagged ? "⚑" : ""}</td>
                        <td>{rig.name}<div className="footer-note">{rig.id}</div></td>
                        <td>{rig.type}</td>
                        <td style={{ color: "#8b5cf6" }}>{rig.contractor || "—"}</td>
                        <td style={{ color: "#f59e0b" }}>{rig.operator}</td>
                        <td>{rig.region}</td>
                        <td>{rig.asset}</td>
                        <td><span className="status-dot" style={{ background: statusColor(rig.status), marginRight: 6 }} />{rig.status}</td>
                        <td>{rig.contractEnd || "—"}</td>
                        <td>{rig.dayRate > 0 ? `$${Math.round(rig.dayRate / 1000)}K` : "—"}</td>
                        <td>{rig.pipeSize || "—"}</td>
                        <td>{rig.nextAssignment || "—"}</td>
                        <td>{rig.source}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="footer-note">Showing {filteredRigs.length} of {rigs.length}</div>
            </div>
          </div>
        ) : null}

        {tab === "triggers" ? (
          <div>
            <div className="toolbar-wrap">
              <div className="muted">Rig movements signaling surplus pipe opportunities.</div>
              <button className="button primary" onClick={() => setModal("trigger")}>Log Trigger</button>
            </div>
            <div style={{ marginTop: 12, display: "grid", gap: 6 }}>
              {triggers.map((trigger) => (
                <div
                  className="panel"
                  key={trigger.id}
                  style={{ borderLeft: `3px solid ${opportunityColor(trigger.opportunity)}`, cursor: "pointer" }}
                  onClick={() => setExpandedTrigger((current) => current === trigger.id ? null : trigger.id)}
                >
                  <div className="list-row" style={{ padding: 0 }}>
                    <div>
                      <div>{trigger.rig} <span className="muted">·</span> <span style={{ color: "#f59e0b" }}>{trigger.operator}</span></div>
                      <div className="footer-note">{trigger.fromAsset} → {trigger.toAsset || "No assignment"} · {trigger.region}</div>
                    </div>
                    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                      <span className="badge" style={{ color: opportunityColor(trigger.opportunity) }}>{trigger.opportunity}</span>
                      <span className="footer-note">{trigger.date}</span>
                    </div>
                  </div>
                  {expandedTrigger === trigger.id ? (
                    <div className="job-body">
                      <div className="footer-note">Pipe Sizes</div>
                      <div>{trigger.pipeSizes}</div>
                      <div className="footer-note" style={{ marginTop: 10 }}>Next Operator</div>
                      <div>{trigger.toOperator || "—"}</div>
                      <div className="footer-note" style={{ marginTop: 10 }}>Action</div>
                      <div>{trigger.action}</div>
                      <div className="footer-note" style={{ marginTop: 10 }}>Notes</div>
                      <div className="job-summary">{trigger.notes}</div>
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {tab === "operators" ? (
          <div className="panel">
            <div className="section-title">Operators Ranked By Surplus Opportunity</div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Operator</th>
                    <th>Rigs</th>
                    <th>Moving</th>
                    <th>Idle</th>
                    <th>Triggers</th>
                    <th>Contractors</th>
                    <th>Regions</th>
                    <th>Priority</th>
                  </tr>
                </thead>
                <tbody>
                  {operators.map((operator, index) => (
                    <tr key={operator.name}>
                      <td>#{index + 1}</td>
                      <td>{operator.name}</td>
                      <td>{operator.rigs}</td>
                      <td>{operator.moving}</td>
                      <td>{operator.stacked}</td>
                      <td>{operator.triggers}</td>
                      <td>{operator.contractors.join(", ")}</td>
                      <td>{operator.regions.join(", ")}</td>
                      <td>{operator.priorityScore}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}

        {tab === "export" ? (
          <div>
            <div className="muted" style={{ marginBottom: 12 }}>
              CSV exports are generated server-side so they are reproducible and auditable.
            </div>
            <div className="export-grid">
              {[
                ["triggers", "Trigger Log", `${triggers.length} rig movement triggers with opportunity ratings and notes.`],
                ["rigs", "Rig Fleet", `${rigs.length} rigs with operator, contractor, contract, and source fields.`],
                ["operators", "Operator Rankings", `${operators.length} operators ranked by opportunity score.`]
              ].map(([key, title, description]) => (
                <div className="export-card" key={key} style={{ padding: 18 }}>
                  <div style={{ fontWeight: 700 }}>{title}</div>
                  <div className="footer-note" style={{ marginTop: 8 }}>{description}</div>
                  <div className="toolbar" style={{ marginTop: 12 }}>
                    <button className="button primary" onClick={() => { window.location.href = `/api/export/${key}`; }}>Download CSV</button>
                  </div>
                </div>
              ))}
            </div>
            <div className="panel" style={{ marginTop: 12 }}>
              <div className="section-title">Keap Import Guide</div>
              <div className="job-summary">
                1. Download the CSV.
                {"\n"}2. In Keap, open Contacts → Import.
                {"\n"}3. Map Company to Company, Tag to Tags, and Note to Contact Notes.
                {"\n"}4. Map rig-specific columns to your custom fields.
                {"\n"}5. Use the Data Source column to distinguish AI imports from manual rows.
              </div>
            </div>
          </div>
        ) : null}
      </main>

      {modal === "rig" ? <AddModal type="rig" onClose={() => setModal(null)} onSubmit={submitRig} /> : null}
      {modal === "trigger" ? <AddModal type="trigger" onClose={() => setModal(null)} onSubmit={submitTrigger} /> : null}
    </div>
  );
}
