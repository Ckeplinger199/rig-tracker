import { useState, useEffect, useMemo, useCallback, useRef } from "react";

const REGIONS = ["All","Gulf of Mexico","North Sea","West Africa","Southeast Asia","Middle East","Brazil","Australia","Global"];
const RIG_TYPES = ["All","Drillship","Semi-Submersible","Jack-Up","Platform Rig"];
const STATUSES = ["All","Active","Moving","Stacked","Under Contract","Available","Warm Stacked","Cold Stacked"];

const CONTRACTORS = [
  { name: "Transocean", ticker: "RIG", url: "transocean.com", focus: "Ultra-deepwater drillships & semis" },
  { name: "Valaris", ticker: "VAL", url: "valaris.com", focus: "Full spectrum: drillships, semis, jack-ups" },
  { name: "Noble Corporation", ticker: "NE", url: "noblecorp.com", focus: "Drillships & jack-ups" },
  { name: "Seadrill", ticker: "SDRL", url: "seadrill.com", focus: "Deepwater drillships & semis" },
  { name: "Diamond Offshore", ticker: "DO", url: "diamondoffshore.com", focus: "Deepwater semis & drillships" },
  { name: "Borr Drilling", ticker: "BORR", url: "borrdrilling.com", focus: "Premium jack-ups" },
  { name: "Shelf Drilling", ticker: "Private", url: "shelfdrilling.com", focus: "Shallow-water jack-ups" },
  { name: "ADES Holding", ticker: "ADES.AB", url: "adesholding.com", focus: "Middle East & Africa jack-ups" },
  { name: "Saipem", ticker: "SPM.MI", url: "saipem.com", focus: "Deepwater drillships" },
  { name: "COSL", ticker: "2883.HK", url: "cosl.com.cn", focus: "China & Southeast Asia" },
  { name: "Stena Drilling", ticker: "Private", url: "stenadrilling.com", focus: "Drillships" },
];

const OPERATORS = [
  { name: "Shell", ticker: "SHEL" }, { name: "BP", ticker: "BP" }, { name: "ExxonMobil", ticker: "XOM" },
  { name: "Chevron", ticker: "CVX" }, { name: "TotalEnergies", ticker: "TTE" }, { name: "Equinor", ticker: "EQNR" },
  { name: "Petrobras", ticker: "PBR" }, { name: "Saudi Aramco", ticker: "2222.SR" }, { name: "ADNOC", ticker: "Private" },
  { name: "ConocoPhillips", ticker: "COP" }, { name: "Eni", ticker: "ENI.MI" }, { name: "Woodside", ticker: "WDS" },
  { name: "Harbour Energy", ticker: "HBR.L" }, { name: "ONGC", ticker: "ONGC.NS" }, { name: "Petronas", ticker: "Private" },
  { name: "Hess", ticker: "HES" }, { name: "Murphy Oil", ticker: "MUR" }, { name: "Kosmos Energy", ticker: "KOS" },
];

const SAMPLE_RIGS = [
  { id: "RIG-001", name: "Deepwater Horizon II", type: "Drillship", operator: "Shell", contractor: "Transocean", region: "Gulf of Mexico", asset: "Mars-Ursa Basin", status: "Active", contractEnd: "2026-06-15", nextAssignment: "", dayRate: 485000, waterDepth: "8,200 ft", pipeSize: '13⅜", 9⅝"', flagged: false, source: "Manual" },
  { id: "RIG-002", name: "Ocean Valor", type: "Semi-Submersible", operator: "BP", contractor: "Diamond Offshore", region: "North Sea", asset: "Clair Ridge", status: "Moving", contractEnd: "2026-03-28", nextAssignment: "TotalEnergies - Laggan-Tormore", dayRate: 390000, waterDepth: "4,600 ft", pipeSize: '20", 13⅜"', flagged: true, source: "Manual" },
  { id: "RIG-003", name: "Maersk Venturer", type: "Drillship", operator: "TotalEnergies", contractor: "Noble Corporation", region: "West Africa", asset: "Egina FPSO", status: "Active", contractEnd: "2026-09-01", nextAssignment: "", dayRate: 510000, waterDepth: "5,100 ft", pipeSize: '9⅝", 7"', flagged: false, source: "Manual" },
  { id: "RIG-004", name: "Noble Pioneer", type: "Jack-Up", operator: "Saudi Aramco", contractor: "Noble Corporation", region: "Middle East", asset: "Safaniya Field", status: "Under Contract", contractEnd: "2027-01-20", nextAssignment: "", dayRate: 165000, waterDepth: "210 ft", pipeSize: '9⅝", 7", 4½"', flagged: false, source: "Manual" },
  { id: "RIG-005", name: "Valaris DS-17", type: "Drillship", operator: "Chevron", contractor: "Valaris", region: "Gulf of Mexico", asset: "Anchor Project", status: "Moving", contractEnd: "2026-04-10", nextAssignment: "ExxonMobil - Whiptail (Guyana)", dayRate: 520000, waterDepth: "9,600 ft", pipeSize: '16", 13⅜", 9⅝"', flagged: true, source: "Manual" },
  { id: "RIG-006", name: "Stena DrillMAX", type: "Drillship", operator: "Petrobras", contractor: "Stena Drilling", region: "Brazil", asset: "Búzios Pre-Salt", status: "Active", contractEnd: "2026-12-30", nextAssignment: "", dayRate: 475000, waterDepth: "6,500 ft", pipeSize: '9⅝", 7"', flagged: false, source: "Manual" },
  { id: "RIG-007", name: "West Mira", type: "Semi-Submersible", operator: "Equinor", contractor: "Seadrill", region: "North Sea", asset: "Johan Sverdrup Phase 2", status: "Moving", contractEnd: "2026-03-15", nextAssignment: "Wintershall Dea - Dvalin North", dayRate: 410000, waterDepth: "3,800 ft", pipeSize: '13⅜", 9⅝", 7"', flagged: true, source: "Manual" },
  { id: "RIG-008", name: "Ensco 120", type: "Jack-Up", operator: "ADNOC", contractor: "Valaris", region: "Middle East", asset: "Upper Zakum", status: "Active", contractEnd: "2026-08-22", nextAssignment: "", dayRate: 155000, waterDepth: "180 ft", pipeSize: '7", 4½"', flagged: false, source: "Manual" },
  { id: "RIG-009", name: "Transocean Endurance", type: "Semi-Submersible", operator: "BP", contractor: "Transocean", region: "Gulf of Mexico", asset: "Atlantis Phase 3", status: "Stacked", contractEnd: "2026-03-01", nextAssignment: "", dayRate: 0, waterDepth: "7,100 ft", pipeSize: '13⅜", 9⅝"', flagged: true, source: "Manual" },
  { id: "RIG-010", name: "Diamond Pathfinder", type: "Drillship", operator: "ExxonMobil", contractor: "Diamond Offshore", region: "Southeast Asia", asset: "Tuna Block (Vietnam)", status: "Active", contractEnd: "2026-11-15", nextAssignment: "", dayRate: 445000, waterDepth: "4,200 ft", pipeSize: '9⅝", 7"', flagged: false, source: "Manual" },
  { id: "RIG-011", name: "Borr Norve", type: "Jack-Up", operator: "Harbour Energy", contractor: "Borr Drilling", region: "North Sea", asset: "Tolmount East", status: "Available", contractEnd: "2026-02-28", nextAssignment: "", dayRate: 0, waterDepth: "250 ft", pipeSize: '9⅝", 7", 4½"', flagged: true, source: "Manual" },
  { id: "RIG-012", name: "Pacific Bora", type: "Semi-Submersible", operator: "Woodside", contractor: "Valaris", region: "Australia", asset: "Scarborough Gas", status: "Under Contract", contractEnd: "2026-10-05", nextAssignment: "", dayRate: 380000, waterDepth: "3,100 ft", pipeSize: '13⅜", 9⅝"', flagged: false, source: "Manual" },
  { id: "RIG-013", name: "Seadrill West Jupiter", type: "Drillship", operator: "Petrobras", contractor: "Seadrill", region: "Brazil", asset: "Mero Pre-Salt", status: "Active", contractEnd: "2026-07-20", nextAssignment: "", dayRate: 490000, waterDepth: "7,000 ft", pipeSize: '9⅝", 7"', flagged: false, source: "Manual" },
  { id: "RIG-014", name: "Shelf Drilling Tenacious", type: "Jack-Up", operator: "ONGC", contractor: "Shelf Drilling", region: "Southeast Asia", asset: "Mumbai High", status: "Moving", contractEnd: "2026-04-02", nextAssignment: "Petronas - SK408 (Sarawak)", dayRate: 125000, waterDepth: "190 ft", pipeSize: '7", 4½"', flagged: true, source: "Manual" },
  { id: "RIG-015", name: "Transocean Deepwater Titan", type: "Drillship", operator: "Chevron", contractor: "Transocean", region: "Gulf of Mexico", asset: "Ballymore", status: "Available", contractEnd: "2026-03-05", nextAssignment: "", dayRate: 0, waterDepth: "10,200 ft", pipeSize: '16", 13⅜", 9⅝", 7"', flagged: true, source: "Manual" },
];

