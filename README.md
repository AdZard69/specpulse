# SpecPulse — Complete System Design (Mermaid HLD & LLD)

> **Purpose:** Blueprint for **SpecPulse**, a local-first, Git-commit-tracked System Design & Architecture Control Plane built to solve the passive "watch AI write spaghetti" problem—continuously upgrading both **your HLD/LLD engineering mastery** and **the quality of your systems**.

---

## 1. HLD — End-to-System Topology & Core Pipelines

```mermaid
flowchart TB
    subgraph Repo["Repository Truth Sources"]
        AST["AST & Imports (ts-morph / tree-sitter)"]
        Schema["DB Schemas & Migrations (Prisma / SQL)"]
        Config["Infra & Config (.env.example, Docker, Render, Vercel)"]
        Git["Git History (commits, diffs, branches)"]
        Metrics["Benchmarks & Scans (p50/p95/p99, Snyk, CI)"]
    end

    subgraph Engine["SpecPulse Local Engine (CLI + Hook + MCP)"]
        Stage1["Stage 1: Deterministic Extractor (100% code-grounded)"]
        Stage2["Stage 2: Diff-Scoped AI Enricher (intent & failure modes)"]
        IR["Canonical Architecture IR (typed graph + invariants)"]
        Fitness["Architecture Fitness Linter (N+1, fail-open, RBAC, cycles)"]
        Store["Snapshot Store (refs/arch/snapshots + local SQLite)"]
    end

    subgraph Projections["3 Synced Visual Renderers"]
        HTML["Interactive HTML Canvas (React Flow + ELK.js + SVG Tech Logos)"]
        Excal["Excalidraw Contract Board (2-way .excalidraw sync)"]
        Mmd["Smart Mermaid Generator (on-demand lens view)"]
    end

    subgraph Engineer["Active Engineer Feedback Loop"]
        PreGate["Pre-Code Contract -> AI Prompt & MCP Guardrail"]
        Slider["Git Commit Time-Slider (Added / Modified / Removed Diff)"]
        Coach["Commit-Scoped HLD/LLD Interrogation Drills"]
    end

    AST --> Stage1
    Schema --> Stage1
    Config --> Stage1
    Git --> Stage1
    Metrics --> Stage1

    Stage1 --> Stage2
    Stage2 --> IR
    IR --> Fitness
    IR --> Store
    Fitness --> Store

    Store --> HTML
    Store --> Excal
    Store --> Mmd

    Excal --> PreGate
    PreGate -. "MCP tools & invariants" .-> AST
    Store --> Slider
    Fitness --> Coach
```

---

## 2. LLD — Auto-Update Pipeline & Git Commit Time-Travel

```mermaid
sequenceDiagram
    autonumber
    actor Dev as Engineer / AI Coder
    participant Hook as post-commit Hook / Watcher
    participant Parse as Stage 1 Deterministic AST & Schema
    participant DiffAI as Stage 2 Diff Summarizer
    participant Lint as Fitness Linter
    participant GitArch as refs/arch/snapshots (Orphan Git Ref)
    participant Cockpit as HTML + Excalidraw Cockpit

    Dev->>Hook: git commit -m "fix(scale): index lookup + parallelize detail"
    Hook->>Parse: Inspect changed files, Prisma schema, Express/Next routes
    Parse-->>Hook: Verified nodes, SQL tables, middlewares, dependencies
    Hook->>DiffAI: Send git diff + changed subgraph only (low token cost)
    DiffAI-->>Hook: Flow annotations, tradeoff notes, 2-3 drill questions
    Hook->>Lint: Run AST/schema rules (unbounded query, serial await, fail-open)
    Lint-->>Hook: FitnessFinding[] (PASS / WARN / FAIL per node & edge)
    Hook->>GitArch: Write snapshot JSON indexed by Commit SHA + Metrics delta
    Dev->>Cockpit: Drag Commit Time-Slider (Commit A -> Commit B)
    Cockpit->>GitArch: Fetch Snapshot(A) and Snapshot(B)
    Cockpit-->>Dev: Highlight Green added, Amber modified, Red removed + p95 delta
```

---

## 3. LLD — Multi-Zoom Visual Router (HLD ↔ LLD + Logos + Excalidraw + Mermaid)

