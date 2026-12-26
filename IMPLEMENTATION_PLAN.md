# SpecPulse — Core Implementation Plan

> **Purpose:** Actionable build plan for **SpecPulse**—a lean, local-first & GitHub-synced System Design Control Plane built to **diagnose, visualize, and step-by-step resolve** spaghetti code, oversized modules, N+1 database traps, and architectural drift in real-world **Node.js / Express / Prisma / PostgreSQL** (JS ESM & TypeScript) backends.

---

## 1. Core Engineering Principles (Built Into SpecPulse)

1. **Works on Messy Legacy Code AND Greenfield Projects:** Real backends often mix plain `.js`/`.mjs` ESM, `.ts`/`.tsx`, fat Express controllers, multi-thousand-line services, Socket.IO rooms, and large Prisma schemas without `tsconfig.json`. Stage 1 parses **both JS ESM and TS** (`ts-morph` with `allowJs: true`) plus Prisma schemas out of the box.
2. **Diagnose → Visualize → Resolve Step-by-Step:** SpecPulse does not stop at passive diagrams. Every scan computes module coupling hotspots, flags concrete `SP-01..SP-06` violations with `file:line` precision, and turns tangled modules into ordered, single-slice refactor steps so complexity shrinks commit by commit.
3. **ONE Unified Web Studio:** No separate Excalidraw files or static HTML dumps. One local React app renders Tier 1 (React Flow + ELK + bundled SVG tech logos), Tier 2 (Embedded Themed Mermaid + SVG icon injector), and Tier 3 (shared-theme SVG templates).
4. **Zero Repo Pollution:** Commit snapshots and refactor telemetry live in an orphan Git ref (`refs/arch/snapshots`) + local `.git/specpulse/index.db`, keeping `main` and feature PR diffs clean.
5. **Anti-Bloat Inside SpecPulse Itself:** Every SpecPulse package follows `SP-01..SP-06` (`<= 300` LOC/file, `<= 50` LOC/function, zero speculative wrappers).

---

## 2. Lean Monorepo Architecture

```text
specpulse/
├── package.json                 # npm workspaces (Node >= 20, strict TS ESM)
├── presets/
│   └── agents/                  # Drop-in AGENTS.md & .agents/skills/ (SP-01..SP-06 + slice discipline)
├── packages/
│   ├── schema/                  # Canonical CommitSnapshot, ContractProposal & SlicePlan types + diff engine
│   ├── analyzer/                # JS/TS AST + Express/Socket + Prisma DMMF + SP-01..SP-06 + Hotspot/Slice Planner
│   ├── store/                   # Orphan Git ref (refs/arch/snapshots) + SQLite read index + GitHub sync
│   ├── studio/                  # ONE Unified Web Studio (React + Vite + @xyflow/react + elkjs + mermaid + roughjs)
│   ├── cli/                     # `specpulse` CLI (init, analyze, check, plan, watch, ui, sync)
│   └── mcp/                     # `specpulse-mcp` stdio server (@modelcontextprotocol/sdk)
```

### Minimal Proven Stack
- **AST & Schema:** `ts-morph` (`allowJs: true`), `@prisma/internals` (Prisma DMMF)
- **Validation & Layout:** `zod`, `elkjs`
- **Unified Studio:** `react`, `vite`, `@xyflow/react`, `mermaid`, `roughjs`, `simple-icons` (+ cloud/infra SVG registry & fallback icon)
- **Persistence & Git:** `node:sqlite` (or `better-sqlite3`) + native Git plumbing (`hash-object`, `mktree`, `commit-tree`, `update-ref`)
- **Agent Protocol:** `@modelcontextprotocol/sdk`

---

## 3. Canonical Data & Resolution Schema (`packages/schema`)

All packages communicate through one validated `CommitSnapshot` JSON contract:

1. **Commit & Complexity Telemetry:**
   - `commitSha` (`"working-tree"` or 40-char SHA), `parentSha`, `branch`, `githubUrl`, `timestamp`
   - `summary`: `{ intent, moduleCount, totalLoc, maxFileLoc, hotspotCount, complexityScore, complexityDelta }`
2. **HLD & Module Coupling Graph:**
   - `nodes: ArchNode[]` (`id`, `kind`, `iconSlug`, `label`, `groupBox`, `loc`, `fanIn`, `fanOut`, `filePath`, `lineStart`, `healthStatus`)
   - `edges: ArchEdge[]` (`id`, `fromId`, `toId`, `protocol`, `authGuard`, `stepNumber`, `isAsync`, `isCriticalPath`, `isCycle`, `isLayerViolation`)
3. **LLD & Database Layer:**
   - `classes: ClassEntity[]` (`id`, `stereotype` (`class` | `interface` | `enum` | `service`), `name`, `patternTag`, `fields`, `methods`, `relations`, `filePath`, `lineStart`)
   - `dataModels: DataModelEntity[]` (Prisma models, relations, indexes, missing-index warnings)
