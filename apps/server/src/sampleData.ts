import { RigCandidate, TriggerCandidate } from "./types";

export const CONTRACTORS = [
  { name: "Transocean", ticker: "RIG", url: "transocean.com" },
  { name: "Valaris", ticker: "VAL", url: "valaris.com" },
  { name: "Noble Corporation", ticker: "NE", url: "noblecorp.com" },
  { name: "Seadrill", ticker: "SDRL", url: "seadrill.com" },
  { name: "Diamond Offshore", ticker: "DO", url: "diamondoffshore.com" },
  { name: "Borr Drilling", ticker: "BORR", url: "borrdrilling.com" },
  { name: "Shelf Drilling", ticker: "Private", url: "shelfdrilling.com" },
  { name: "ADES Holding", ticker: "ADES.AB", url: "adesholding.com" },
  { name: "Saipem", ticker: "SPM.MI", url: "saipem.com" },
  { name: "COSL", ticker: "2883.HK", url: "cosl.com.cn" },
  { name: "Stena Drilling", ticker: "Private", url: "stenadrilling.com" }
];

export const OPERATORS = [
  { name: "Shell", ticker: "SHEL" },
  { name: "BP", ticker: "BP" },
  { name: "ExxonMobil", ticker: "XOM" },
  { name: "Chevron", ticker: "CVX" },
  { name: "TotalEnergies", ticker: "TTE" },
  { name: "Equinor", ticker: "EQNR" },
  { name: "Petrobras", ticker: "PBR" },
  { name: "Saudi Aramco", ticker: "2222.SR" },
  { name: "ADNOC", ticker: "Private" },
  { name: "ConocoPhillips", ticker: "COP" },
  { name: "Eni", ticker: "ENI.MI" },
  { name: "Woodside", ticker: "WDS" },
  { name: "Harbour Energy", ticker: "HBR.L" },
  { name: "ONGC", ticker: "ONGC.NS" },
  { name: "Petronas", ticker: "Private" },
  { name: "Hess", ticker: "HES" },
  { name: "Murphy Oil", ticker: "MUR" },
  { name: "Kosmos Energy", ticker: "KOS" }
];

export const SAMPLE_RIGS: RigCandidate[] = [
  { name: "Deepwater Horizon II", type: "Drillship", operator: "Shell", contractor: "Transocean", region: "Gulf of Mexico", asset: "Mars-Ursa Basin", status: "Active", contractEnd: "2026-06-15", nextAssignment: "", dayRate: 485000, waterDepth: "8,200 ft", pipeSize: '13⅜", 9⅝"', notes: "" },
  { name: "Ocean Valor", type: "Semi-Submersible", operator: "BP", contractor: "Diamond Offshore", region: "North Sea", asset: "Clair Ridge", status: "Moving", contractEnd: "2026-03-28", nextAssignment: "TotalEnergies - Laggan-Tormore", dayRate: 390000, waterDepth: "4,600 ft", pipeSize: '20", 13⅜"', notes: "" },
  { name: "Maersk Venturer", type: "Drillship", operator: "TotalEnergies", contractor: "Noble Corporation", region: "West Africa", asset: "Egina FPSO", status: "Active", contractEnd: "2026-09-01", nextAssignment: "", dayRate: 510000, waterDepth: "5,100 ft", pipeSize: '9⅝", 7"', notes: "" },
  { name: "Noble Pioneer", type: "Jack-Up", operator: "Saudi Aramco", contractor: "Noble Corporation", region: "Middle East", asset: "Safaniya Field", status: "Under Contract", contractEnd: "2027-01-20", nextAssignment: "", dayRate: 165000, waterDepth: "210 ft", pipeSize: '9⅝", 7", 4½"', notes: "" },
  { name: "Valaris DS-17", type: "Drillship", operator: "Chevron", contractor: "Valaris", region: "Gulf of Mexico", asset: "Anchor Project", status: "Moving", contractEnd: "2026-04-10", nextAssignment: "ExxonMobil - Whiptail (Guyana)", dayRate: 520000, waterDepth: "9,600 ft", pipeSize: '16", 13⅜", 9⅝"', notes: "" },
  { name: "Stena DrillMAX", type: "Drillship", operator: "Petrobras", contractor: "Stena Drilling", region: "Brazil", asset: "Búzios Pre-Salt", status: "Active", contractEnd: "2026-12-30", nextAssignment: "", dayRate: 475000, waterDepth: "6,500 ft", pipeSize: '9⅝", 7"', notes: "" },
  { name: "West Mira", type: "Semi-Submersible", operator: "Equinor", contractor: "Seadrill", region: "North Sea", asset: "Johan Sverdrup Phase 2", status: "Moving", contractEnd: "2026-03-15", nextAssignment: "Wintershall Dea - Dvalin North", dayRate: 410000, waterDepth: "3,800 ft", pipeSize: '13⅜", 9⅝", 7"', notes: "" },
  { name: "Ensco 120", type: "Jack-Up", operator: "ADNOC", contractor: "Valaris", region: "Middle East", asset: "Upper Zakum", status: "Active", contractEnd: "2026-08-22", nextAssignment: "", dayRate: 155000, waterDepth: "180 ft", pipeSize: '7", 4½"', notes: "" },
  { name: "Transocean Endurance", type: "Semi-Submersible", operator: "BP", contractor: "Transocean", region: "Gulf of Mexico", asset: "Atlantis Phase 3", status: "Stacked", contractEnd: "2026-03-01", nextAssignment: "", dayRate: 0, waterDepth: "7,100 ft", pipeSize: '13⅜", 9⅝"', notes: "" },
  { name: "Diamond Pathfinder", type: "Drillship", operator: "ExxonMobil", contractor: "Diamond Offshore", region: "Southeast Asia", asset: "Tuna Block (Vietnam)", status: "Active", contractEnd: "2026-11-15", nextAssignment: "", dayRate: 445000, waterDepth: "4,200 ft", pipeSize: '9⅝", 7"', notes: "" },
  { name: "Borr Norve", type: "Jack-Up", operator: "Harbour Energy", contractor: "Borr Drilling", region: "North Sea", asset: "Tolmount East", status: "Available", contractEnd: "2026-02-28", nextAssignment: "", dayRate: 0, waterDepth: "250 ft", pipeSize: '9⅝", 7", 4½"', notes: "" },
  { name: "Pacific Bora", type: "Semi-Submersible", operator: "Woodside", contractor: "Valaris", region: "Australia", asset: "Scarborough Gas", status: "Under Contract", contractEnd: "2026-10-05", nextAssignment: "", dayRate: 380000, waterDepth: "3,100 ft", pipeSize: '13⅜", 9⅝"', notes: "" },
  { name: "Seadrill West Jupiter", type: "Drillship", operator: "Petrobras", contractor: "Seadrill", region: "Brazil", asset: "Mero Pre-Salt", status: "Active", contractEnd: "2026-07-20", nextAssignment: "", dayRate: 490000, waterDepth: "7,000 ft", pipeSize: '9⅝", 7"', notes: "" },
  { name: "Shelf Drilling Tenacious", type: "Jack-Up", operator: "ONGC", contractor: "Shelf Drilling", region: "Southeast Asia", asset: "Mumbai High", status: "Moving", contractEnd: "2026-04-02", nextAssignment: "Petronas - SK408 (Sarawak)", dayRate: 125000, waterDepth: "190 ft", pipeSize: '7", 4½"', notes: "" },
  { name: "Transocean Deepwater Titan", type: "Drillship", operator: "Chevron", contractor: "Transocean", region: "Gulf of Mexico", asset: "Ballymore", status: "Available", contractEnd: "2026-03-05", nextAssignment: "", dayRate: 0, waterDepth: "10,200 ft", pipeSize: '16", 13⅜", 9⅝", 7"', notes: "" }
];

