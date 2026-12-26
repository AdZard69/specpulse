# SpecPulse

**A local-first, zero-token System Design Control Plane, OOP/LLD Visualizer, and Anti-Bloat Guardrail for JavaScript, TypeScript, Express, NestJS, and Prisma codebases.**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Node >= 20](https://img.shields.io/badge/node-%3E%3D20.0.0-brightgreen.svg)](https://nodejs.org)
[![Zero LLM Tokens](https://img.shields.io/badge/Analyzer-0%20LLM%20Tokens-success.svg)](#how-it-works-0-llm-tokens)
[![19 Themes](https://img.shields.io/badge/Studio-19%20WCAG%20Themes-blueviolet.svg)](#theme--developer-ux-studio)

AI coding agents and fast-moving teams make it easy to ship working endpoints—while silently accumulating 800-line God services, hidden circular imports, unindexed Prisma tables, N+1 query loops, and architectural drift nobody notices until production degrades.

**SpecPulse inspects your real codebase statically in seconds—using 0 LLM tokens**—and renders one unified interactive Studio for HLD topology, module coupling, OOP/UML hierarchies, HTTP & WebSocket sequence lifelines, Prisma ERDs, Mermaid lenses, and ranked refactoring slices backed by Git commit history.

<p align="center">
  <img src="./docs/specpulse-demo.gif" alt="SpecPulse live interactive walkthrough on calcom/cal.com: CLI zero-token analysis, Clean 3-Tier HLD, Zero-Reset Element Inspector, OOP/UML, Sequence Lifelines, Prisma ERD, Mermaid DSL, and 19 themes" width="100%" />
</p>
<p align="center">
  <em>Interactive 23s walkthrough on <a href="https://github.com/calcom/cal.com">calcom/cal.com</a> (<code>apps/api/v2</code> + <code>packages/prisma/schema.prisma</code>): 524 modules folded into a clean 3-tier HLD (Ingress -> Domain Subsystems -> PostgreSQL / Redis / Async Queue / Stripe), 619 OOP classes, 100 Prisma models, 118 rule findings, and 58 ranked slices generated offline with <strong>0 LLM tokens</strong>.</em>
</p>

---

## Why SpecPulse vs. Existing Tools

| Capability | Mermaid / Draw.io / Excalidraw | `dependency-cruiser` / `Madge` | SonarQube / ESLint | LLM Codebase Explainers | **SpecPulse** |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Synced to actual code** | Manual, rots immediately | Partial (imports only) | Rules only, no HLD/UML | Hallucinates stale boundaries | **100% deterministic AST + Schema truth** |
| **LLM token cost** | Manual effort | 0 tokens | 0 tokens | Slow, expensive per run | **0 tokens** (~1–2s local run) |
| **HLD + OOP/DI + Sequences + ERD** | Separate hand-drawn docs | Import graph only | Text warnings only | Markdown walls | **Unified interactive Studio (all views)** |
| **Tames 500-file hairballs** | Manual grouping | Hairballs past ~40 files | N/A | Summarizes away detail | **Clean 3-tier HLD + per-module zoom** |
| **Actionable fix workflow** | None | Pass/fail import lint | Line lints | Generic prose | **Ranked refactor slices + Target UML + MCP gate** |
| **Git history & cleanliness** | Clutters PR diffs | No time-slider | External server DB | Ephemeral chat | **Orphan Git ref (`refs/arch/snapshots`) + SQLite** |

---

## Why Doesn't Large-Codebase Analysis Turn Into a Hairball?

A fair question engineers immediately ask about static architecture visualizers: *don't 500-file dependency graphs turn into an unreadable spiderweb?*

Yes—if you dump every raw file-to-file import onto one canvas. **SpecPulse solves this with Progressive Semantic Zoom:**
- **`Clean HLD` (Default at Zoom 0):** Folds files into bounded domain subsystems (`bookings`, `event-types`, `conferencing`, `webhooks`, `auth`, ...) in a 3-tier layout connected strictly by architectural boundaries (`Prisma/SQL`, `Redis/Cache`, `Async Queue`, `Stripe/Pay`, `AuthGuards`, and `SP-04` layer violations).
- **1-Click `All Imports` / `Violations` / `Zoom 1: Coupling`:** When you *intentionally* want to inspect raw cross-module spaghetti or circular dependencies, toggle `All Imports` or switch to `Zoom 1: Coupling`.
- **Scoped Drilldowns:** Filter `Zoom 2: OOP / UML` by single module (e.g., `conferencing`, `teams`, `bookings`), filter `Sequence` to one HTTP/WS route, or focus single Prisma FK tables.

<table>
  <tr>
    <td width="50%">
      <img src="./docs/screenshots/01-hld-control-plane.png" alt="SpecPulse Clean HLD 3-tier architectural view with zero spaghetti noise" width="100%" />
      <p align="center"><strong>Default <code>Clean HLD</code>:</strong> Scannable 3-tier architecture (524 files grouped cleanly)</p>
    </td>
    <td width="50%">
      <img src="./docs/screenshots/09-raw-coupling-hairball.png" alt="SpecPulse All Imports view exposing raw cross-module import coupling" width="100%" />
      <p align="center"><strong>Optional <code>All Imports</code>:</strong> Exposes raw import spaghetti when hunting coupling</p>
    </td>
  </tr>
</table>

---

## Visual Proof Across All Layers (Cal.com API v2)

### OOP / UML Class Hierarchies & Dependency Injection
Extracts classes, interfaces, enums, constructor dependency injection (`DI`), inheritance, and GoF/architectural tags (`Repository`, `Strategy`, `Factory`, `Observer`, `Singleton`, `GodClass`) with module scoping so giant codebases stay cleanly readable.

<p align="center">
  <img src="./docs/screenshots/02-oop-uml-patterns.png" alt="SpecPulse Zoom 2 OOP/UML showing Cal.com conferencing Controller, Services, and Repository pattern" width="100%" />
</p>

### Interactive Sequence Lifelines & Auth/DB Boundary Verification
Extracts Express routes, NestJS `@Controller` / `@Get` / `@Post` / `@UseGuards` handlers, and Socket.IO listeners into zoomable sequence diagrams with clickable `file:line` step inspection and 1-click SVG export.

<p align="center">
  <img src="./docs/screenshots/03-sequence-lifelines.png" alt="SpecPulse Sequence Lifelines for POST /v2/api-keys/refresh with AuthGuard and Prisma boundary" width="100%" />
</p>

### Prisma ERD with Index Coverage & Foreign-Key Focus
Parses single-repo and monorepo `schema.prisma` files into interactive Pan/Zoom tables, flags `0 idx` tables missing secondary indexes, and highlights clickable foreign-key relationships across 100+ model schemas.

<p align="center">
  <img src="./docs/screenshots/04-prisma-erd.png" alt="SpecPulse Pan/Zoom Prisma ERD across 100 Cal.com database models with 0-index warnings" width="100%" />
</p>

### Zoomable Mermaid Lenses & Live Split DSL Editor
Every Mermaid diagram renders cleanly inside a pan/zoom viewport (`Fit`, `%` zoom, `Fullscreen`) with 1-click **Copy DSL**, **Export SVG**, and a live **Edit DSL** split preview.

<p align="center">
  <img src="./docs/screenshots/05-mermaid-lenses.png" alt="SpecPulse Mermaid Lenses rendering OOP Class Diagram beside live Mermaid DSL editor" width="100%" />
</p>

### Ishikawa Root-Cause Breakdown & Filterable Rule Inspector
Groups all `SP-01`..`SP-06` findings by rule family alongside a searchable inspector sidebar featuring 1-click **Copy MD** (full audit summary), **JSON** snapshot export, **Copy loc**, and **Copy slice**.

<p align="center">
  <img src="./docs/screenshots/06-svg-templates-rules.png" alt="SpecPulse Fishbone root-cause breakdown and filterable SP-01..SP-06 rules sidebar" width="100%" />
</p>

---

## Theme & Developer UX Studio

Built for long engineering sessions with zero contrast issues:
- **19 WCAG-Checked Presets** (`JubiObito`, `ByteByteGo Dark`, `GitHub Primer Dark/Light`, `Clean Light`, `Catppuccin`, `Sketch Blueprint`, `Tokyo Night`, `Dracula`, `Nord Frost`, `Matrix`, `Lumon`, and more—every preset validated by automated contrast tests).
- **Decoupled UX Controls:** Switch **Grid (`dots` / `lines` / `cross` / `none`)**, **Node Shape (`rounded` / `sharp` / `sketch`)**, **Typography (`sans` / `mono` / `sketch`)**, and **Async Edge Motion**.
- **Keyboard-First Navigation:** `1`–`7` switch Studio tabs, `/` focuses active search, `t` opens Theme Studio, `]` toggles the inspector sidebar, `Esc` closes modals.

<table>
  <tr>
    <td width="50%">
      <img src="./docs/screenshots/07-theme-studio.png" alt="Theme & Developer UX Studio modal showing 19 presets and grid/shape/font customization controls" width="100%" />
      <p align="center"><em>19 contrast-verified presets + Grid/Shape/Font toggles</em></p>
    </td>
    <td width="50%">
      <img src="./docs/screenshots/08-theme-clean-light-uml.png" alt="Studio switched live to Clean Light theme with grid lines showing Teams module UML and Decision Cards" width="100%" />
      <p align="center"><em>Live <code>Clean Light</code> + <code>lines</code> grid + Decision Tradeoff Cards</em></p>
    </td>
  </tr>
</table>

---

## How It Works (0 LLM Tokens)

SpecPulse does **not** call an LLM to generate graphs, UML cards, sequence lifelines, ERDs, findings, or slice plans:

```text
Your Repo (.js / .ts / schema.prisma / .env / Docker)
   │
   ▼  @specpulse/analyzer (100% deterministic, offline, 0 tokens)
   ├── ts-morph AST Walker       ──▶ Module import graph, HLD hubs, path aliases
   ├── OOP & DI Extractor        ──▶ Classes, interfaces, service-objects, GoF & DI edges
   ├── Route & Socket Walker     ──▶ Express, NestJS decorator, and Socket.IO lifelines
   ├── Prisma & Infra Parser     ──▶ Monorepo ERD tables, FKs, indexes, enum state machines
   └── Fitness & Slice Engine    ──▶ SP-01..SP-06 violations + ranked untangling slices
   │
   ▼  @specpulse/store
   └── Orphan Git Ref (refs/arch/snapshots) + SQLite (.git/specpulse/index.db)
   │
   ├──▶ @specpulse/studio  (Interactive React Flow + ELK + Mermaid web UI)
   ├──▶ @specpulse/cli     (CI gate, JSON automation & ranked terminal plans)
   └──▶ @specpulse/mcp     (Token-saving JSON bridge for AI coding agents)
```

*(When paired with an AI coding agent via `specpulse-mcp`, the agent queries structured JSON snapshots instead of blindly reading dozens of source files—saving tokens while enforcing pre-code budgets and `SP-01`..`SP-06` checks.)*

---

## Quick Start

### 1. Clone, Build & Verify

```bash
git clone https://github.com/AdZard69/specpulse.git
cd specpulse
npm install
npm test
```

*(Requires **Node.js >= 20**; SQLite indexing uses Node's built-in `node:sqlite` module.)*

### 2. Link CLI & MCP Binaries Globally

```bash
npm link -w @specpulse/cli -w @specpulse/mcp
```

### 3. Run on Any JS / TS / Node / Prisma Repository

```bash
cd /path/to/your-backend

specpulse init .                # Configure orphan snapshot hooks + AGENTS rules
specpulse analyze .             # Parse HEAD & save snapshot (0 LLM tokens)
specpulse analyze . --history 5 # Backfill last 5 commits for the Time-Slider
specpulse plan .                # Print ranked untangling slices in terminal
specpulse check .               # Fail CI/commit on SP-01..SP-06 FAIL violations
specpulse ui . --port 4318      # Open SpecPulse Studio at http://localhost:4318
specpulse watch . --port 4318   # Live working-tree analysis + Studio auto-reload
```

Use `--json` with `analyze`, `plan`, or `check` for CI/automation JSON output.

### 4. Sync Architecture Snapshots via GitHub

Snapshots live inside an orphan Git ref (`refs/arch/snapshots`) so `main` and feature PR diffs stay 100% clean:

```bash
specpulse sync .
# Or manually:
git push origin refs/arch/snapshots:refs/arch/snapshots
git fetch origin refs/arch/snapshots:refs/arch/snapshots
```

---

## Fitness Rules (`SP-01` .. `SP-06`)

| Rule ID | Name | What It Catches Deterministically | Severity |
| :--- | :--- | :--- | :--- |
| **`SP-01`** | **Unbounded / N+1 Query** | `findMany` / SQL queries missing `take` / `LIMIT`, or DB calls inside loops (`for`, `.map`) | `FAIL` |
| **`SP-02`** | **Serial Async Bottleneck** | Independent sequential `await` calls inside handlers that can run with `Promise.all` | `WARN` |
| **`SP-03`** | **Missing Auth Guard** | Mutating routes (`POST`/`PUT`/`PATCH`/`DELETE`) missing auth/RBAC middleware or webhook verification | `FAIL` |
| **`SP-04`** | **Circular / Layer Skip** | Cross-module import cycles or route/controller handlers querying DB models directly | `FAIL` |
| **`SP-05`** | **File & Function Bloat** | Modules > 300 LOC, functions > 50 LOC, pass-through wrappers, or contract budget breaches | `WARN` / `FAIL` |
| **`SP-06`** | **Contract Drift** | New modules or edges added without matching `.arch/contract.json` budget approval | `WARN` |

---

## MCP Integration (Claude Code / Cursor / Antigravity)

Register `specpulse-mcp` in your editor's MCP configuration:

```json
{
  "mcpServers": {
    "specpulse": {
      "command": "specpulse-mcp"
    }
  }
}
```

Exposed MCP tools:
- `read_architecture_context` — Current modules, OOP classes/patterns, Prisma models, and complexity hotspots.
- `plan_refactor_slice` — Top ranked refactoring slice with step targets and proposed target UML.
- `propose_contract` — Saves pre-code architectural boundaries and bloat budget to `.arch/contract.json`.
- `verify_architecture_diff` — Runs `SP-01`..`SP-06` checks and blocks completion on failing regressions.

---

## Multi-Stack Contributions Welcome

Because Studio, Store, and MCP operate purely on language-agnostic [`CommitSnapshot`](./packages/schema/src/snapshot.ts) JSON, contributors can add new language extractors inside `packages/analyzer` without modifying the frontend:

- **Rust** (`Cargo.toml`, crates, `Axum`/`Actix` routes, traits/structs)
- **C / C++** (`CMakeLists.txt`, header/class hierarchies, `#include` coupling)
- **C# / .NET** (`.csproj`, controllers, DI containers, EF Core models)
- **Flutter / Dart & Mobile** (Flutter widgets/BLoC, Kotlin Android, Swift iOS, React Native)
- **Go, Python, Java / Spring** & **SQL / Drizzle / TypeORM** adapters

See [CONTRIBUTING.md](./CONTRIBUTING.md) for architecture conventions and setup details.

---

## Monorepo Packages

| Package | Role |
| :--- | :--- |
| [`packages/schema`](./packages/schema) | Zod schemas (`CommitSnapshot`, `ContractProposal`) and commit diff engine |
| [`packages/store`](./packages/store) | Orphan Git ref persistence (`refs/arch/snapshots`) and SQLite read index |
| [`packages/analyzer`](./packages/analyzer) | Deterministic AST, OOP/DI, sequence, Prisma, infra, and rule evaluator |
| [`packages/cli`](./packages/cli) | CLI workflow (`--port`, `--json`) + local Studio HTTP/SSE server |
| [`packages/mcp`](./packages/mcp) | Model Context Protocol stdio server |
| [`packages/studio`](./packages/studio) | Interactive Studio UI (React 19 + React Flow + ELK + Mermaid + 19 themes) |
| [`presets/`](./presets) | Drop-in engineering & anti-bloat rule prompts (`AGENTS.md`) |

Additional design specs live in [IMPLEMENTATION_PLAN.md](./IMPLEMENTATION_PLAN.md) and [specpulse-system-design-mermaid.md](./specpulse-system-design-mermaid.md).

---

## License & Attribution

Released under the [MIT License](./LICENSE).

If you use, fork, redistribute, or showcase visuals and architecture diagrams created with **SpecPulse**, please include credit to **AdZard69 / SpecPulse** ([`github.com/AdZard69/specpulse`](https://github.com/AdZard69/specpulse)).

---

## Star History

<a href="https://www.star-history.com/#AdZard69/specpulse&Date">
 <picture>
   <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=AdZard69/specpulse&type=Date&theme=dark" />
   <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/svg?repos=AdZard69/specpulse&type=Date" />
   <img alt="SpecPulse Star History Chart" src="https://api.star-history.com/svg?repos=AdZard69/specpulse&type=Date" />
 </picture>
</a>