```mermaid
flowchart LR
    IR["Canonical Snapshot JSON (Commit SHA)"] --> Router["Lens & Zoom Selector"]

    Router --> Z0["Zoom 0: System HLD Canvas"]
    Router --> Z1["Zoom 1: Container & Module Map"]
    Router --> Z2["Zoom 2: Endpoint & DB LLD"]

    subgraph Icons["ByteByteGo-Style SVG Icon Nodes"]
        Z0 --> I1["Users / DNS / Cloudflare / LB"]
        Z0 --> I2["Next.js Web / Vite Admin / API / Workers"]
        Z0 --> I3["PostgreSQL / Redis / S3 / Queue / QPay"]
    end

    Z1 --> ModGraph["Domain Coupling Graph + Middleware Chain + Socket Rooms"]
    Z2 --> CodeBind["Exact Sequence Flow + Prisma Tables + File:Line Links + Benchmark p95"]

    IR --> Out1["Interactive React Flow HTML UI"]
    IR --> Out2["Excalidraw JSON (.excalidraw)"]
    IR --> Out3["Mermaid Markdown (Sequence / ERD / State / Flowchart)"]
```

---

## 4. LLD — Core Domain Model & Plugin Architecture

```mermaid
classDiagram
    class CommitSnapshot {
        +string commitSha
        +string parentSha
        +string timestamp
        +string branch
        +List~ArchNode~ nodes
        +List~ArchEdge~ edges
        +List~FitnessFinding~ findings
        +List~DrillQuestion~ drills
        +BenchmarkSummary metrics
    }

    class ArchNode {
        +string id
        +string kind
        +string iconSlug
        +string label
        +string layer
        +string filePath
        +number lineStart
        +string healthStatus
    }

    class ArchEdge {
        +string id
        +string fromId
        +string toId
        +string protocol
        +string authGuard
        +boolean isAsync
        +boolean isCriticalPath
    }

    class FitnessFinding {
        +string ruleId
        +string severity
        +string nodeId
        +string message
        +string fixHint
    }

    class ExtractorPlugin {
        <<interface>>
        +string name
        +detect(repoRoot) boolean
        +extract(repoRoot, changedFiles) PartialGraph
    }

    class RendererPlugin {
        <<interface>>
        +string format
        +render(snapshot, diffTarget) string
    }

    CommitSnapshot "1" *-- "many" ArchNode
    CommitSnapshot "1" *-- "many" ArchEdge
    CommitSnapshot "1" *-- "many" FitnessFinding
    ExtractorPlugin ..> CommitSnapshot : produces
    RendererPlugin ..> CommitSnapshot : projects
```

---

