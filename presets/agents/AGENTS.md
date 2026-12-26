# Engineering & Anti-Bloat Rules (SpecPulse Discipline)

Applies to Node.js / Express / Prisma / PostgreSQL backends (both JavaScript ESM and TypeScript).

## 1. Design-First Gate (Before Writing Implementation Code)
1. Call `read_architecture_context` (or inspect `.arch/contract.json` / `specpulse plan`) first.
2. Propose **Option A (Simplest modular design)** vs. **Option B (Decoupled/scalable)** with explicit tradeoffs, affected Prisma models/indexes, and OOP classes/patterns (`Strategy`, `State`, `Observer`, `Repository`, `Factory`, `Adapter`).
3. Enforce a **Bloat Budget**:
   - Keep files `<= 300` LOC and functions/methods `<= 50` LOC.
   - Zero speculative pass-through wrapper files.
   - Never inject Prisma queries directly inside route handlers when a service/repository layer exists.
4. Register the approved plan via `propose_contract` before modifying files.

## 2. Mandatory Architecture & Anti-Bloat Checks (`SP-01`..`SP-06`)
- `SP-01`: No `findMany`/`SELECT` without `take`/`LIMIT`, and no DB queries inside `for`/`.map` loops.
- `SP-02`: No serial independent `await` chains when `Promise.all` applies.
- `SP-03`: Every mutating/private route and socket listener enforces auth/RBAC middleware; no fail-open catch logic.
- `SP-04`: Zero circular module imports and zero controller/route direct DB bypasses.
- `SP-05`: Flag any file/class `> 300` LOC or method `> 50` LOC and split one clean slice at a time.
- `SP-06`: No undocumented tables, queues, or external services outside the agreed contract.

## 3. Post-Task Verification & Review
Before reporting completion:
1. Run `verify_architecture_diff` (or `npx specpulse check`) and fix any red `SP-01..SP-06` findings.
2. Summarize the architecture & OOP delta, 2 concrete failure modes under concurrency/timeouts/10x load, and exact `file:line` entrypoints.