4. **Diagnostics, Decisions & Step-by-Step Untangling:**
   - `findings: FitnessFinding[]` (`ruleId`: `SP-01..SP-06`, `severity`, `nodeId`, `filePath`, `lineNumber`, `message`, `fixHint`)
   - `refactorSlices: RefactorSlice[]` (`id`, `priority`, `targetNodeId`, `title`, `problem`, `steps`, `targetFiles`, `expectedPattern`, `estimatedBlastRadius`)
   - `decisions: DesignDecision[]` (`id`, `problem`, `solution`, `patternName`, `tradeoff`, `failureAt10x`)
   - `drills: DrillQuestion[]` (`id`, `topicTag`, `question`, `expectedKeyPoints`, `optional`)
   - `lenses: DiagramLens[]` (`id`, `kind`, `tier` (`1` | `2` | `3`), `title`, `spec`)
5. **Snapshot Diff Helper (`diffSnapshots(prev, next)`):**
   - Computes added/modified/removed nodes, edges, classes, and resolved vs. newly introduced `SP-01..SP-06` findings—so you literally watch architectural bloat shrink across commits.

---

## 4. Core Implementation Phases (Step-by-Step Build)

### Phase 1 — Schema, Diagnostic Contract & Unified Web Studio (`packages/schema`, `packages/studio`)
**Goal:** Build the visual control room first so architecture, coupling hotspots, and commit diffs are crystal clear.

1. **`packages/schema`:**
   - Define `CommitSnapshot`, `ContractProposal`, `RefactorSlice`, and `diffSnapshots(A, B)` with strict Zod validation and unit tests.
2. **`packages/studio`:**
   - **Unified Skin Switcher:** `ByteByteGo Dark`, `Clean Light`, and `Sketch Mode` (`rough.js` + hand-drawn typography).
   - **3-Zoom Interactive Canvas (`@xyflow/react` + `elkjs`):**
     - *Zoom 0 (System HLD):* Dashed group containers (`Routes`, `Services`, `Data`, `Realtime`, `External APIs`), bundled SVG tech logos, numbered request flows (`1 -> 2 -> 3`), and health badges.
     - *Zoom 1 (Spaghetti & Coupling Heatmap):* Highlights oversized modules (`LOC`), fan-in/fan-out weights, circular import edges, and direct Route → Prisma layer skips.
     - *Zoom 2 (LLD UML + Prisma ERD + Sequence):* UML cards (`C`/`I`/`E` badges, GoF `patternTag` pills), ERD tables + index markers, numbered sequence flows, and click-to-jump `file:line` links.
   - **Resolve-Next Sidebar & Commit Time-Slider:**
     - Commit slider (`Commit A -> Commit B` + `"working-tree"`) highlighting Green added, Amber modified, Red removed, and complexity score delta.
     - Ordered **"Resolve Next" Slice Panel** listing ranked refactor slices (`RefactorSlice[]`) with `SP-01..SP-06` findings and `Problem -> Solution` cards.
   - **Tier 2 & Tier 3 Lenses (Same App):** Embedded Themed Mermaid renderer with SVG icon post-processing + shared-theme SVG templates (Swimlanes, TreeView, JSON/YAML tree, Fishbone, Wardley, Event Modeling).
- **Verification Gate:** Render a multi-commit fixture simulating a tangled Express/Prisma backend evolving across 3 cleanup commits (showing a God-service + N+1 loop flagged red in Commit 1 and turning green in Commit 3).

---

### Phase 2 — Deterministic Backend Analyzer, Slice Planner & Git Store (`packages/analyzer`, `packages/store`, `packages/cli`)
**Goal:** Automatically parse real Node/Express/Prisma codebases, diagnose hidden bloat, and generate step-by-step resolution slices.

1. **Stage 1 Deterministic Extractors (`ExtractorPlugin`):**
   - `JsTsAstExtractor`: Uses `ts-morph` (`allowJs: true`) to build the file/module import graph, compute LOC & function lengths, extract classes/factories/services, detect Express route mounts (`app.use`, `router.get/post/put/patch/delete`), inspect middleware chains (auth/RBAC/validation), and detect Socket.IO namespaces/rooms.
   - `PrismaSchemaExtractor`: Uses `@prisma/internals` DMMF to extract models, foreign keys, `@@index` definitions, and relation graphs.
   - `InfraConfigExtractor`: Reads `package.json`, `.env.example`, and Docker/CI configs to map PostgreSQL, Redis, queues, WebSockets, object storage, and payment/external gateways automatically.
