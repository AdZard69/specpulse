# Contributing to SpecPulse

Thanks for wanting to improve SpecPulse! SpecPulse is built as a modular TypeScript monorepo designed to stay lightweight, deterministic, and easy to extend.

## Open Calls for Stack & Language Contributors

SpecPulse's Studio, Git/SQLite Snapshot Store, Commit Diff Engine, and MCP Server are **100% language-agnostic**—they consume a single canonical [`CommitSnapshot`](./packages/schema/src/snapshot.ts) JSON schema. Today `@specpulse/analyzer` ships deep support for **JavaScript, TypeScript, Express, NestJS, Socket.IO, and Prisma**, and we actively welcome extractors for everyday stacks including:

- **Systems & Backend:** Rust (`Cargo.toml`, `syn`/tree-sitter crates, Actix/Axum routes), C / C++ (`CMakeLists.txt`, headers/classes, `#include` coupling), C# / .NET (`.csproj`, controllers, DI services, EF Core entities), Go (`go.mod`, handlers/interfaces), Java / Spring Boot, Python (FastAPI / Django / SQLAlchemy).
- **Mobile & Cross-Platform:** Flutter / Dart (widgets, BLoC/Provider state, pub packages), Kotlin / Jetpack (Android ViewModels/Repositories), Swift / SwiftUI (iOS modules/protocols), React Native / Expo.
- **ORMs & Infra:** Drizzle, TypeORM, Sequelize, SQL migrations, Kafka, NATS, RabbitMQ, Temporal.

### How to Add a New Stack Extractor
1. Inspect [`packages/schema/src/snapshot.ts`](./packages/schema/src/snapshot.ts) (`ArchNode`, `ArchEdge`, `ClassEntity`, `ClassRelation`, `SequenceFlow`, `DataModelEntity`, `FitnessFinding`).
2. Add a deterministic extractor module inside `packages/analyzer/src/` that emits standard `CommitSnapshot` fields without requiring external LLM calls or API keys.
3. Add a stack fixture & test in `packages/analyzer/src/tests/` proving offline extraction and rule evaluation.
4. Everything in `@specpulse/studio` (HLD, Coupling, UML, Sequences, ERDs, Fishbone, Mermaid Lenses, 19 Themes) and `@specpulse/mcp` renders your stack automatically.

## Local Development Setup

Requires **Node.js >= 20** (tested on Node 22 with built-in `node:sqlite`).

```bash
git clone https://github.com/AdZard69/specpulse.git
cd specpulse
npm install
npm test
```

Running `npm test` builds all six workspaces in dependency order (`schema` -> `store` -> `analyzer` -> `cli` -> `mcp` -> `studio`) and executes unit tests across every package, including WCAG AA contrast validation for all 19 Studio themes.

## Repository Layout

| Package | Purpose |
| :--- | :--- |
| `packages/schema` | Canonical `CommitSnapshot` & `ContractProposal` Zod schemas and commit diff engine |
| `packages/store` | Orphan Git ref persistence (`refs/arch/snapshots`) and local SQLite read index |
| `packages/analyzer` | Zero-token static extractors (AST, OOP/DI, Prisma, sequences) and `SP-01`..`SP-06` rules |
| `packages/cli` | `specpulse` CLI (`init`, `analyze`, `plan`, `check`, `watch`, `ui`, `sync`) |
| `packages/mcp` | `specpulse-mcp` stdio MCP server (`read_architecture_context`, `propose_contract`, `verify_architecture_diff`, `plan_refactor_slice`) |
| `packages/studio` | Local React + React Flow + ELK + Mermaid interactive control plane |

## Engineering Conventions

1. **Keep files small (<= 300 LOC):** Source files in `packages/*/src/` should stay focused and at most 300 lines. If a view or analyzer pass grows larger, extract a cohesive helper module.
2. **Deterministic first (0 LLM tokens):** All graph extraction, sequence tracing, OOP detection, and fitness rules must work offline with zero API keys or model calls.
3. **Commit in focused slices:** Keep PRs and commits scoped cleanly by workspace/feature so diffs remain quick to inspect.
4. **Verify contrast when editing Studio themes:** `npm run test -w @specpulse/studio` validates text, muted, and semantic token contrast ratios across every preset.

## Opening a Pull Request

1. Create a focused branch from `main`.
2. Add or update unit tests in the affected workspace(s).
3. Verify `npm test` passes with zero errors or skipped assertions, and verify source file lengths stay `<= 300` LOC.
4. Open a PR describing what changed, sample output/screenshots, and how it was tested.