export const SAMPLE_TRIGGERS: TriggerCandidate[] = [
  { rig: "Ocean Valor", operator: "BP", fromAsset: "Clair Ridge", toOperator: "TotalEnergies", toAsset: "Laggan-Tormore", region: "North Sea", opportunity: "High", pipeSizes: '20", 13⅜"', notes: "BP likely liquidating excess 20-inch casing from deepwater completions. Contact BP procurement Edinburgh.", action: "Call" },
  { rig: "Valaris DS-17", operator: "Chevron", fromAsset: "Anchor Project", toOperator: "ExxonMobil", toAsset: "Whiptail (Guyana)", region: "Gulf of Mexico", opportunity: "Medium", pipeSizes: '16", 13⅜", 9⅝"', notes: "HPHT project winding down. Specialty 20K-rated pipe may become available. Check with Chevron supply chain Houston.", action: "Email" },
  { rig: "West Mira", operator: "Equinor", fromAsset: "Johan Sverdrup Phase 2", toOperator: "Wintershall Dea", toAsset: "Dvalin North", region: "North Sea", opportunity: "High", pipeSizes: '13⅜", 9⅝", 7"', notes: "Major development complete. Equinor historically sells surplus through Stavanger office. Large volumes expected.", action: "Call" },
  { rig: "Transocean Endurance", operator: "BP", fromAsset: "Atlantis Phase 3", toOperator: "—", toAsset: "Stacked", region: "Gulf of Mexico", opportunity: "Very High", pipeSizes: '13⅜", 9⅝"', notes: "Rig stacked means project complete with no follow-on. BP will need to offload remaining tubulars.", action: "Visit" },
  { rig: "Borr Norve", operator: "Harbour Energy", fromAsset: "Tolmount East", toOperator: "—", toAsset: "Available (no contract)", region: "North Sea", opportunity: "High", pipeSizes: '9⅝", 7", 4½"', notes: "Harbour Energy is divesting UK North Sea assets. All surplus inventory is likely for sale.", action: "Call" },
  { rig: "Transocean Deepwater Titan", operator: "Chevron", fromAsset: "Ballymore", toOperator: "—", toAsset: "Available (no contract)", region: "Gulf of Mexico", opportunity: "Very High", pipeSizes: '16", 13⅜", 9⅝", 7"', notes: "Ultra-deepwater completion finished. Full string of HPHT tubulars likely surplus.", action: "Visit" },
  { rig: "Shelf Drilling Tenacious", operator: "ONGC", fromAsset: "Mumbai High", toOperator: "Petronas", toAsset: "SK408 (Sarawak)", region: "Southeast Asia", opportunity: "Low", pipeSizes: '7", 4½"', notes: "Smaller diameter commodity pipe. Lower margins but ONGC may have volume.", action: "Email" }
];

