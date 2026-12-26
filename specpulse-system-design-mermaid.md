# SpecPulse — Complete System Design Diagrams (HLD & LLD)

> **Blueprint Companion:** Visual HLD & LLD diagrams for **SpecPulse**—a unified, anti-bloat, local-first & GitHub-synced System Design Control Plane. See [README.md](file:///home/adzard/system-design-approach-for-vibing/README.md) for full specifications, the `CommitSnapshot` schema, the 6 concrete fitness rules (`SP-01..SP-06`), and the 34-diagram coverage matrix.

---

## 1. HLD — Unified System Topology & Pipelines

```mermaid
flowchart TB
    subgraph Repo["Repository Truth Sources"]
        AST["AST & Imports (ts-morph / tree-sitter)"]
        Schema["DB Schemas & Migrations (Prisma / SQL)"]
        Config["Infra & Config (.env.example, Docker, CI)"]
        Git["Git & GitHub History (commits, diffs, PRs)"]
        Metrics["Benchmarks & Scans (p50/p95/p99, LOC, CI)"]
    end

    subgraph Engine["SpecPulse Local Engine (CLI + Watcher + Hook + MCP)"]
        Gate["Pre-Code 60s Contract & Bloat Budget"]
        Stage1["Stage 1: Deterministic Extractor (100% code-grounded)"]
        Stage2["Stage 2: Diff-Scoped AI Enricher (tradeoffs & drills)"]
        IR["Canonical CommitSnapshot IR"]
        Fitness["6 Fitness & Anti-Bloat Rules (SP-01..SP-06)"]
        Store["Snapshot Store (Orphan Git Ref + SQLite + GitHub Sync)"]
    end

    subgraph Studio["ONE Unified Web Studio (Single Cockpit)"]
        Canvas["Tier 1: ByteByteGo HLD + UML Class/Pattern Canvas (React Flow + ELK)"]
        Mmd["Tier 2: Embedded Themed Mermaid + SVG Icon Post-Processor"]
        Tpl["Tier 3: Lightweight React/SVG Templates (Swimlanes, Wardley, Fishbone)"]
        Skins["Unified Skins: ByteByteGo Dark / Clean Light / Sketch Mode"]
    end

    subgraph Engineer["Engineer Mastery Loop"]
        Slider["Git & GitHub Commit Time-Slider (Added / Modified / Removed)"]
        Cards["Problem -> Solution & Tradeoff Cards"]
        Coach["Commit-Scoped HLD/LLD Socratic Drills"]
    end

    AST --> Stage1
    Schema --> Stage1
    Config --> Stage1
    Git --> Stage1
    Metrics --> Stage1

    Gate -. "MCP boundary & bloat check" .-> AST
    Stage1 --> Stage2
    Stage2 --> IR
    IR --> Fitness
    IR --> Store
    Fitness --> Store

    Store --> Canvas
    Store --> Mmd
    Store --> Tpl
    Skins --> Studio

    Store --> Slider
    Stage2 --> Cards
    Fitness --> Coach
```

---

## 2. LLD — Design-First, Live Preview & Commit Time-Travel

```mermaid
sequenceDiagram
    autonumber
    actor Dev as Engineer
    participant AI as AI Coding Agent
    participant Watch as Live Watcher (Debounced)
    participant Hook as post-commit Hook
    participant Parse as Stage 1 AST & Schema
    participant DiffAI as Stage 2 Diff Enricher
    participant Lint as 6 Fitness Rules
    participant Store as refs/arch/snapshots + SQLite
    participant GH as GitHub Remote Ref
    participant Studio as Unified Web Studio

    Dev->>AI: Request feature X
    AI-->>Dev: 60s Contract (HLD impact, LLD patterns, bloat budget)
    Dev->>AI: Approve contract
    AI->>Watch: Edit routes, services, and schema
    Watch->>Parse: Debounced parse (fallback to last valid AST on syntax error)
    Parse-->>Studio: Update live working-tree preview
    Dev->>Hook: git commit -m "feat(cache): add cache-aside for feed"
    Hook->>Parse: Inspect changed files, schema, imports, LOC delta
    Parse-->>Hook: Grounded nodes, edges, UML classes
    Hook->>DiffAI: Send git diff + changed subgraph only
    DiffAI-->>Hook: Problem->Solution card, pattern tags, 2-3 drill questions
    Hook->>Lint: Evaluate SP-01..SP-06 (N+1, serial await, auth, cycles, bloat, drift)
    Lint-->>Hook: FitnessFinding[] (PASS / WARN / FAIL)
    Hook->>Store: Persist CommitSnapshot indexed by Commit SHA
    Store-->>GH: Sync refs/arch/snapshots (push refspec / Action)
    Dev->>Studio: Slide Commit A -> Commit B (local or GitHub commit)
    Studio->>Store: Load Snapshot(A) and Snapshot(B)
    Studio-->>Dev: Show Green added, Amber modified, Red removed + complexity delta
```

---

## 3. LLD — Unified Hybrid Renderer & Multi-Zoom Router

```mermaid
flowchart LR
    IR["Canonical CommitSnapshot JSON"] --> Router["Zoom & Diagram Lens Router"]

    Router --> Z0["Zoom 0: System HLD (ByteByteGo Style)"]
    Router --> Z1["Zoom 1: Domain & Module Map"]
    Router --> Z2["Zoom 2: UML Class/Pattern, Sequence & ERD"]

    subgraph Tier1["Tier 1: Custom React Flow + ELK + SVG Icon Registry"]
        Z0 --> Icons["Bundled SVG Logos (simple-icons / devicon / cloud)"]
        Z1 --> Coupling["Dashed Group Containers + Bloat/Cycle Badges"]
        Z2 --> UML["UML Cards (I/C/E, Strategy/State/Observer) + File:Line Jumps"]
    end

    subgraph Tier2["Tier 2: Embedded Themed Mermaid + SVG Post-Processor"]
        MmdCore["Flowchart, State, Packet, Requirement, ZenUML"]
        MmdPM["GitGraph, Gantt, Kanban, Timeline"]
        MmdData["XY Chart, Quadrant, Pie, Radar, Sankey, Treemap"]
        MmdAnal["Mindmap, User Journey"]
    end

    subgraph Tier3["Tier 3: Lightweight React/SVG Templates"]
        TplDiag["Event Modeling, Swimlanes, TreeView, JSON/YAML, Fishbone, Wardley, Cynefin, Railroad, Use Case, Venn"]
    end

    Router --> Tier2
    Router --> Tier3
    Tier1 --> Skin["Unified Skin Engine (ByteByteGo Dark / Light / Sketch Mode)"]
    Tier2 --> Skin
    Tier3 --> Skin
```

---

## 4. LLD — Core Domain Model & Lean Interfaces

```mermaid
classDiagram
    class CommitSnapshot {
        +string commitSha
        +string parentSha
        +string branch
        +string githubUrl
        +string timestamp
        +number complexityDelta
        +List~ArchNode~ nodes
        +List~ArchEdge~ edges
        +List~ClassEntity~ classes
        +List~DesignDecision~ decisions
        +List~FitnessFinding~ findings
        +List~DrillQuestion~ drills
        +List~MermaidLens~ lenses
    }

    class ArchNode {
        +string id
        +string kind
        +string iconSlug
        +string label
        +string groupBox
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
        +number stepNumber
        +boolean isAsync
        +boolean isCriticalPath
    }

    class ClassEntity {
        +string id
        +string stereotype
        +string name
        +string patternTag
        +List~string~ fields
        +List~string~ methods
        +string filePath
    }

    class DesignDecision {
        +string id
        +string problem
        +string solution
        +string patternName
        +string tradeoff
        +string failureAt10x
    }

    class FitnessFinding {
        +string ruleId
        +string severity
        +string nodeId
        +string filePath
        +number lineNumber
        +string message
        +string fixHint
    }

    class ExtractorPlugin {
        <<interface>>
        +string name
        +detect(repoRoot) boolean
        +extract(repoRoot, changedFiles) PartialSnapshot
    }

    class WebStudioRenderer {
        +renderTier1Canvas(snapshot, diffTarget)
        +renderTier2Mermaid(lens, skinTheme)
        +renderTier3Template(lens, skinTheme)
    }

    CommitSnapshot "1" *-- "many" ArchNode
    CommitSnapshot "1" *-- "many" ArchEdge
    CommitSnapshot "1" *-- "many" ClassEntity
    CommitSnapshot "1" *-- "many" DesignDecision
    CommitSnapshot "1" *-- "many" FitnessFinding
    ExtractorPlugin ..> CommitSnapshot : produces
    WebStudioRenderer ..> CommitSnapshot : renders
```

---

## 5. LLD — Local Persistence & GitHub Metadata ERD

```mermaid
erDiagram
    REPOSITORY ||--o{ COMMIT_SNAPSHOT : tracks
    COMMIT_SNAPSHOT ||--o{ ARCH_NODE : contains
    COMMIT_SNAPSHOT ||--o{ ARCH_EDGE : links
    COMMIT_SNAPSHOT ||--o{ CLASS_ENTITY : models
    COMMIT_SNAPSHOT ||--o{ DESIGN_DECISION : explains
    COMMIT_SNAPSHOT ||--o{ FITNESS_FINDING : flags
    COMMIT_SNAPSHOT ||--o{ DRILL_CHALLENGE : generates
    ARCH_NODE ||--o{ ARCH_EDGE : source_or_target
    ARCH_NODE ||--o{ FITNESS_FINDING : violated_at

    REPOSITORY {
        string id PK
        string name
        string rootPath
        string githubRepo
        string defaultBranch
    }

    COMMIT_SNAPSHOT {
        string sha PK
        string repoId FK
        string parentSha
        string githubUrl
        datetime committedAt
        int complexityDelta
        int errorCount
    }

    CLASS_ENTITY {
        string id PK
        string commitSha FK
        string stereotype
        string patternTag
        string filePath
    }

    DESIGN_DECISION {
        string id PK
        string commitSha FK
        string problem
        string solution
        string patternName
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

## 6. LLD — Anti-Bloat Design-First & Learning Lifecycle

```mermaid
stateDiagram-v2
    [*] --> ContractProposed: AI proposes 60s HLD/LLD + bloat budget
    ContractProposed --> CodingWithLivePreview: Engineer approves boundaries & patterns
    CodingWithLivePreview --> CommitExtracted: git commit runs Stage 1 AST + Schema parse

    CommitExtracted --> FitnessCheck: Evaluate SP-01..SP-06 & contract diff
    FitnessCheck --> BlockedRed: Violation (N+1, fail-open, cycle, bloat, drift)
    BlockedRed --> CodingWithLivePreview: AI refactors flagged node or file

    FitnessCheck --> VerifiedGreen: All invariants & bloat budget clean
    VerifiedGreen --> StoryAndDrills: Render Problem->Solution card + 2-3 drills
    StoryAndDrills --> [*]: Synced to refs/arch/snapshots & GitHub
```

---

## 7. Git & GitHub Commit Tracking Without Polluting `main`

> Physically, snapshots are stored in a **true orphan Git ref** (`refs/arch/snapshots`) outside `main` and synced explicitly with `git push origin refs/arch/snapshots:refs/arch/snapshots` (or GitHub Actions). Logically, each snapshot links 1:1 to its code commit SHA and GitHub URL:

```mermaid
gitGraph
    commit id: "init-app"
    branch feat-cache-aside
    checkout feat-cache-aside
    commit id: "contract-approved"
    commit id: "redis-cache-impl"
    checkout main
    merge feat-cache-aside id: "73b2e52"
    branch arch-snapshots
    checkout arch-snapshots
    commit id: "snap-init"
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

    You->>AI: "Implement feature X cleanly without bloat"
    AI->>MCP: read_architecture_context()
    MCP-->>AI: Current HLD/LLD graph, active patterns, bloat limits
    AI->>MCP: propose_contract(hldDelta, lldClasses, bloatBudget)
    MCP-->>AI: Contract validated & surfaced for Engineer approval
    AI->>Repo: Edit minimal routes, services, classes, and schema
    AI->>MCP: verify_architecture_diff()
    alt Fails SP-01..SP-06 (N+1, serial await, auth gap, cycle, bloat, drift)
        MCP-->>AI: Reject with ruleId, file:line, and required invariant
        AI->>Repo: Refactor before reporting completion
    else Clean diff within bloat budget
        MCP-->>AI: Pass + generate commit Problem->Solution card & drills
    end
```

---

## 9. Scope Prioritization — Lean Phased Build Plan

```mermaid
quadrantChart
    title SpecPulse Feature Prioritization (Impact vs Build Effort)
    x-axis Low Build Effort --> High Build Effort
    y-axis Lower Impact --> Highest Engineering Impact
    quadrant-1 Phase 2 & 3 Power Features
    quadrant-2 Phase 1 Lean MVP (Build First)
    quadrant-3 Defer / Skip
    quadrant-4 Nice-to-Have Polish
    "Canonical JSON Schema + Agent Rules": [0.18, 0.94]
    "Unified ByteByteGo HLD + UML Canvas": [0.38, 0.92]
    "Embedded Themed Mermaid Lenses": [0.24, 0.80]
    "Commit Time-Slider + Problem Cards": [0.40, 0.88]
    "Stage 1 AST Parser + 6 Fitness Rules": [0.54, 0.93]
    "specpulse-mcp Guardrail Server": [0.58, 0.87]
    "GitHub Ref Sync + Live Watcher": [0.62, 0.82]
    "Sketch Skin (rough.js toggle)": [0.32, 0.60]
    "34 Custom Bespoke Layout Engines": [0.92, 0.25]
```

---

## 10. Lens Routing Matrix (All 34 Diagrams in One Studio)

- **Always Active Core Cockpit (Tier 1 Custom Canvas):** `Architecture Diagram (ByteByteGo HLD)`, `Class Diagram (UML + Patterns)`, `Entity Relationship Diagram (ERD)`, `Sequence Diagram`, `Commit Diff Time-Slider`, `Problem -> Solution Tradeoff Cards`
- **Architecture & Runtime Lenses (Tier 1 + Tier 2/3):** `Block Diagram`, `C4 Diagram (Zoom 0/1/2)`, `Agentflow`, `Event Modeling`, `Swimlanes Diagram`, `Packet Diagram`, `State Diagram`, `Flowchart`, `Requirement Diagram`, `Use Case Diagram`, `ZenUML`
- **Code, Git & Data Lenses (Tier 2/3):** `TreeView (Repo/AST)`, `JSON & YAML Diagram`, `GitGraph`, `XY Chart (p50/p95/p99)`, `Quadrant Chart`, `Timeline`, `Gantt Chart`, `Kanban Diagram`, `Pie Chart`, `Radar Chart`, `Sankey Diagram`, `Treemap`, `Venn Diagram`
- **Analysis & Root-Cause Lenses (Tier 2/3):** `Ishikawa (Fishbone) Diagram`, `Wardley Map`, `Mindmap`, `User Journey`, `Cynefin Framework`, `Railroad Diagram`