const TRIGGER_LOG = [
  { id: "TRG-001", date: "2026-03-20", rig: "Ocean Valor", operator: "BP", fromAsset: "Clair Ridge", toOperator: "TotalEnergies", toAsset: "Laggan-Tormore", region: "North Sea", opportunity: "High", pipeSizes: '20", 13⅜"', notes: "BP likely liquidating excess 20\" casing from deepwater completions. Contact BP procurement Edinburgh.", action: "Call" },
  { id: "TRG-002", date: "2026-03-19", rig: "Valaris DS-17", operator: "Chevron", fromAsset: "Anchor Project", toOperator: "ExxonMobil", toAsset: "Whiptail (Guyana)", region: "Gulf of Mexico", opportunity: "Medium", pipeSizes: '16", 13⅜", 9⅝"', notes: "HPHT project winding down. Specialty 20K-rated pipe may become available. Check with Chevron supply chain Houston.", action: "Email" },
  { id: "TRG-003", date: "2026-03-18", rig: "West Mira", operator: "Equinor", fromAsset: "Johan Sverdrup Phase 2", toOperator: "Wintershall Dea", toAsset: "Dvalin North", region: "North Sea", opportunity: "High", pipeSizes: '13⅜", 9⅝", 7"', notes: "Major development complete. Equinor historically sells surplus through Stavanger office. Large volumes expected.", action: "Call" },
  { id: "TRG-004", date: "2026-03-17", rig: "Transocean Endurance", operator: "BP", fromAsset: "Atlantis Phase 3", toOperator: "—", toAsset: "Stacked", region: "Gulf of Mexico", opportunity: "Very High", pipeSizes: '13⅜", 9⅝"', notes: "Rig stacked = project complete + no follow-on. BP will need to offload all remaining tubulars. Priority contact.", action: "Visit" },
  { id: "TRG-005", date: "2026-03-16", rig: "Borr Norve", operator: "Harbour Energy", fromAsset: "Tolmount East", toOperator: "—", toAsset: "Available (no contract)", region: "North Sea", opportunity: "High", pipeSizes: '9⅝", 7", 4½"', notes: "Harbour Energy divesting UK North Sea assets. All surplus inventory likely for sale. Multiple pipe sizes available.", action: "Call" },
  { id: "TRG-006", date: "2026-03-15", rig: "Transocean Deepwater Titan", operator: "Chevron", fromAsset: "Ballymore", toOperator: "—", toAsset: "Available (no contract)", region: "Gulf of Mexico", opportunity: "Very High", pipeSizes: '16", 13⅜", 9⅝", 7"', notes: "Ultra-deepwater completion finished. Full string of HPHT tubulars likely surplus. Premium connection pipe. High value.", action: "Visit" },
  { id: "TRG-007", date: "2026-03-14", rig: "Shelf Drilling Tenacious", operator: "ONGC", fromAsset: "Mumbai High", toOperator: "Petronas", toAsset: "SK408 (Sarawak)", region: "Southeast Asia", opportunity: "Low", pipeSizes: '7", 4½"', notes: "Smaller diameter commodity pipe. Lower margins but ONGC may have volume. Regional logistics challenging.", action: "Email" },
];

const statusColor = s => ({ Active:"#22c55e", Moving:"#f59e0b", Stacked:"#ef4444", "Under Contract":"#3b82f6", Available:"#a855f7", "Warm Stacked":"#f97316", "Cold Stacked":"#6b7280" }[s] || "#6b7280");
const opportunityColor = o => ({ "Very High":"#dc2626", High:"#f59e0b", Medium:"#3b82f6", Low:"#6b7280" }[o] || "#6b7280");
const actionIcon = a => ({ Call:"📞", Email:"✉️", Visit:"🤝" }[a] || "📋");
const srcBadge = s => ({ "AI Research":"#a855f7", "Fleet Report":"#3b82f6", "Earnings Call":"#22c55e", Manual:"#6b7280", "Operator Website":"#f59e0b" }[s] || "#6b7280");

const F = "'IBM Plex Mono','Courier New',monospace";
const TH = { padding:"10px 12px", textAlign:"left", fontSize:10, textTransform:"uppercase", letterSpacing:"0.1em", color:"#6b7280", borderBottom:"1px solid #1e2328", fontWeight:600, fontFamily:F };
const TD = { padding:"10px 12px", fontSize:12, borderBottom:"1px solid #0f1114", color:"#c9cdd3", fontFamily:F };

function StatCard({ label, value, sub, accent }) {
  return (
    <div style={{ background:"#111416", border:"1px solid #1e2328", borderTop:`2px solid ${accent||"#f59e0b"}`, padding:"18px 20px", minWidth:140 }}>
      <div style={{ fontSize:10, textTransform:"uppercase", letterSpacing:"0.1em", color:"#6b7280", marginBottom:6, fontFamily:F }}>{label}</div>
      <div style={{ fontSize:26, fontWeight:700, color:"#e5e7eb", fontFamily:F, lineHeight:1 }}>{value}</div>
      {sub && <div style={{ fontSize:10, color:"#6b7280", marginTop:6, fontFamily:F }}>{sub}</div>}
    </div>
  );
}

function PulseIndicator({ active }) {
  return <span style={{ display:"inline-block", width:8, height:8, borderRadius:"50%", background: active ? "#22c55e" : "#6b7280", boxShadow: active ? "0 0 8px #22c55e" : "none", animation: active ? "pulse 2s infinite" : "none" }} />;
}

