# SpecPulse

**A local-first, zero-token System Design Control Plane, OOP/LLD Visualizer, and Anti-Bloat Guardrail for JavaScript, TypeScript, Express, and Prisma codebases.**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Node >= 20](https://img.shields.io/badge/node-%3E%3D20.0.0-brightgreen.svg)](https://nodejs.org)
[![Zero LLM Tokens](https://img.shields.io/badge/Analyzer-0%20LLM%20Tokens-success.svg)](#how-it-works-0-llm-tokens)

AI coding agents and fast-moving teams make it easy to ship working endpoints—while silently creating 800-line God services, hidden circular imports, unindexed Prisma tables, N+1 query loops, and architectural drift that nobody sees until production hurts.

**SpecPulse inspects your real codebase statically in seconds**—using zero LLM tokens—and renders one unified interactive Studio for HLD graphs, module coupling, OOP/UML class hierarchies, request/WebSocket sequences, Prisma ERDs, Mermaid lenses, and ranked refactoring slices backed by Git commit history.

---

## Key Capabilities

- **100% Local & Deterministic (0 Tokens):** Static AST (`ts-morph` with JS + TS support), Prisma schema parsing, Express/Socket.IO route tracing, and `SP-01`..`SP-06` fitness rules run offline on your machine in ~1–2 seconds with no API key.
- **ONE Unified Visual Studio (`specpulse ui` / `specpulse watch`):**
  - **Zoom 0: HLD** — Subsystem & file architecture graph with infra containers (`PostgreSQL`, `Redis`, queues, gateways), search focus, violation-edge filtering, and MiniMap.
  - **Zoom 1: Coupling** — Cross-module dependencies highlighting cycles and controller/route layer skips (`SP-04`).
  - **Zoom 2: OOP / UML** — Class, interface, enum, and service-object cards with GoF/pattern tags (`Strategy`, `Factory`, `Repository`, `Observer`, `Adapter`, `Singleton`, `GodClass`), module scope filtering, and proposed target UML previews.
  - **Sequence** — Clean participant lifeline diagrams for HTTP & Socket.IO flows + extracted Prisma enum state machines + exportable SVG and clickable `file:line` hops.
  - **Prisma ERD** — Interactive database models with field types, index coverage highlights (`0 indexes` filter), clickable foreign-key navigation, and Pan/Zoom canvas view.
  - **Mermaid Lenses & SVG Templates** — Full-resolution zoomable/pannable Mermaid viewer (with live DSL split editor, copy DSL, SVG export) plus TreeView, Fishbone, Swimlanes, and Wardley views.
  - **19 WCAG-Checked Developer Themes** — Instant switching across dark, high-contrast, light, and custom skins via the Theme Studio modal.
- **Git-Native Snapshot History Without Polluting `main`:** Stores `CommitSnapshot` JSON payloads inside an orphan Git ref (`refs/arch/snapshots`) indexed locally by SQLite (`.git/specpulse/index.db`), complete with a commit time-slider and A/B architectural diffing.
- **MCP Guardrail for AI Coders (`specpulse-mcp`):** Gives Cursor, Claude Code, Antigravity, or other MCP clients compact architectural JSON and fitness verification—saving context tokens instead of having agents blindly grep 100 files.

---

## How It Works (0 LLM Tokens)

SpecPulse does **not** call an LLM to generate its graphs, UML cards, sequence diagrams, ERDs, findings, or refactoring plans:

```text
Your Repo (.js / .ts / schema.prisma / .env / Docker)
   │
   ▼  @specpulse/analyzer (100% deterministic, offline, 0 tokens)
   ├── ts-morph AST Walker       ──▶ Module import graph, HLD nodes, call edges
   ├── OOP & Pattern Extractor   ──▶ Classes, interfaces, service-objects, GoF tags
   ├── Express & Socket Walker   ──▶ Multi-hop HTTP & WebSocket sequence flows
   ├── Prisma & Infra Parser     ──▶ ERD tables, FKs, indexes, enum state machines
   └── Fitness & Slice Engine    ──▶ SP-01..SP-06 violations + ranked slices
   │
   ▼  @specpulse/store
   └── Orphan Git Ref (refs/arch/snapshots) + SQLite (.git/specpulse/index.db)
   │
   ├──▶ @specpulse/studio  (Interactive React Flow + ELK + Mermaid web UI)
   ├──▶ @specpulse/cli     (CI checks & ranked terminal refactor plans)
   └──▶ @specpulse/mcp     (Optional token-saving bridge for IDE coding agents)
```

*(Optionally, external AI assistants connected via MCP can read `read_architecture_context`, submit pre-code budgets via `propose_contract`, and validate edits with `verify_architecture_diff` before finishing a task.)*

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

### 2. Link the CLI & MCP Binaries Globally

```bash
npm link -w @specpulse/cli -w @specpulse/mcp
```

### 3. Run on Any JS/TS/Node/Prisma Repository

```bash
cd /path/to/your-backend

specpulse init .      # Configure orphan snapshot refspecs + .arch template
specpulse analyze .   # Parse codebase & save snapshot for HEAD (0 LLM tokens)
specpulse plan .      # Print highest-priority untangling slices in terminal
specpulse check .     # Fail CI/commit on SP-01..SP-06 FAIL violations
specpulse ui .        # Open SpecPulse Studio at http://localhost:4318
```

Use `specpulse watch .` to analyze the working tree continuously while editing and auto-refresh Studio on file changes.

### 4. Sync Architecture Snapshots via GitHub

Because snapshot history lives in an orphan Git ref (`refs/arch/snapshots`) rather than your source branches:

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
| **`SP-02`** | **Serial Async Bottleneck** | Independent sequential `await` calls inside handlers that can be parallelized with `Promise.all` | `WARN` |
| **`SP-03`** | **Missing Auth Guard** | Mutating routes (`POST`/`PUT`/`PATCH`/`DELETE`) missing auth/RBAC middleware or webhook verification | `FAIL` |
| **`SP-04`** | **Circular / Layer Skip** | Cross-module import cycles or route/controller handlers calling DB models directly | `FAIL` |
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
- `read_architecture_context` — Returns current modules, OOP classes/patterns, Prisma models, and top complexity hotspots.
- `plan_refactor_slice` — Returns the next concrete refactoring slice with step-by-step targets and optional proposed UML.
- `propose_contract` — Writes a pre-code file budget and expected boundaries to `.arch/contract.json`.
- `verify_architecture_diff` — Runs `SP-01`..`SP-06` verification and fails if blocking regressions are present.

---

## Monorepo Architecture

| Package | Role |
| :--- | :--- |
| [`packages/schema`](./packages/schema) | Zod schemas (`CommitSnapshot`, `ContractProposal`) and snapshot diffing |
| [`packages/store`](./packages/store) | Orphan Git ref persistence (`refs/arch/snapshots`) and SQLite index |
| [`packages/analyzer`](./packages/analyzer) | Deterministic AST, OOP, sequence, Prisma, infra, and rule engine |
| [`packages/cli`](./packages/cli) | Command-line workflow + local Studio HTTP server |
| [`packages/mcp`](./packages/mcp) | Model Context Protocol stdio server |
| [`packages/studio`](./packages/studio) | Interactive Studio web UI (React 19 + React Flow + ELK + Mermaid) |
| [`presets/`](./presets) | Optional agent rules & diagram reference snippets |

Additional design blueprints and reference Mermaid specs are documented in [IMPLEMENTATION_PLAN.md](./IMPLEMENTATION_PLAN.md) and [specpulse-system-design-mermaid.md](./specpulse-system-design-mermaid.md).

---

## Contributing & License

Contributions are welcome! Please read [CONTRIBUTING.md](./CONTRIBUTING.md) before opening a pull request.

Released under the [MIT License](./LICENSE).