## 5. LLD — Local Persistence Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    REPOSITORY ||--o{ COMMIT_SNAPSHOT : tracks
    COMMIT_SNAPSHOT ||--o{ ARCH_NODE : contains
    COMMIT_SNAPSHOT ||--o{ ARCH_EDGE : links
    COMMIT_SNAPSHOT ||--o{ FITNESS_FINDING : flags
    COMMIT_SNAPSHOT ||--o| BENCHMARK_SAMPLE : attaches
    COMMIT_SNAPSHOT ||--o{ DRILL_CHALLENGE : generates
    ARCH_NODE ||--o{ ARCH_EDGE : source_or_target
    ARCH_NODE ||--o{ FITNESS_FINDING : violated_at

    REPOSITORY {
        string id PK
        string name
        string rootPath
        string defaultBranch
    }

    COMMIT_SNAPSHOT {
        string sha PK
        string repoId FK
        string parentSha
        datetime committedAt
        int nodeCount
        int errorCount
    }

    FITNESS_FINDING {
        string id PK
        string commitSha FK
        string ruleId
        string severity
        string filePath
        int lineNumber
    }

    DRILL_CHALLENGE {
        string id PK
        string commitSha FK
        string topicTag
        string prompt
        boolean solved
    }
```

---

## 6. LLD — Pre-Code Contract & Anti-Autopilot Lifecycle

```mermaid
stateDiagram-v2
    [*] --> DraftInExcalidraw: Sketch HLD/LLD & Invariants
    DraftInExcalidraw --> ContractExported: Export Spec + Constraints to AI / MCP
    ContractExported --> CodeInProgress: AI / Engineer writes code
    CodeInProgress --> ExtractedOnCommit: post-commit triggers AST + Schema parse

    ExtractedOnCommit --> FitnessCheck: Run Architecture Linter & Contract Diff
    FitnessCheck --> BlockedRed: Violations (N+1, Fail-Open, Missing Auth, Contract Drift)
    BlockedRed --> CodeInProgress: AI / Engineer fixes highlighted node

    FitnessCheck --> VerifiedGreen: All Invariants & Boundaries Clean
    VerifiedGreen --> DrillPrompted: Present 2-3 Commit HLD/LLD Tradeoff Drills
    DrillPrompted --> [*]
```

---

## 7. Git Time-Travel Storage Without Polluting `main`

> Notice how snapshots live on a dedicated `arch/snapshots` history line linked by commit SHA metadata, keeping `main` diffs clean.

```mermaid
gitGraph
    commit id: "init-app"
    branch feat-free-launch
    checkout feat-free-launch
    commit id: "payments-policy-gate"
    commit id: "listing-limit-helper"
    checkout main
    merge feat-free-launch id: "73b2e52"
    branch arch-snapshots
    checkout arch-snapshots
    commit id: "snap-payments-gate"
    commit id: "snap-73b2e52"
```

---

## 8. AI Coding Agent Guardrail Flow (`specpulse-mcp`)

```mermaid
sequenceDiagram
    autonumber
    actor You as Engineer
    participant AI as Coding Agent (Antigravity / Claude Code)
    participant MCP as specpulse-mcp
    participant Repo as Target Codebase

    You->>AI: "Implement feature X matching my Excalidraw contract"
    AI->>MCP: read_contract() + get_module_graph()
    MCP-->>AI: Allowed module boundaries, required auth middleware, p95 target
    AI->>Repo: Edit routes, services, and schema
    AI->>MCP: verify_architecture_diff()
    alt Fails fitness rule (e.g. unbounded findMany or fail-open setting)
        MCP-->>AI: Reject with exact rule, file:line, and required invariant
        AI->>Repo: Refactor before reporting completion
    else Clean architecture diff
        MCP-->>AI: Pass + generate commit drill card for Engineer
    end
```

---

## 9. Scope Prioritization — What to Build First (Phase 1 to Phase 3)

```mermaid
quadrantChart
    title SpecPulse Feature Prioritization (Impact vs Build Effort)
    x-axis Low Build Effort --> High Build Effort
    y-axis Lower Impact --> Highest Engineering Impact
    quadrant-1 Strategic Power Features
    quadrant-2 Quick High-Impact Wins (Build MVP First)
    quadrant-3 Defer / Skip
    quadrant-4 Nice-to-Have Polish
    "AST + Prisma Deterministic Parser": [0.28, 0.90]
    "React Flow + SVG Logos HLD/LLD": [0.35, 0.88]
    "Git Commit Slider & Diff": [0.42, 0.85]
    "6 Architecture Fitness Rules": [0.40, 0.92]
    "On-Demand Mermaid Exporter": [0.20, 0.72]
    "Excalidraw 2-Way Board": [0.60, 0.80]
    "MCP Guardrail Server": [0.55, 0.88]
    "Commit Socratic Drill Coach": [0.48, 0.82]
    "34 Exotic Chart Auto-Generators": [0.85, 0.30]
```

---

## 10. Lens Trigger Matrix (When Each Diagram Type Appears)

- **Always Active (Core Cockpit):** `Architecture Icon Canvas (HLD)`, `Sequence Diagram`, `Entity Relationship Diagram (ERD)`, `State Diagram`, `Commit Diff Slider`
- **Triggered on Backend / Scale Changes:** `XY Latency Chart (p50/p95/p99)`, `Block / Packet Flow (CDN -> WAF -> API -> DB)`, `Fitness Heatmap`
- **Triggered on Bugs / Planning / Strategy:** `Ishikawa (Fishbone) Root-Cause`, `Wardley Map (Build vs Buy)`, `Quadrant Chart`, `Requirement Traceability`, `User Journey`