2. **6 Fitness & Anti-Bloat Rules (`SP-01..SP-06`):**
   - `SP-01` **Unbounded / N+1 Query (`FAIL`):** `findMany`/`SELECT` lacking `take`/`LIMIT`, or Prisma/SQL queries inside `for` / `while` / `.map` / `.forEach` loops.
   - `SP-02` **Serial Async Bottleneck (`WARN`):** Sequential independent `await` statements in a block that can run concurrently via `Promise.all`.
   - `SP-03` **Fail-Open / Missing Auth Guard (`FAIL`):** Mutating/private Express routes or socket handlers lacking auth/RBAC middleware, or permissive catch fallbacks.
   - `SP-04` **Circular Coupling & Layer Skip (`FAIL`):** Tarjan/DFS cycle detection across module imports + flagging controllers/routes importing `prisma` directly when service/repository boundaries exist.
   - `SP-05` **Code & God-File Bloat (`WARN`/`FAIL`):** Files `> 300` LOC, functions `> 50` LOC, high fan-out hubs, or zero-logic pass-through wrappers.
   - `SP-06` **Contract Drift (`WARN`):** Diffing newly added services, tables, or external dependencies against `.arch/contract.json`.
3. **Deterministic Slice Planner (`buildRefactorSlices`):**
   - Aggregates `SP-01..SP-06` + coupling metrics per module, ranks hotspots by `(severityWeight * fanIn + locExcess)`, and emits small, safe, single-responsibility steps (e.g., *Slice 1: batch N+1 query → Slice 2: extract route DB calls to repository → Slice 3: split 1,000-LOC God-service along read/write boundaries*).
4. **Stage 2 Diff-Scoped AI Enricher (Optional, Offline-Safe):**
   - Sends *only* `git diff` + changed subgraph JSON to a configured LLM (API or local Ollama) to enrich `DesignDecision` (`Problem -> Solution`, `failureAt10x`) and `DrillQuestion[]`; falls back cleanly when offline.
5. **Orphan Git Ref + SQLite Store (`packages/store`) & CLI (`packages/cli`):**
   - Persist snapshots to `refs/arch/snapshots` + `.git/specpulse/index.db`.
   - CLI commands: `specpulse init`, `specpulse analyze`, `specpulse check`, `specpulse plan` (prints ranked untangling slices in terminal), `specpulse watch` (debounced working-tree preview with last-valid-AST fallback), `specpulse ui`, and `specpulse sync`.
- **Verification Gate:** Run `specpulse analyze`, `specpulse plan`, and `specpulse check` against a messy Express + Prisma test fixture (with a 400+ LOC service, loop `findUnique`, direct route `prisma` call, and circular import) and confirm every flaw, dependency edge, and ranked refactor slice is accurately produced.

---

### Phase 3 — `specpulse-mcp` Guardrail & Step-by-Step AI Coding Loop (`packages/mcp`, `presets/agents/`)
**Goal:** Turn SpecPulse into an active co-pilot constraint so AI coding agents help untangle backends one clean slice at a time instead of adding new bloat.

1. **`specpulse-mcp` Server Tools:**
   - `read_architecture_context(repoRoot)` — Returns current HLD/LLD graph, active hotspots, and module boundaries.
   - `plan_refactor_slice(repoRoot, targetModule)` — Feeds the AI agent the exact next ranked slice (`RefactorSlice`) + affected files + bloat budget so it repairs spaghetti incrementally without giant rewrites.
   - `propose_contract(proposal)` — Validates proposed HLD/LLD changes and file/LOC limits into `.arch/contract.json` before edits start.
   - `verify_architecture_diff(repoRoot)` — Evaluates working-tree edits against `SP-01..SP-06`; rejects completion with exact `ruleId`, `file:line`, and `fixHint` on failure.
2. **Drop-In Agent Preset & GitHub Action (`presets/agents/`):**
   - Standardized `AGENTS.md` + planner/implementer/reviewer skill templates enforcing the 60-second contract and slice-by-slice workflow.
   - Reusable GitHub Action workflow running `specpulse check` on PRs and syncing `refs/arch/snapshots` on merge.
3. **Complete 34/34 Tier 3 Visual Polish:** Add any remaining Tier 3 lightweight SVG diagram templates (Cynefin, Railroad, Venn, Use Case).

---

## 5. Execution Sequence

1. **Milestone 1 (Days 1–3):** Ship `packages/schema` + `presets/agents/` + `packages/studio` (HLD/Coupling/UML canvases, Time-Slider, Resolve-Next panel, ByteByteGo/Light/Sketch skins).
2. **Milestone 2 (Days 4–7):** Ship `packages/analyzer` (JS ESM + TS + Prisma extractors, `SP-01..SP-06`, deterministic `buildRefactorSlices`) + `packages/store` + `packages/cli` (`analyze`, `plan`, `check`, `watch`, `ui`).
3. **Milestone 3 (Week 2):** Ship `packages/mcp` (`read_architecture_context`, `plan_refactor_slice`, `propose_contract`, `verify_architecture_diff`) + GitHub sync/CI template + full Tier 3 lens parity.
