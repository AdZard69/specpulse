# SpecPulse — Unified System Design & Anti-Bloat Control Plane

> **Purpose:** Blueprint for **SpecPulse**—a lean, local-first, Git & GitHub commit-tracked System Design Studio and AI Coding Guardrail built to solve passive *"watch AI write bloated spaghetti"* coding and actively train you into a strong HLD/LLD software engineer.

For the full suite of 10 HLD & LLD Mermaid diagrams, see [specpulse-system-design-mermaid.md](file:///home/adzard/system-design-approach-for-vibing/specpulse-system-design-mermaid.md).
For the concrete monorepo build specification and phased rollout plan, see [IMPLEMENTATION_PLAN.md](file:///home/adzard/system-design-approach-for-vibing/IMPLEMENTATION_PLAN.md).

---

## 1. The Real Problem & Design Philosophy

AI coding agents fail engineers in two connected ways:
1. **Unbounded code bloat:** AI jumps straight to generating 15 files and 1,000+ lines of wrapper classes, duplicated helpers, and undocumented coupling before any design boundary is agreed on.
2. **Loss of mental model:** Even when the code runs, you end up reading giant diffs instead of seeing *what architecture emerged*, *which design patterns were used*, *what tradeoffs were made*, and *what changed between commits*.

**SpecPulse fixes both at once** with two tightly coupled pieces:
- **A Design-First, Anti-Bloat AI Workflow:** AI proposes a compact 60-second contract (HLD impact, LLD classes/patterns, and a bloat budget) *before* coding, then gets verified against real AST/schema parsing and 6 concrete fitness rules on commit.
- **ONE Unified Visual Web Studio:** One single interactive web app that turns commit snapshots into ByteByteGo-grade HLD boards, UML LLD class/pattern diagrams, Problem → Solution tradeoff cards, and all remaining diagram lenses—with zero tool-juggling.

---

## 2. Why ONE Unified Web Studio (Rejected vs. Chosen Approaches)

| Approach | Verdict | Why |
| :--- | :--- | :--- |
| **3 separate tools (HTML + Excalidraw + Mermaid)** | ❌ Rejected | Maintaining 3 synced renderers causes engineering bloat, layout drift, and context-switching overhead. |
| **Forking / hacking Mermaid internals** | ❌ Rejected | Mermaid is ~15 rigid parsers and D3/dagre/elk SVG renderers. Extending it for ByteByteGo tech logos, UML pattern cards, and code jumps traps you in SVG plumbing. |
| **Ad-hoc "ask AI to generate raw HTML per feature"** | ❌ Rejected | Burns tokens reinventing layouts, produces inconsistent 1,500-line HTML blobs, hallucinates architecture instead of reading code, and has no commit time-travel. |
| **ONE Unified Web App + Hybrid Dual-Renderer** | ✅ **Chosen** | AI and deterministic code parsers write one tiny, canonical JSON snapshot per commit. **One web app** renders core HLD/LLD at ByteByteGo/UML quality and styles Mermaid/SVG templates for everything else. |

---

## 3. Visual Design System

The unified web app uses one design system with three switchable skins (**ByteByteGo Dark**, **Clean Light**, and **Sketch Mode** via `rough.js` + hand-drawn typography for protocol/mental-model notes):

1. **ByteByteGo-Style HLD Canvas:** Dashed group containers (`Frontend`, `Backend`, `Data`, `Async/Queues`), bundled real SVG tech logos (`simple-icons` + `devicon` + cloud icon pack + generic fallback), colored directional edges, and numbered step badges (`1 → 2 → 3`).
2. **Crisp UML LLD & Pattern Cards:** Class/interface/enum boxes (`I` / `C` / `E` badges, visibility markers, typed fields, methods, multiplicities) tagged directly with the GoF or architectural pattern they implement (`Strategy`, `State`, `Observer`, `Repository`, `Outbox`).
3. **Commit "Problem → Solution" Tradeoff Cards:** ByteByteGo cheatsheet-style cards generated per commit showing *why* a change was made (e.g., *"Added Redis Cache-Aside to cut read latency"*), the tradeoff introduced, and click-to-jump `file:line` links.

---

## 4. High-Level Architecture Overview

```mermaid
flowchart TB
    subgraph Repo["Repository Truth Sources"]
        AST["AST & Imports (ts-morph / tree-sitter)"]
        Schema["DB Schemas & Migrations (Prisma / SQL)"]
        Config["Infra & Config (.env.example, Docker, CI)"]
        Git["Git & GitHub History (commits, diffs, PRs)"]
    end

    subgraph Engine["SpecPulse Engine (CLI + Watcher + Hook + MCP)"]
        Gate["Pre-Code 60s Contract & Bloat Budget"]
        Stage1["Stage 1: Deterministic Extractor (code-grounded)"]
        Stage2["Stage 2: Diff-Scoped AI Learning Enricher"]
        Fitness["6 Architecture & Anti-Bloat Rules (SP-01..SP-06)"]
        Store["Commit Store (Orphan Git Ref + SQLite + GitHub Sync)"]
    end

    subgraph Studio["ONE Unified Web Studio (Single Cockpit)"]
        Custom["Custom Interactive Canvas (React Flow + ELK + SVG Logos)"]
        Mermaid["Embedded Themed Mermaid + SVG Post-Processor"]
        Templates["Lightweight React/SVG Templates (Swimlanes, Fishbone, Wardley)"]
        Slider["Git & GitHub Commit Time-Slider + Socratic Drills"]
    end

    AST --> Stage1
    Schema --> Stage1
    Config --> Stage1
    Git --> Stage1

    Gate -. "MCP contract check" .-> AST
    Stage1 --> Stage2
    Stage2 --> Fitness
    Fitness --> Store

    Store --> Custom
    Store --> Mermaid
    Store --> Templates
    Store --> Slider
```

---

## 5. Anti-Bloat AI Workflow & Learning Loop

1. **Pre-Code 60-Second Contract (`specpulse-mcp` / Agent Rule):**
   Before editing files, the AI agent reads the current architecture snapshot and proposes:
   - Affected HLD nodes/edges
   - Planned LLD classes/interfaces and named design patterns
   - A **bloat budget** (max new files, target module boundary, max function/file size)
2. **Live Working-Tree Preview (During Coding):**
   A debounced file watcher updates a transient `working-tree` preview in the Studio while code is edited—gracefully keeping the last valid AST parse if a file has temporary syntax errors mid-edit.
3. **Post-Commit Verification & Story (`git commit`):**
   - Stage 1 parses only changed files + schemas deterministically.
   - The 6 Fitness Rules check the diff for anti-patterns and bloat.
   - Stage 2 sends only `git diff` + the changed subgraph to an LLM (configurable API or local Ollama fallback; runs offline without Stage 2 if no key is set) to produce a **Problem → Solution card**, tradeoff summary, and **2–3 commit-scoped Socratic drill questions**.
4. **Active Mastery Over Passive Reading:**
   Every node/class in the Studio exposes: *Pattern used*, *Why over alternatives*, *What breaks at 10x traffic*, and *Click to open `file:line`*.

---

## 6. Canonical Snapshot & Contract Schema (`CommitSnapshot`)

Both AI pre-code contracts and post-commit code extractors speak one minimal JSON schema (`.arch/schema.json`):

```ts
export interface CommitSnapshot {
  commitSha: string;          // "working-tree" during live edit, or 40-char SHA
  parentSha: string | null;
  branch: string;
  githubUrl?: string;         // e.g. https://github.com/org/repo/commit/<sha>
  timestamp: string;
  summary: {
    intent: string;
    complexityDelta: number;  // +/- files, LOC, cyclomatic complexity vs parent
  };
  nodes: ArchNode[];          // HLD containers/services/stores with iconSlug & group
  edges: ArchEdge[];          // Protocol, authGuard, stepNumber, isAsync, criticalPath
  classes: ClassEntity[];     // UML classes/interfaces/enums, patternTag, fields, methods
  decisions: DesignDecision[];// Problem -> Solution tradeoff card for this commit
  findings: FitnessFinding[]; // SP-01..SP-06 PASS / WARN / FAIL with file:line
  drills: DrillQuestion[];    // 2-3 commit-scoped HLD/LLD questions
  lenses: MermaidLens[];      // Embedded Mermaid / template lens specs keyed to this commit
}
```

---

## 7. The 6 Concrete Architecture & Anti-Bloat Fitness Rules

| Rule ID | Name | What It Catches (Deterministic AST / Schema Check) | Severity |
| :--- | :--- | :--- | :--- |
| **`SP-01`** | **Unbounded / N+1 Query** | `findMany` / `SELECT` without `take`/`LIMIT`/pagination, or DB queries inside loops (`for`/`map`) | `FAIL` |
| **`SP-02`** | **Serial Async Bottleneck** | Multiple independent `await` calls inside a request handler that can run via `Promise.all` | `WARN` |
| **`SP-03`** | **Fail-Open / Missing Auth Guard** | Mutating/private route missing auth/RBAC middleware, or permissive fallback (`catch` returning `allow: true`) | `FAIL` |
| **`SP-04`** | **Circular Module Coupling** | Import cycle across domain modules or direct cross-layer skip (e.g., UI/Route calling DB model bypassing service/repository) | `FAIL` |
| **`SP-05`** | **Code & File Bloat Breach** | File > 300 LOC, function > 50 LOC, pass-through wrapper class/file with zero logic, or exceeding pre-code contract file budget | `WARN` / `FAIL` |
| **`SP-06`** | **Contract Drift** | Commit introduces an external service, DB table, queue, or edge not declared in the approved pre-code design contract | `WARN` |

---

## 8. Auto-Update & Local + GitHub Commit Tracking

- **Zero Pollution on `main`:** Verified commit snapshots are stored in a true orphan Git ref (`refs/arch/snapshots`) plus a fast local SQLite read index (`.git/specpulse/index.db`). Feature and `main` diffs stay 100% clean.
- **GitHub Sync & Panel Integration:** Because orphan refs are not pushed by default, SpecPulse configures a lightweight push/fetch refspec (and optional GitHub Action workflow):
  - `git push origin refs/arch/snapshots:refs/arch/snapshots`
  - `git fetch origin refs/arch/snapshots:refs/arch/snapshots`
- **Commit Time-Slider Panel:** Select any local or fetched GitHub commit (`Commit A` → `Commit B`) in the sidebar to inspect **Green (added)**, **Amber (modified)**, **Red (removed)** architecture diffs, complexity deltas, and direct links to the GitHub commit/PR.

---

## 9. Unified 34-Diagram Coverage Strategy

Rather than building 34 layout engines or compromising core HLD/LLD beauty, the **single Unified Web Studio** routes every diagram type across 3 rendering tiers:

| Tier | Rendering Engine (Inside One Web App) | Diagrams Covered |
| :--- | :--- | :--- |
| **Tier 1: Custom Interactive Canvas** | React Flow + ELK.js + Bundled Tech SVG Logos + Code-Jump Links | **Architecture Diagram** (ByteByteGo HLD), **Class Diagram** (UML + GoF Patterns), **Entity Relationship Diagram (ERD)**, **Sequence Diagram** (Logo Actors + Latency), **Block Diagram**, **C4 Diagram** (mapped to Zoom 0/1/2), **Agentflow** |
| **Tier 2: Embedded Themed Mermaid + SVG Post-Processor** | Mermaid Engine wrapped in ByteByteGo Dark / Light / Sketch CSS + SVG Icon Injector | **Flowchart**, **State Diagram**, **Packet Diagram**, **Requirement Diagram**, **ZenUML**, **GitGraph**, **Gantt Chart**, **Kanban Diagram**, **Timeline**, **Pie Chart**, **Quadrant Chart**, **Radar Chart**, **Sankey Diagram**, **Treemap**, **XY Chart**, **Mindmap**, **User Journey** |
| **Tier 3: Lightweight React/SVG Templates** | Small dedicated React/SVG components sharing the same theme tokens | **Event Modeling**, **Swimlanes Diagram** (CI/CD pipeline), **Use Case Diagram**, **JSON & YAML Diagram**, **TreeView** (Repo/AST explorer), **Venn Diagram**, **Cynefin Framework**, **Ishikawa (Fishbone) Diagram**, **Railroad Diagram**, **Wardley Map** |

*Total coverage: **34 / 34** diagram types inside one unified panel, keeping custom engineering effort strictly focused on the high-leverage Tier 1 views.*

---

## 10. Lean Phased Build Roadmap

- **Phase 1 — Unified Studio + AI Contract Discipline (Ship First):**
  - Define `CommitSnapshot` JSON schema (`packages/schema`) + Agent Design-First kit (`presets/agents/`).
  - Build the single React Web Studio (`packages/studio`: ByteByteGo HLD canvas, UML Class/Pattern view, Commit Time-Slider, Problem→Solution cards, and Embedded Themed Mermaid + SVG template tabs).
  - Validate with snapshots from real JS/TS codebases (e.g., Express + Prisma + Socket.IO + Payment Gateways).
- **Phase 2 — Ground Truth in Code (Zero Hallucination):**
  - Implement Stage 1 deterministic extractor (`ts-morph` with `allowJs: true` supporting **both JS ESM and TypeScript**, plus Prisma DMMF/SQL & Express/Socket walkers).
  - Enforce all 6 fitness rules (`SP-01..SP-06`) via CLI/Git hooks + add debounced live working-tree preview + `refs/arch/snapshots` & SQLite storage.
  - Add Stage 2 diff-scoped LLM learning enricher (optional API / local model + offline fallback).
- **Phase 3 — Active Guardrails & Multi-Machine GitHub Sync:**
  - Expose `specpulse-mcp` (`read_architecture_context`, `propose_contract`, `verify_architecture_diff`) so AI coders cannot finish a task with red fitness violations.
  - Add automated GitHub Action PR checks + `refs/arch/snapshots` sync + full 34/34 Tier 3 template polish.

See [IMPLEMENTATION_PLAN.md](file:///home/adzard/system-design-approach-for-vibing/IMPLEMENTATION_PLAN.md) for exact package structure, dependencies, verification targets, and rollout steps.
