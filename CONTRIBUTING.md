# Contributing to SpecPulse

Thanks for wanting to improve SpecPulse! SpecPulse is built as a modular TypeScript monorepo designed to stay lightweight, deterministic, and easy to inspect.

## Local Setup

Requires **Node.js >= 20** (tested on Node 22 with built-in `node:sqlite`).

```bash
git clone https://github.com/AdZard69/specpulse.git
cd specpulse
npm install
npm test
```

Running `npm test` builds all six workspaces in dependency order (`schema` -> `store` -> `analyzer` -> `cli` -> `mcp` -> `studio`) and executes unit tests across every package, including WCAG AA contrast validation for all Studio themes.

## Repository Layout

| Package | Purpose |
| :--- | :--- |
| `packages/schema` | Canonical `CommitSnapshot` & `ContractProposal` Zod schemas and commit diff helpers |
| `packages/store` | Orphan Git ref persistence (`refs/arch/snapshots`) and local SQLite read index |
| `packages/analyzer` | Zero-token AST (`ts-morph`), Prisma schema, sequence, OOP/LLD, and rule evaluator |
| `packages/cli` | `specpulse` CLI (`init`, `analyze`, `plan`, `check`, `watch`, `ui`, `sync`) |
| `packages/mcp` | `specpulse-mcp` stdio MCP server (`read_architecture_context`, `propose_contract`, `verify_architecture_diff`, `plan_refactor_slice`) |
| `packages/studio` | Local React + React Flow + ELK + Mermaid interactive control plane |

## Engineering Conventions

1. **Keep files small (<= 300 LOC):** Source files in `packages/*/src/` should stay focused and at most 300 lines. If a view or analyzer pass grows larger, extract a cohesive helper module.
2. **Deterministic first (0 LLM tokens):** All graph extraction, sequence tracing, OOP detection, and `SP-01`..`SP-06` rules must work offline without requiring an API key or model call.
3. **Commit in focused slices:** Keep PRs and commits scoped cleanly by workspace/feature so diffs remain quick to review.
4. **Verify contrast when editing Studio themes:** `npm run test -w @specpulse/studio` checks text, muted, and semantic token contrast ratios across every preset.

## Opening a Pull Request

1. Create a focused branch from `main`.
2. Add or update tests in the affected workspace(s).
3. Verify `npm test` passes with zero warnings or skipped checks, and check file lengths (`wc -l packages/*/src/*.ts packages/*/src/**/*.ts packages/*/src/**/*.tsx`).
4. Submit a PR with a concise summary of what changed and how it was tested.