function ResearchAgent({ rigs, setRigs, triggers, setTriggers }) {
  const [searchType, setSearchType] = useState("contractor_fleet");
  const [selectedContractor, setSelectedContractor] = useState(CONTRACTORS[0].name);
  const [selectedOperator, setSelectedOperator] = useState(OPERATORS[0].name);
  const [customQuery, setCustomQuery] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const buildPrompt = () => {
    if (searchType === "contractor_fleet") {
      const c = CONTRACTORS.find(x => x.name === selectedContractor);
      return `Search for the latest ${selectedContractor} (ticker: ${c?.ticker}) offshore drilling rig fleet status report, contract backlog, or investor presentation from their website (${c?.url}) or recent SEC filings/earnings releases. I need:

1. List of all rigs in their fleet with current status (contracted, available, stacked, warm-stacked, cold-stacked)
2. For contracted rigs: the operator/customer name, contract end date, day rate if disclosed, and the field/asset/location
3. Any rigs that are finishing contracts soon (within 6 months) or transitioning between operators
4. Any new contract awards or extensions recently announced
5. Rig types (drillship, semi-submersible, jack-up) and water depth ratings

Format your response as a structured report. For each rig, provide: Rig Name | Type | Status | Operator | Region | Contract End | Day Rate | Notes about upcoming changes. Flag any rigs that are between contracts or about to come off contract — these represent surplus pipe buying opportunities.`;
    }
    if (searchType === "operator_earnings") {
      const o = OPERATORS.find(x => x.name === selectedOperator);
      return `Search for the latest ${selectedOperator} (ticker: ${o?.ticker}) earnings call transcript, investor presentation, or operations update. Focus on:

1. Their drilling program — how many rigs are they running? Any plans to add or drop rigs?
2. Specific field developments mentioned — which projects are ramping up, winding down, or being deferred?
3. Any mentions of well completions finishing, fields reaching first oil/gas, or projects being shelved
4. Capital expenditure changes that might signal scaling back drilling operations
5. Any specific rig contractor names mentioned and contract details
6. Regions where they're expanding or contracting operations

I'm tracking this to identify surplus OCTG (oil country tubular goods) / pipe buying opportunities. When an operator finishes a drilling campaign or drops a rig, they often have surplus casing and tubing to sell. Flag any signals that suggest ${selectedOperator} might have surplus pipe inventory.`;
    }
    if (searchType === "operator_website") {
      const o = OPERATORS.find(x => x.name === selectedOperator);
      return `Search the ${selectedOperator} website operations page, project portfolio, or asset information. Look for:

1. Active drilling projects and fields currently being developed
2. Any projects listed as "completed" or in "production phase" (meaning drilling is done — surplus pipe likely)
3. Exploration campaigns and their status
4. Decommissioning activities (operators sell off remaining inventory)
5. Any "operations update" or "project status" pages with current drilling activity

Also search for any recent ${selectedOperator} press releases about drilling milestones, project completions, or rig releases. These are key indicators of surplus OCTG pipe availability.`;
    }
    if (searchType === "market_intel") {
      return `Search for the latest offshore drilling rig market intelligence, fleet utilization data, and contract fixtures from sources like Westwood Global Energy, Rigzone, Offshore Magazine, IHS Markit, or Rystad Energy. I need:

1. Current global offshore rig utilization rates by type (drillship, semi-sub, jack-up)
2. Recent contract fixtures and awards (which operator hired which rig, for how long, at what day rate)
3. Any rigs recently released from contracts, stacked, or scrapped
4. Regional market trends — which basins are seeing more/less drilling activity
5. Day rate trends and forecasts
6. Any notable rig movements between regions

Focus on the most recent data available. This information helps identify where surplus OCTG pipe may become available as rigs finish campaigns.`;
    }
    return customQuery || "Search for recent offshore rig contract updates and fleet status changes in the global drilling market.";
  };

  const runSearch = async () => {
    setLoading(true);
    setError(null);
    const prompt = buildPrompt();
    const label = searchType === "contractor_fleet" ? `${selectedContractor} Fleet Report`
      : searchType === "operator_earnings" ? `${selectedOperator} Earnings Intel`
      : searchType === "operator_website" ? `${selectedOperator} Operations`
      : searchType === "market_intel" ? "Market Intelligence"
      : "Custom Query";

    try {
      const reqBody = {
        model: "claude-sonnet-4-20250514",
        max_tokens: 16000,
        tools: [{ type: "web_search_20250305", name: "web_search" }],
        messages: [{ role: "user", content: prompt }]
      };

      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(reqBody)
      });

      const rawText = await response.text();

      if (!response.ok) {
        let errMsg = `API returned ${response.status}`;
        try {
          const errData = JSON.parse(rawText);
          errMsg = errData?.error?.message || errMsg + ": " + rawText.slice(0, 300);
        } catch (_) {
          errMsg += ": " + rawText.slice(0, 300);
        }
        throw new Error(errMsg);
      }

      let data;
      try {
        data = JSON.parse(rawText);
      } catch (_) {
        throw new Error("Failed to parse API response as JSON: " + rawText.slice(0, 300));
      }

      if (data.error) {
        throw new Error(data.error.message || JSON.stringify(data.error));
      }

      const content = data.content || [];
      const allText = [];

      for (const block of content) {
        if (block.type === "text" && block.text) {
          allText.push(block.text);
        }
        if (block.type === "web_search_tool_result" && block.content) {
          for (const item of block.content) {
            if (item.type === "web_search_result" && item.title && item.url) {
              allText.push(`[Source: ${item.title}](${item.url})`);
            }
          }
        }
      }

      const fullText = allText.join("\n\n").trim();

      if (!fullText) {
        const blockTypes = content.map(b => b.type).join(", ");
        throw new Error(`Search returned ${content.length} block(s) [${blockTypes}] but no extractable text. stop_reason: ${data.stop_reason || "unknown"}`);
      }

      const entry = { id: `RES-${Date.now()}`, timestamp: new Date().toISOString(), label, type: searchType, text: fullText, parsed: false };
      setResults(prev => [entry, ...prev]);
    } catch (err) {
      setError(err.message || "Search failed. Please try again.");
    }
    setLoading(false);
  };

  const parseAndImport = async (resultText, resultId) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 8000,
          messages: [{
            role: "user",
            content: `Parse the following offshore rig research into structured JSON. Extract every rig mentioned and return ONLY valid JSON with no markdown backticks, preamble, or extra text.

Return this exact structure:
{
  "rigs": [
    {
      "name": "rig name",
      "type": "Drillship|Semi-Submersible|Jack-Up|Platform Rig",
      "contractor": "drilling contractor name",
      "operator": "oil company operating the rig",
      "region": "Gulf of Mexico|North Sea|West Africa|Southeast Asia|Middle East|Brazil|Australia|Global",
      "asset": "field or project name",
      "status": "Active|Moving|Stacked|Under Contract|Available|Warm Stacked|Cold Stacked",
      "contractEnd": "YYYY-MM-DD or empty string",
      "nextAssignment": "next operator/project or empty string",
      "dayRate": number or 0,
      "waterDepth": "depth string or empty",
      "pipeSize": "pipe sizes or empty",
      "notes": "any relevant notes about surplus pipe opportunity"
    }
  ],
  "triggers": [
    {
      "rig": "rig name",
      "operator": "operator name",
      "fromAsset": "current/previous asset",
      "toOperator": "next operator or dash",
      "toAsset": "next asset or Available/Stacked",
      "region": "region",
      "opportunity": "Very High|High|Medium|Low",
      "pipeSizes": "estimated pipe sizes based on rig type and water depth",
      "notes": "why this is a surplus pipe opportunity",
      "action": "Call|Email|Visit"
    }
  ]
}

Rules for triggers: Create a trigger for any rig finishing a contract, moving between operators, stacked, or available.
- "Very High" = rig stacked/cold stacked with no follow-on (operator will liquidate inventory)
- "High" = rig finishing contract within 3 months or moving to different operator  
- "Medium" = rig finishing contract within 6 months
- "Low" = rig has follow-on contract with same operator
Estimate pipe sizes: deepwater (>3000ft) = 16", 13⅜", 9⅝", 7"; mid-water = 13⅜", 9⅝", 7"; shallow (<500ft) = 9⅝", 7", 4½"

Research text:
${resultText}`
          }]
        })
      });
      const data = await response.json();

      if (data.error) {
        throw new Error(data.error.message || JSON.stringify(data.error));
      }

      const text = (data.content || []).filter(b => b.type === "text").map(b => b.text).join("");
      const clean = text.replace(/```json|```/g, "").trim();

      if (!clean) throw new Error("No parseable content returned. Try running the search again.");

      let parsed;
      try {
        parsed = JSON.parse(clean);
      } catch (jsonErr) {
        const jsonMatch = clean.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          parsed = JSON.parse(jsonMatch[0]);
        } else {
          throw new Error("Could not extract valid JSON from the response. Try running the search again.");
        }
      }

      let importedRigs = 0, importedTriggers = 0;
      if (parsed.rigs?.length) {
        const newRigs = parsed.rigs.map((r, i) => ({
          ...r, id: `AI-${Date.now()}-${i}`, dayRate: r.dayRate || 0,
          flagged: ["Moving","Stacked","Available","Warm Stacked","Cold Stacked"].includes(r.status),
          source: "AI Research"
        }));
        setRigs(prev => {
          const names = new Set(prev.map(r => r.name.toLowerCase()));
          const unique = newRigs.filter(r => !names.has(r.name.toLowerCase()));
          importedRigs = unique.length;
          return [...prev, ...unique];
        });
        importedRigs = newRigs.length;
      }
      if (parsed.triggers?.length) {
        const newTrg = parsed.triggers.map((t, i) => ({ ...t, id: `ATRG-${Date.now()}-${i}`, date: new Date().toISOString().slice(0, 10) }));
        setTriggers(prev => [...newTrg, ...prev]);
        importedTriggers = newTrg.length;
      }
      setResults(prev => prev.map(r => r.id === resultId ? { ...r, parsed: true, importedRigs, importedTriggers } : r));
    } catch (err) {
      setError("Failed to parse results: " + (err.message || "Unknown error"));
    }
    setLoading(false);
  };

  const searchTypes = [
    { key: "contractor_fleet", label: "Contractor Fleet", icon: "🚢", desc: "Fleet status from drilling contractor reports" },
    { key: "operator_earnings", label: "Operator Earnings", icon: "📊", desc: "Mine earnings calls for drilling intel" },
    { key: "operator_website", label: "Operator Ops", icon: "🌐", desc: "Scan operator websites for project status" },
    { key: "market_intel", label: "Market Intel", icon: "📡", desc: "Rig utilization & fixture data" },
    { key: "custom", label: "Custom", icon: "🔍", desc: "Write your own research query" },
  ];

  return (
    <div>
      {/* Source buttons */}
      <div style={{ display:"flex", gap:6, marginBottom:18 }}>
        {searchTypes.map(st => (
          <button key={st.key} onClick={() => setSearchType(st.key)} style={{
            flex:1, background: searchType===st.key ? "#1a1d22" : "#111416",
            border: searchType===st.key ? "1px solid #f59e0b" : "1px solid #1e2328",
            padding:"14px 8px", cursor:"pointer", textAlign:"center", transition:"all 0.15s",
            borderBottom: searchType===st.key ? "2px solid #f59e0b" : "2px solid transparent"
          }}>
            <div style={{ fontSize:20, marginBottom:4 }}>{st.icon}</div>
            <div style={{ fontSize:9, fontWeight:700, color: searchType===st.key ? "#f59e0b" : "#e5e7eb", textTransform:"uppercase", letterSpacing:"0.06em", fontFamily:F }}>{st.label}</div>
            <div style={{ fontSize:8, color:"#6b7280", marginTop:3, fontFamily:F, lineHeight:1.3 }}>{st.desc}</div>
          </button>
        ))}
      </div>

      {/* Controls */}
      <div style={{ background:"#111416", border:"1px solid #1e2328", padding:18, marginBottom:14 }}>
        <div style={{ display:"flex", gap:12, alignItems:"flex-end", flexWrap:"wrap" }}>
          {searchType === "contractor_fleet" && (
            <div style={{ flex:1, minWidth:280 }}>
              <label style={{ fontSize:9, textTransform:"uppercase", letterSpacing:"0.08em", color:"#6b7280", fontFamily:F, display:"block", marginBottom:4 }}>Drilling Contractor</label>
              <select value={selectedContractor} onChange={e => setSelectedContractor(e.target.value)} style={{ width:"100%", background:"#0a0c0e", border:"1px solid #1e2328", color:"#e5e7eb", padding:"10px 12px", fontSize:12, fontFamily:F, outline:"none" }}>
                {CONTRACTORS.map(c => <option key={c.name} value={c.name}>{c.name} ({c.ticker}) — {c.focus}</option>)}
              </select>
            </div>
          )}
          {(searchType === "operator_earnings" || searchType === "operator_website") && (
            <div style={{ flex:1, minWidth:280 }}>
              <label style={{ fontSize:9, textTransform:"uppercase", letterSpacing:"0.08em", color:"#6b7280", fontFamily:F, display:"block", marginBottom:4 }}>
                {searchType === "operator_earnings" ? "Operator (Earnings Call)" : "Operator (Website/Ops)"}
              </label>
              <select value={selectedOperator} onChange={e => setSelectedOperator(e.target.value)} style={{ width:"100%", background:"#0a0c0e", border:"1px solid #1e2328", color:"#e5e7eb", padding:"10px 12px", fontSize:12, fontFamily:F, outline:"none" }}>
                {OPERATORS.map(o => <option key={o.name} value={o.name}>{o.name} ({o.ticker})</option>)}
              </select>
            </div>
          )}
          {searchType === "custom" && (
            <div style={{ flex:1 }}>
              <label style={{ fontSize:9, textTransform:"uppercase", letterSpacing:"0.08em", color:"#6b7280", fontFamily:F, display:"block", marginBottom:4 }}>Research Query</label>
              <textarea value={customQuery} onChange={e => setCustomQuery(e.target.value)} rows={3}
                placeholder="e.g. Find all Transocean rigs coming off contract in the Gulf of Mexico in the next 6 months..."
                style={{ width:"100%", background:"#0a0c0e", border:"1px solid #1e2328", color:"#e5e7eb", padding:"10px 12px", fontSize:11, fontFamily:F, outline:"none", resize:"vertical", boxSizing:"border-box" }} />
            </div>
          )}
          {searchType === "market_intel" && (
            <div style={{ flex:1, fontSize:11, color:"#9ca3af", fontFamily:F, lineHeight:1.6, padding:"4px 0" }}>
              Will search Rigzone, Westwood, Rystad Energy, IHS Markit, and industry sources for the latest rig utilization rates, contract fixtures, day rates, and regional activity trends.
            </div>
          )}
          <button onClick={runSearch} disabled={loading} style={{
            background: loading ? "#374151" : "#f59e0b", border:"none", color: loading ? "#9ca3af" : "#0a0c0e",
            padding:"10px 28px", cursor: loading ? "wait" : "pointer", fontFamily:F, fontSize:11, fontWeight:700,
            letterSpacing:"0.06em", whiteSpace:"nowrap", minHeight:44, transition:"all 0.15s"
          }}>
            {loading ? "⟳ SEARCHING..." : "RUN SEARCH"}
          </button>
        </div>
        {searchType === "contractor_fleet" && (
          <div style={{ marginTop:10, fontSize:9, color:"#4b5563", fontFamily:F, lineHeight:1.5, borderTop:"1px solid #1a1d22", paddingTop:8 }}>
            Sources: {selectedContractor} investor relations page, fleet status PDF, SEC quarterly filings (10-Q/10-K), recent press releases, and earnings call transcripts.
          </div>
        )}
        {(searchType === "operator_earnings") && (
          <div style={{ marginTop:10, fontSize:9, color:"#4b5563", fontFamily:F, lineHeight:1.5, borderTop:"1px solid #1a1d22", paddingTop:8 }}>
            Sources: {selectedOperator} latest earnings call transcript, investor day presentations, capital allocation updates, and analyst Q&A commentary on drilling programs.
          </div>
        )}
        {searchType === "operator_website" && (
          <div style={{ marginTop:10, fontSize:9, color:"#4b5563", fontFamily:F, lineHeight:1.5, borderTop:"1px solid #1a1d22", paddingTop:8 }}>
            Sources: {selectedOperator} operations page, project portfolio, press releases on drilling milestones, field development updates, and decommissioning notices.
          </div>
        )}
      </div>

      {error && (
        <div style={{ background:"#1c0a0a", border:"1px solid #7f1d1d", padding:"12px 16px", marginBottom:14, fontSize:10, color:"#fca5a5", fontFamily:F, display:"flex", justifyContent:"space-between", alignItems:"flex-start", gap:10, maxHeight:120, overflowY:"auto" }}>
          <span style={{ whiteSpace:"pre-wrap", wordBreak:"break-word" }}>⚠ {error}</span>
          <button onClick={() => setError(null)} style={{ background:"transparent", border:"none", color:"#fca5a5", cursor:"pointer", fontFamily:F, flexShrink:0 }}>✕</button>
        </div>
      )}

      {loading && (
        <div style={{ background:"#111416", border:"1px solid #1e2328", padding:36, textAlign:"center", marginBottom:14 }}>
          <style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>
          <div style={{ fontSize:24, color:"#f59e0b", marginBottom:10 }}><span style={{ display:"inline-block", animation:"spin 1s linear infinite" }}>⟳</span></div>
          <div style={{ fontSize:12, color:"#f59e0b", fontFamily:F, marginBottom:6 }}>AI AGENT SEARCHING WEB SOURCES</div>
          <div style={{ fontSize:10, color:"#6b7280", fontFamily:F }}>Crawling fleet reports, SEC filings, earnings transcripts, and operator websites. Multi-turn search — may take 30–60 seconds.</div>
        </div>
      )}

      {/* Results */}
      {results.map(r => (
        <div key={r.id} style={{ background:"#111416", border:"1px solid #1e2328", marginBottom:10, borderLeft: r.parsed ? "3px solid #22c55e" : "3px solid #a855f7" }}>
          <div style={{ padding:"12px 16px", display:"flex", justifyContent:"space-between", alignItems:"center", borderBottom:"1px solid #1a1d22" }}>
            <div>
              <div style={{ fontSize:12, fontWeight:600, color:"#e5e7eb", fontFamily:F, display:"flex", alignItems:"center", gap:8 }}>
                {r.label}
                <span style={{ fontSize:8, padding:"2px 6px", background: r.parsed ? "#22c55e22" : "#a855f722", color: r.parsed ? "#22c55e" : "#a855f7" }}>
                  {r.parsed ? "IMPORTED" : "RAW"}
                </span>
              </div>
              <div style={{ fontSize:9, color:"#6b7280", fontFamily:F, marginTop:2 }}>{new Date(r.timestamp).toLocaleString()}</div>
            </div>
            <div style={{ display:"flex", gap:8, alignItems:"center" }}>
              {r.parsed && <span style={{ fontSize:9, color:"#22c55e", fontFamily:F }}>+{r.importedRigs} rigs · +{r.importedTriggers} triggers</span>}
              {!r.parsed && !loading && (
                <button onClick={() => parseAndImport(r.text, r.id)} style={{ background:"#a855f7", border:"none", color:"#fff", padding:"6px 14px", cursor:"pointer", fontFamily:F, fontSize:9, fontWeight:700, letterSpacing:"0.04em" }}>
                  PARSE & IMPORT TO TRACKER
                </button>
              )}
            </div>
          </div>
          <div style={{ padding:"12px 16px", fontSize:10, color:"#9ca3af", fontFamily:F, lineHeight:1.7, maxHeight:280, overflowY:"auto", whiteSpace:"pre-wrap" }}>
            {r.text}
          </div>
        </div>
      ))}

      {results.length === 0 && !loading && (
        <div style={{ background:"#111416", border:"1px dashed #1e2328", padding:50, textAlign:"center" }}>
          <div style={{ fontSize:36, marginBottom:14 }}>🛢️</div>
          <div style={{ fontSize:13, color:"#e5e7eb", fontFamily:F, marginBottom:6 }}>AI Research Agent Ready</div>
          <div style={{ fontSize:10, color:"#6b7280", fontFamily:F, maxWidth:520, margin:"0 auto", lineHeight:1.6 }}>
            Select a data source above and run a search. The agent will crawl drilling contractor fleet reports,
            operator earnings calls, company websites, and market data — then you can parse the findings directly
            into your rig fleet and trigger log with one click.
          </div>
          <div style={{ display:"flex", gap:16, justifyContent:"center", marginTop:20, flexWrap:"wrap" }}>
            {["Transocean Fleet → Rigs + Triggers", "Shell Earnings → Drilling Plans", "Rigzone → Market Fixtures"].map(ex => (
              <div key={ex} style={{ fontSize:9, color:"#4b5563", fontFamily:F, background:"#0a0c0e", padding:"6px 12px", border:"1px solid #1a1d22" }}>{ex}</div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function FilterBar({ filters, setFilters }) {
  const sel = (label, key, options) => (
    <div style={{ display:"flex", flexDirection:"column", gap:4 }}>
      <label style={{ fontSize:9, textTransform:"uppercase", letterSpacing:"0.08em", color:"#6b7280", fontFamily:F }}>{label}</label>
      <select value={filters[key]} onChange={e => setFilters(p => ({ ...p, [key]: e.target.value }))} style={{ background:"#111416", border:"1px solid #1e2328", color:"#e5e7eb", padding:"6px 10px", fontSize:11, fontFamily:F, outline:"none", cursor:"pointer" }}>
        {options.map(o => <option key={o} value={o}>{o}</option>)}
      </select>
    </div>
  );
  return (
    <div style={{ display:"flex", gap:10, flexWrap:"wrap", alignItems:"flex-end" }}>
      {sel("Region","region",REGIONS)}
      {sel("Rig Type","type",RIG_TYPES)}
      {sel("Status","status",STATUSES)}
      <div style={{ display:"flex", flexDirection:"column", gap:4 }}>
        <label style={{ fontSize:9, textTransform:"uppercase", letterSpacing:"0.08em", color:"#6b7280", fontFamily:F }}>Search</label>
        <input placeholder="Rig, operator, contractor..." value={filters.search} onChange={e => setFilters(p => ({ ...p, search: e.target.value }))}
          style={{ background:"#111416", border:"1px solid #1e2328", color:"#e5e7eb", padding:"6px 10px", fontSize:11, fontFamily:F, outline:"none", width:170 }} />
      </div>
      <label style={{ display:"flex", alignItems:"center", gap:5, fontSize:10, color:"#f59e0b", cursor:"pointer", paddingBottom:2, fontFamily:F }}>
        <input type="checkbox" checked={filters.flaggedOnly} onChange={e => setFilters(p => ({ ...p, flaggedOnly: e.target.checked }))} style={{ accentColor:"#f59e0b" }} /> Flagged
      </label>
    </div>
  );
}

function AddModal({ type, onClose, onAdd }) {
  const isRig = type === "rig";
  const [form, setForm] = useState(isRig
    ? { name:"",type:"Drillship",operator:"",contractor:"",region:"Gulf of Mexico",asset:"",status:"Active",contractEnd:"",nextAssignment:"",dayRate:"",waterDepth:"",pipeSize:"" }
    : { rig:"",operator:"",fromAsset:"",toOperator:"",toAsset:"",region:"Gulf of Mexico",opportunity:"Medium",pipeSizes:"",notes:"",action:"Email" }
  );
  const set = (k,v) => setForm(p=>({...p,[k]:v}));
  const inp = (label,key,ph,tp="text") => (
    <div style={{ display:"flex", flexDirection:"column", gap:4 }}>
      <label style={{ fontSize:9, textTransform:"uppercase", letterSpacing:"0.08em", color:"#6b7280", fontFamily:F }}>{label}</label>
      <input type={tp} placeholder={ph} value={form[key]} onChange={e=>set(key,e.target.value)}
        style={{ background:"#0a0c0e", border:"1px solid #1e2328", color:"#e5e7eb", padding:"8px 10px", fontSize:11, fontFamily:F, outline:"none" }} />
    </div>
  );
  const selInp = (label,key,opts) => (
    <div style={{ display:"flex", flexDirection:"column", gap:4 }}>
      <label style={{ fontSize:9, textTransform:"uppercase", letterSpacing:"0.08em", color:"#6b7280", fontFamily:F }}>{label}</label>
      <select value={form[key]} onChange={e=>set(key,e.target.value)}
        style={{ background:"#0a0c0e", border:"1px solid #1e2328", color:"#e5e7eb", padding:"8px 10px", fontSize:11, fontFamily:F, outline:"none" }}>
        {opts.map(o=><option key={o} value={o}>{o}</option>)}
      </select>
    </div>
  );
  const submit = () => {
    if (isRig && form.name && form.operator) { onAdd({...form,id:`RIG-${Date.now()}`,dayRate:Number(form.dayRate)||0,flagged:["Moving","Available","Stacked","Warm Stacked","Cold Stacked"].includes(form.status),source:"Manual"}); onClose(); }
    if (!isRig && form.rig && form.operator) { onAdd({...form,id:`TRG-${Date.now()}`,date:new Date().toISOString().slice(0,10)}); onClose(); }
  };
  return (
    <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.75)", display:"flex", alignItems:"center", justifyContent:"center", zIndex:1000 }} onClick={onClose}>
      <div style={{ background:"#111416", border:"1px solid #1e2328", padding:24, width:520, maxHeight:"85vh", overflowY:"auto" }} onClick={e=>e.stopPropagation()}>
        <div style={{ fontSize:13, fontWeight:700, color:"#e5e7eb", marginBottom:18, fontFamily:F, borderBottom:"1px solid #1e2328", paddingBottom:10 }}>{isRig?"ADD NEW RIG":"LOG NEW TRIGGER"}</div>
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10 }}>
          {isRig?(<>{inp("Rig Name","name","e.g. Ocean Valor")}{selInp("Rig Type","type",RIG_TYPES.slice(1))}{inp("Operator","operator","e.g. Shell")}{inp("Contractor","contractor","e.g. Transocean")}{selInp("Region","region",REGIONS.slice(1))}{inp("Asset","asset","e.g. Mars-Ursa Basin")}{selInp("Status","status",STATUSES.slice(1))}{inp("Contract End","contractEnd","","date")}{inp("Day Rate ($)","dayRate","e.g. 485000","number")}{inp("Water Depth","waterDepth",'e.g. 8,200 ft')}{inp("Pipe Sizes","pipeSize",'e.g. 13⅜", 9⅝"')}{inp("Next Assignment","nextAssignment","e.g. TotalEnergies - Laggan")}</>)
          :(<>{inp("Rig","rig","e.g. Ocean Valor")}{inp("Operator","operator","e.g. BP")}{inp("From Asset","fromAsset","e.g. Clair Ridge")}{inp("To Operator","toOperator","e.g. TotalEnergies")}{inp("To Asset","toAsset","e.g. Laggan-Tormore")}{selInp("Region","region",REGIONS.slice(1))}{selInp("Opportunity","opportunity",["Very High","High","Medium","Low"])}{selInp("Action","action",["Call","Email","Visit"])}{inp("Pipe Sizes","pipeSizes",'e.g. 13⅜", 9⅝"')}{inp("Notes","notes","Context...")}</>)}
        </div>
        <div style={{ display:"flex", gap:8, marginTop:18, justifyContent:"flex-end" }}>
          <button onClick={onClose} style={{ background:"transparent", border:"1px solid #1e2328", color:"#6b7280", padding:"8px 18px", cursor:"pointer", fontFamily:F, fontSize:10 }}>CANCEL</button>
          <button onClick={submit} style={{ background:"#f59e0b", border:"none", color:"#0a0c0e", padding:"8px 18px", cursor:"pointer", fontFamily:F, fontSize:10, fontWeight:700 }}>{isRig?"ADD RIG":"LOG TRIGGER"}</button>
        </div>
      </div>
    </div>
  );
}

export default function RigPulse() {
  const [tab, setTab] = useState("dashboard");
  const [rigs, setRigs] = useState(SAMPLE_RIGS);
  const [triggers, setTriggers] = useState(TRIGGER_LOG);
  const [filters, setFilters] = useState({ region:"All", type:"All", status:"All", search:"", flaggedOnly:false });
  const [modal, setModal] = useState(null);
  const [expandedTrigger, setExpandedTrigger] = useState(null);

  const filtered = useMemo(() => rigs.filter(r => {
    if (filters.region !== "All" && r.region !== filters.region) return false;
    if (filters.type !== "All" && r.type !== filters.type) return false;
    if (filters.status !== "All" && r.status !== filters.status) return false;
    if (filters.flaggedOnly && !r.flagged) return false;
    if (filters.search) { const s = filters.search.toLowerCase(); if (!(r.name.toLowerCase().includes(s) || r.operator.toLowerCase().includes(s) || (r.contractor||"").toLowerCase().includes(s) || r.asset.toLowerCase().includes(s))) return false; }
    return true;
  }), [rigs, filters]);

  const stats = useMemo(() => {
    const moving = rigs.filter(r => r.status==="Moving").length;
    const stacked = rigs.filter(r => ["Stacked","Available","Warm Stacked","Cold Stacked"].includes(r.status)).length;
    const highOpp = triggers.filter(t => t.opportunity==="Very High"||t.opportunity==="High").length;
    const operators = [...new Set(rigs.map(r=>r.operator))].length;
    const aiRigs = rigs.filter(r => r.source==="AI Research").length;
    const active = rigs.filter(r => r.dayRate > 0);
    const avgDay = active.length ? Math.round(active.reduce((a,r)=>a+r.dayRate,0)/active.length) : 0;
    return { total:rigs.length, moving, stacked, highOpp, operators, avgDay, aiRigs };
  }, [rigs, triggers]);

  const operatorSummary = useMemo(() => {
    const map = {};
    rigs.forEach(r => {
      if (!map[r.operator]) map[r.operator] = { rigs:0,moving:0,stacked:0,regions:new Set(),triggers:0,contractors:new Set() };
      map[r.operator].rigs++;
      if (r.status==="Moving") map[r.operator].moving++;
      if (["Stacked","Available","Warm Stacked","Cold Stacked"].includes(r.status)) map[r.operator].stacked++;
      map[r.operator].regions.add(r.region);
      if (r.contractor) map[r.operator].contractors.add(r.contractor);
    });
    triggers.forEach(t => { if (map[t.operator]) map[t.operator].triggers++; });
    return Object.entries(map).map(([name,d])=>({name,...d,regions:[...d.regions],contractors:[...d.contractors]})).sort((a,b)=>(b.moving+b.stacked+b.triggers)-(a.moving+a.stacked+a.triggers));
  }, [rigs, triggers]);

  const exportCSV = useCallback((type) => {
    let csv = "";
    if (type==="triggers") {
      csv="Contact First Name,Contact Last Name,Company,Tag,Note,Trigger Date,Rig,From Asset,To Operator,To Asset,Region,Opportunity,Pipe Sizes,Recommended Action\n";
      triggers.forEach(t=>{csv+=`,,${t.operator},Pipe Trigger - ${t.opportunity},"${(t.notes||'').replace(/"/g,'""')}",${t.date},${t.rig},"${t.fromAsset}",${t.toOperator},"${t.toAsset}",${t.region},${t.opportunity},"${t.pipeSizes}",${t.action}\n`;});
    } else if (type==="rigs") {
      csv="Contact First Name,Contact Last Name,Company,Tag,Note,Rig Name,Contractor,Rig Type,Region,Asset,Status,Contract End,Day Rate,Water Depth,Pipe Sizes,Next Assignment,Data Source\n";
      rigs.forEach(r=>{csv+=`,,${r.operator},Surplus Pipe Prospect,"Rig: ${r.name} | ${r.status} | ${r.asset}",${r.name},${r.contractor||''},${r.type},${r.region},"${r.asset}",${r.status},${r.contractEnd},${r.dayRate},${r.waterDepth||''},"${r.pipeSize}","${r.nextAssignment}",${r.source||'Manual'}\n`;});
    } else {
      csv="Company,Active Rigs,Moving,Stacked/Available,Triggers,Contractors,Regions,Priority Score\n";
      operatorSummary.forEach(o=>{csv+=`${o.name},${o.rigs},${o.moving},${o.stacked},${o.triggers},"${o.contractors.join('; ')}","${o.regions.join('; ')}",${o.moving+o.stacked+o.triggers}\n`;});
    }
    const blob=new Blob([csv],{type:"text/csv"}); const url=URL.createObjectURL(blob);
    const a=document.createElement("a"); a.href=url; a.download=`rig-pulse-${type}-${new Date().toISOString().slice(0,10)}.csv`; a.click(); URL.revokeObjectURL(url);
  }, [rigs, triggers, operatorSummary]);

  const tabs = [
    { key:"dashboard",label:"Dashboard",icon:"◉" }, { key:"research",label:"AI Research",icon:"⟳" },
    { key:"rigs",label:`Fleet (${rigs.length})`,icon:"⛽" }, { key:"triggers",label:`Triggers (${triggers.length})`,icon:"⚡" },
    { key:"operators",label:"Operators",icon:"🎯" }, { key:"export",label:"Export",icon:"↓" },
  ];

  return (
    <div style={{ fontFamily:F, background:"#0a0c0e", color:"#e5e7eb", minHeight:"100vh" }}>
      <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600;700&display=swap" rel="stylesheet" />
      <style>{`@keyframes pulse{0%,100%{opacity:1}50%{opacity:0.4}} ::-webkit-scrollbar{width:5px;height:5px} ::-webkit-scrollbar-track{background:#0a0c0e} ::-webkit-scrollbar-thumb{background:#1e2328;border-radius:3px}`}</style>
      <div style={{ maxWidth:1440, margin:"0 auto", padding:"0 20px" }}>

        {/* Header */}
        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"16px 0", borderBottom:"1px solid #1e2328" }}>
          <div style={{ display:"flex", alignItems:"center", gap:12 }}>
            <div style={{ width:36, height:36, background:"linear-gradient(135deg,#f59e0b,#d97706)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:17 }}>⛽</div>
            <div>
              <div style={{ fontSize:17, fontWeight:700, letterSpacing:"0.06em", color:"#f59e0b" }}>RIG PULSE</div>
              <div style={{ fontSize:8, color:"#6b7280", letterSpacing:"0.1em" }}>OFFSHORE RIG INTELLIGENCE · SURPLUS PIPE TRACKER · AI-POWERED</div>
            </div>
          </div>
          <div style={{ display:"flex", alignItems:"center", gap:14 }}>
            <div style={{ display:"flex", alignItems:"center", gap:5 }}><PulseIndicator active={stats.aiRigs>0}/><span style={{fontSize:9,color:"#6b7280"}}>{stats.aiRigs} AI-sourced</span></div>
            <div style={{ fontSize:9, color:"#6b7280" }}>{new Date().toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"}).toUpperCase()}</div>
          </div>
        </div>

        {/* Tabs */}
        <div style={{ display:"flex", gap:0, borderBottom:"1px solid #1e2328", marginTop:2, overflowX:"auto" }}>
          {tabs.map(t=>(
            <button key={t.key} onClick={()=>setTab(t.key)} style={{
              padding:"10px 14px", fontSize:9, textTransform:"uppercase", letterSpacing:"0.1em", cursor:"pointer", border:"none",
              background:tab===t.key?"#1e2328":"transparent", color:tab===t.key?"#f59e0b":"#6b7280",
              borderBottom:tab===t.key?"2px solid #f59e0b":"2px solid transparent",
              fontFamily:F, fontWeight:tab===t.key?700:400, transition:"all 0.15s", whiteSpace:"nowrap", display:"flex", alignItems:"center", gap:5
            }}><span>{t.icon}</span>{t.label}</button>
          ))}
        </div>

        <div style={{ padding:"18px 0", minHeight:500 }}>

          {/* Dashboard */}
          {tab==="dashboard" && (
            <div>
              <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit, minmax(145px, 1fr))", gap:8, marginBottom:18 }}>
                <StatCard label="Total Rigs" value={stats.total} sub={`${stats.operators} operators`} accent="#3b82f6"/>
                <StatCard label="Moving" value={stats.moving} sub="Between assets" accent="#f59e0b"/>
                <StatCard label="Idle" value={stats.stacked} sub="Stacked/available" accent="#ef4444"/>
                <StatCard label="Hot Triggers" value={stats.highOpp} sub="Pipe opportunities" accent="#22c55e"/>
                <StatCard label="Avg Day Rate" value={`$${(stats.avgDay/1000).toFixed(0)}K`} sub="Active rigs" accent="#8b5cf6"/>
                <StatCard label="AI Sourced" value={stats.aiRigs} sub="From research" accent="#a855f7"/>
              </div>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
                <div style={{ background:"#111416", border:"1px solid #1e2328", padding:14 }}>
                  <div style={{ fontSize:10, fontWeight:700, color:"#f59e0b", marginBottom:10, textTransform:"uppercase", letterSpacing:"0.08em" }}>Latest Triggers</div>
                  {triggers.slice(0,5).map(t=>(
                    <div key={t.id} style={{ padding:"7px 0", borderBottom:"1px solid #1a1d22", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                      <div>
                        <div style={{ fontSize:10, color:"#e5e7eb" }}>{actionIcon(t.action)} {t.rig} — <span style={{color:"#f59e0b"}}>{t.operator}</span></div>
                        <div style={{ fontSize:8, color:"#6b7280", marginTop:1 }}>{t.fromAsset} → {t.toAsset||"No assignment"}</div>
                      </div>
                      <span style={{ fontSize:8, padding:"2px 6px", background:`${opportunityColor(t.opportunity)}22`, color:opportunityColor(t.opportunity), fontWeight:600 }}>{t.opportunity}</span>
                    </div>
                  ))}
                  <button onClick={()=>setTab("triggers")} style={{ background:"transparent", border:"1px solid #1e2328", color:"#6b7280", padding:"5px 12px", marginTop:8, cursor:"pointer", fontFamily:F, fontSize:9, width:"100%" }}>VIEW ALL →</button>
                </div>
                <div style={{ background:"#111416", border:"1px solid #1e2328", padding:14 }}>
                  <div style={{ fontSize:10, fontWeight:700, color:"#f59e0b", marginBottom:10, textTransform:"uppercase", letterSpacing:"0.08em" }}>Top Target Operators</div>
                  {operatorSummary.slice(0,5).map((o,i)=>{
                    const score=o.moving+o.stacked+o.triggers; const pc=score>=3?"#ef4444":score>=2?"#f59e0b":"#3b82f6";
                    return (
                      <div key={o.name} style={{ padding:"7px 0", borderBottom:"1px solid #1a1d22", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                        <div>
                          <div style={{ fontSize:10, color:"#e5e7eb" }}><span style={{color:"#f59e0b",marginRight:6}}>#{i+1}</span>{o.name}</div>
                          <div style={{ fontSize:8, color:"#6b7280", marginTop:1 }}>{o.rigs} rigs · {o.contractors.join(", ")}</div>
                        </div>
                        <span style={{ fontSize:8, padding:"2px 6px", background:`${pc}22`, color:pc, fontWeight:600 }}>{score>=3?"HOT":score>=2?"WARM":"MONITOR"}</span>
                      </div>
                    );
                  })}
                  <button onClick={()=>setTab("research")} style={{ background:"#f59e0b", border:"none", color:"#0a0c0e", padding:"7px 12px", marginTop:8, cursor:"pointer", fontFamily:F, fontSize:9, fontWeight:700, width:"100%" }}>RUN AI RESEARCH →</button>
                </div>
              </div>
            </div>
          )}

          {tab==="research" && <ResearchAgent rigs={rigs} setRigs={setRigs} triggers={triggers} setTriggers={setTriggers}/>}

          {/* Fleet */}
          {tab==="rigs" && (
            <div>
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-end", marginBottom:12, flexWrap:"wrap", gap:8 }}>
                <FilterBar filters={filters} setFilters={setFilters}/>
                <button onClick={()=>setModal("rig")} style={{ background:"#f59e0b", border:"none", color:"#0a0c0e", padding:"8px 14px", cursor:"pointer", fontFamily:F, fontSize:9, fontWeight:700, whiteSpace:"nowrap" }}>+ ADD RIG</button>
              </div>
              <div style={{ overflowX:"auto" }}>
                <table style={{ width:"100%", borderCollapse:"collapse", background:"#111416", border:"1px solid #1e2328" }}>
                  <thead><tr>
                    <th style={TH}></th><th style={TH}>Rig</th><th style={TH}>Type</th><th style={TH}>Contractor</th><th style={TH}>Operator</th>
                    <th style={TH}>Region</th><th style={TH}>Asset</th><th style={TH}>Status</th><th style={TH}>End Date</th>
                    <th style={TH}>Day Rate</th><th style={TH}>Pipe</th><th style={TH}>Next</th><th style={TH}>Src</th>
                  </tr></thead>
                  <tbody>
                    {filtered.map(r=>(
                      <tr key={r.id} style={{transition:"background 0.1s"}} onMouseEnter={e=>e.currentTarget.style.background="#161a1e"} onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
                        <td style={{...TD,width:22,textAlign:"center"}}>{r.flagged?<span style={{color:"#f59e0b"}}>⚑</span>:""}</td>
                        <td style={{...TD,fontWeight:600,color:"#e5e7eb",minWidth:130}}>{r.name}<div style={{fontSize:7,color:"#6b7280"}}>{r.id}</div></td>
                        <td style={{...TD,fontSize:9}}>{r.type}</td>
                        <td style={{...TD,fontSize:9,color:"#8b5cf6"}}>{r.contractor||"—"}</td>
                        <td style={{...TD,color:"#f59e0b",fontSize:11}}>{r.operator}</td>
                        <td style={{...TD,fontSize:9}}>{r.region}</td>
                        <td style={{...TD,fontSize:9}}>{r.asset}</td>
                        <td style={TD}><span style={{display:"inline-flex",alignItems:"center",gap:4}}><span style={{width:5,height:5,borderRadius:"50%",background:statusColor(r.status),display:"inline-block"}}/><span style={{fontSize:9}}>{r.status}</span></span></td>
                        <td style={{...TD,fontSize:9}}>{r.contractEnd||"—"}</td>
                        <td style={{...TD,fontSize:9}}>{r.dayRate>0?`$${(r.dayRate/1000).toFixed(0)}K`:"—"}</td>
                        <td style={{...TD,fontSize:8}}>{r.pipeSize||"—"}</td>
                        <td style={{...TD,fontSize:8,color:r.nextAssignment?"#22c55e":"#6b7280",maxWidth:100,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{r.nextAssignment||"—"}</td>
                        <td style={TD}><span style={{fontSize:7,padding:"1px 5px",background:`${srcBadge(r.source)}22`,color:srcBadge(r.source)}}>{r.source||"Manual"}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div style={{ fontSize:9, color:"#6b7280", marginTop:6 }}>Showing {filtered.length} of {rigs.length}</div>
            </div>
          )}

          {/* Triggers */}
          {tab==="triggers" && (
            <div>
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:12 }}>
                <div style={{ fontSize:10, color:"#6b7280" }}>Rig movements signaling surplus pipe opportunities</div>
                <button onClick={()=>setModal("trigger")} style={{ background:"#f59e0b", border:"none", color:"#0a0c0e", padding:"8px 14px", cursor:"pointer", fontFamily:F, fontSize:9, fontWeight:700 }}>+ LOG TRIGGER</button>
              </div>
              {triggers.map(t=>(
                <div key={t.id} style={{ background:"#111416", border:"1px solid #1e2328", borderLeft:`3px solid ${opportunityColor(t.opportunity)}`, marginBottom:5, cursor:"pointer" }}
                  onClick={()=>setExpandedTrigger(expandedTrigger===t.id?null:t.id)}>
                  <div style={{ padding:"10px 14px", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                    <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                      <span style={{ fontSize:14 }}>{actionIcon(t.action)}</span>
                      <div>
                        <div style={{ fontSize:11, color:"#e5e7eb", fontWeight:600 }}>{t.rig} <span style={{color:"#6b7280",fontWeight:400}}>·</span> <span style={{color:"#f59e0b"}}>{t.operator}</span></div>
                        <div style={{ fontSize:9, color:"#6b7280", marginTop:1 }}>{t.fromAsset} → {t.toAsset||"No assignment"} · {t.region}</div>
                      </div>
                    </div>
                    <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                      <span style={{ fontSize:8, padding:"2px 7px", background:`${opportunityColor(t.opportunity)}22`, color:opportunityColor(t.opportunity), fontWeight:600 }}>{t.opportunity}</span>
                      <span style={{ fontSize:8, color:"#6b7280" }}>{t.date}</span>
                      <span style={{ color:"#6b7280", fontSize:10 }}>{expandedTrigger===t.id?"▾":"▸"}</span>
                    </div>
                  </div>
                  {expandedTrigger===t.id && (
                    <div style={{ padding:"0 14px 10px", borderTop:"1px solid #1a1d22", paddingTop:8 }}>
                      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:12, marginBottom:6 }}>
                        <div><div style={{fontSize:8,color:"#6b7280",textTransform:"uppercase",letterSpacing:"0.08em"}}>Pipe Sizes</div><div style={{fontSize:10,color:"#e5e7eb",marginTop:2}}>{t.pipeSizes}</div></div>
                        <div><div style={{fontSize:8,color:"#6b7280",textTransform:"uppercase",letterSpacing:"0.08em"}}>Next Operator</div><div style={{fontSize:10,color:"#e5e7eb",marginTop:2}}>{t.toOperator||"—"}</div></div>
                        <div><div style={{fontSize:8,color:"#6b7280",textTransform:"uppercase",letterSpacing:"0.08em"}}>Action</div><div style={{fontSize:10,color:"#e5e7eb",marginTop:2}}>{t.action}</div></div>
                      </div>
                      <div style={{fontSize:8,color:"#6b7280",textTransform:"uppercase",letterSpacing:"0.08em",marginBottom:3}}>Intel Notes</div>
                      <div style={{ fontSize:10, color:"#c9cdd3", lineHeight:1.5, background:"#0a0c0e", padding:8, border:"1px solid #1a1d22" }}>{t.notes}</div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Operators */}
          {tab==="operators" && (
            <div>
              <div style={{ fontSize:10, color:"#6b7280", marginBottom:12 }}>Ranked by surplus pipe opportunity score</div>
              <table style={{ width:"100%", borderCollapse:"collapse", background:"#111416", border:"1px solid #1e2328" }}>
                <thead><tr><th style={TH}>#</th><th style={TH}>Operator</th><th style={TH}>Rigs</th><th style={TH}>Moving</th><th style={TH}>Idle</th><th style={TH}>Triggers</th><th style={TH}>Contractors</th><th style={TH}>Regions</th><th style={TH}>Priority</th></tr></thead>
                <tbody>
                  {operatorSummary.map((o,i)=>{
                    const score=o.moving+o.stacked+o.triggers; const pr=score>=3?"HOT":score>=2?"WARM":score>=1?"MONITOR":"LOW";
                    const pc=score>=3?"#ef4444":score>=2?"#f59e0b":score>=1?"#3b82f6":"#6b7280";
                    return (<tr key={o.name}>
                      <td style={{...TD,color:"#f59e0b",fontWeight:700}}>#{i+1}</td>
                      <td style={{...TD,fontWeight:600,color:"#e5e7eb"}}>{o.name}</td><td style={TD}>{o.rigs}</td>
                      <td style={{...TD,color:o.moving>0?"#f59e0b":"#6b7280"}}>{o.moving}</td>
                      <td style={{...TD,color:o.stacked>0?"#ef4444":"#6b7280"}}>{o.stacked}</td>
                      <td style={{...TD,color:o.triggers>0?"#22c55e":"#6b7280"}}>{o.triggers}</td>
                      <td style={{...TD,fontSize:9}}>{o.contractors.join(", ")||"—"}</td>
                      <td style={{...TD,fontSize:9}}>{o.regions.join(", ")}</td>
                      <td style={TD}><span style={{fontSize:8,padding:"2px 8px",background:`${pc}22`,color:pc,fontWeight:700}}>{pr}</span></td>
                    </tr>);
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Export */}
          {tab==="export" && (
            <div>
              <div style={{ fontSize:10, color:"#6b7280", marginBottom:16 }}>CSV exports pre-formatted for Keap CRM import with Company, Tag, and Note fields mapped.</div>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:12 }}>
                {[
                  { key:"triggers",title:"TRIGGER LOG",desc:`${triggers.length} rig movement triggers with opportunity ratings, pipe sizes, and intel notes.`,accent:"#f59e0b" },
                  { key:"rigs",title:"RIG FLEET",desc:`${rigs.length} rigs with operators, contractors, contracts, day rates, and data sources.`,accent:"#3b82f6" },
                  { key:"operators",title:"OPERATOR RANKINGS",desc:`${operatorSummary.length} operators ranked by surplus opportunity score.`,accent:"#22c55e" },
                ].map(e=>(
                  <div key={e.key} style={{ background:"#111416", border:"1px solid #1e2328", borderTop:`2px solid ${e.accent}`, padding:18 }}>
                    <div style={{ fontSize:11, fontWeight:700, color:"#e5e7eb", marginBottom:6 }}>{e.title}</div>
                    <div style={{ fontSize:9, color:"#6b7280", lineHeight:1.5, marginBottom:12 }}>{e.desc}</div>
                    <button onClick={()=>exportCSV(e.key)} style={{ background:e.accent, border:"none", color:"#0a0c0e", padding:"10px 16px", cursor:"pointer", fontFamily:F, fontSize:9, fontWeight:700, width:"100%" }}>DOWNLOAD CSV</button>
                  </div>
                ))}
              </div>
              <div style={{ background:"#111416", border:"1px solid #1e2328", padding:16, marginTop:14 }}>
                <div style={{ fontSize:11, fontWeight:700, color:"#e5e7eb", marginBottom:8 }}>KEAP CRM IMPORT GUIDE</div>
                <div style={{ fontSize:9, color:"#9ca3af", lineHeight:1.8 }}>
                  1. Download CSV above → 2. Keap <span style={{color:"#f59e0b"}}>Contacts → Import</span> → upload CSV →
                  3. Map "Company" to Company field → 4. Map "Tag" for auto-tagging → 5. Map "Note" to Contact Notes →
                  6. Custom columns (Rig, Pipe Sizes, Contractor) → Keap custom fields → 7. "Data Source" column distinguishes AI-sourced vs manual entries
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
      {modal==="rig" && <AddModal type="rig" onClose={()=>setModal(null)} onAdd={r=>setRigs(p=>[...p,r])}/>}
      {modal==="trigger" && <AddModal type="trigger" onClose={()=>setModal(null)} onAdd={t=>setTriggers(p=>[t,...p])}/>}
    </div>
  );
}
