# Rig Pulse — Offshore Rig Intelligence & Surplus Pipe Tracker

AI-powered dashboard for tracking offshore drilling rig movements globally and identifying surplus OCTG (oil country tubular goods) pipe buying opportunities.

## Features

- **Dashboard** — At-a-glance KPIs: rigs moving, stacked/available, high-value triggers, average day rates
- **AI Research Agent** — Uses Claude API + web search to pull real-time data from:
  - Drilling contractor fleet status reports (Transocean, Valaris, Noble, Seadrill, etc.)
  - Operator earnings call transcripts (Shell, BP, Chevron, ExxonMobil, etc.)
  - Operator website operations pages and project portfolios
  - Market intelligence from Rigzone, Westwood, Rystad Energy
- **Rig Fleet Tracker** — Filterable table of offshore rigs with contractor, operator, region, status, contract end dates, day rates, and pipe specifications
- **Trigger Log** — Rig movements that signal surplus pipe opportunities, rated by priority (Very High / High / Medium / Low)
- **Operator Intel** — Operators ranked by surplus pipe opportunity score
- **Keap CRM Export** — CSV exports pre-formatted for Keap CRM import with Company, Tag, and Note field mapping

## How It Works

1. **Track Rigs** — Monitor offshore rigs globally across all major basins
2. **AI Research** — Select a drilling contractor or operator and run a web search to pull the latest fleet/contract data
3. **Parse & Import** — One-click import of AI research results into the rig fleet and trigger log
4. **Identify Opportunities** — When a rig finishes a contract, gets stacked, or moves between operators, the operator often has surplus pipe to sell
5. **Export to CRM** — Download CSV files formatted for Keap CRM to manage your outreach pipeline

## Tech Stack

- React (JSX artifact)
- Claude API with web search tool for AI research agent
- IBM Plex Mono typography
- CSV export for Keap CRM integration

## Data Sources

The AI research agent searches:
- **Contractor fleet reports**: SEC filings (10-Q/10-K), investor presentations, fleet status PDFs
- **Operator earnings**: Earnings call transcripts, capital allocation updates, analyst Q&A
- **Operator websites**: Operations pages, project portfolios, press releases, decommissioning notices
- **Market data**: Rigzone, Westwood Global Energy, Rystad Energy, IHS Markit, Offshore Magazine

## Tracked Contractors

Transocean, Valaris, Noble Corporation, Seadrill, Diamond Offshore, Borr Drilling, Shelf Drilling, ADES Holding, Saipem, COSL, Stena Drilling

## Tracked Operators

Shell, BP, ExxonMobil, Chevron, TotalEnergies, Equinor, Petrobras, Saudi Aramco, ADNOC, ConocoPhillips, Eni, Woodside, Harbour Energy, ONGC, Petronas, Hess, Murphy Oil, Kosmos Energy
