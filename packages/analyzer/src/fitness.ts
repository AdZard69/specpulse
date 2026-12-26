import path from 'node:path';
import { Node, SyntaxKind, type SourceFile } from 'ts-morph';
import type {
  ArchEdge,
  ArchNode,
  ContractProposal,
  DataModelEntity,
  FitnessFinding
} from '@specpulse/schema';

const LOOP_KINDS = new Set([
  SyntaxKind.ForStatement,
  SyntaxKind.ForOfStatement,
  SyntaxKind.ForInStatement,
  SyntaxKind.WhileStatement,
  SyntaxKind.DoStatement
]);

const DB_QUERY_RE = /^(prisma|tx|db)\.\w+\.(findMany|findFirst|findUnique|create|update|delete|upsert|count|aggregate|\$queryRaw)/;
const MUTATING_HTTP_RE = /\.(post|put|patch|delete)\s*\(/i;

function isInsideLoop(node: Node): boolean {
  let curr = node.getParent();
  while (curr) {
    if (LOOP_KINDS.has(curr.getKind())) return true;
    if (Node.isCallExpression(curr)) {
      const expr = curr.getExpression().getText();
      if (/\.(map|forEach|reduce|filter)$/.test(expr)) return true;
    }
    curr = curr.getParent();
  }
  return false;
}

export function detectCyclesTarjan(edges: Array<{ fromId: string; toId: string }>): Set<string> {
  const adj = new Map<string, string[]>();
  for (const e of edges) {
    const list = adj.get(e.fromId) ?? [];
    list.push(e.toId);
    adj.set(e.fromId, list);
  }

  let index = 0;
  const indices = new Map<string, number>();
  const lowlink = new Map<string, number>();
  const onStack = new Set<string>();
  const stack: string[] = [];
  const cycleNodes = new Set<string>();

  const strongConnect = (v: string) => {
    indices.set(v, index);
    lowlink.set(v, index);
    index++;
    stack.push(v);
    onStack.add(v);

    for (const w of adj.get(v) ?? []) {
      if (!indices.has(w)) {
        strongConnect(w);
        lowlink.set(v, Math.min(lowlink.get(v)!, lowlink.get(w)!));
      } else if (onStack.has(w)) {
        lowlink.set(v, Math.min(lowlink.get(v)!, indices.get(w)!));
      }
    }

    if (lowlink.get(v) === indices.get(v)) {
      const scc: string[] = [];
      let w: string;
      do {
        w = stack.pop()!;
        onStack.delete(w);
        scc.push(w);
      } while (w !== v);

      if (scc.length > 1) {
        for (const n of scc) cycleNodes.add(n);
      }
    }
  };

  for (const node of adj.keys()) {
    if (!indices.has(node)) strongConnect(node);
  }

  return cycleNodes;
}

export interface FitnessInput {
  repoRoot: string;
  sourceFiles: SourceFile[];
  nodes: ArchNode[];
  edges: ArchEdge[];
  dataModels: DataModelEntity[];
  contract: ContractProposal | null;
}

export function evaluateFitnessRules(input: FitnessInput): FitnessFinding[] {
  const findings: FitnessFinding[] = [];
  const nodeByFile = new Map(input.nodes.filter((n) => n.filePath).map((n) => [n.filePath!, n]));
  let findingSeq = 1;

  const pushFinding = (f: Omit<FitnessFinding, 'id'>) => {
    findings.push({ id: `sp-${findingSeq++}`, ...f });
  };

  for (const sf of input.sourceFiles) {
    const relPath = path.relative(input.repoRoot, sf.getFilePath()).replace(/\\/g, '/');
    const node = nodeByFile.get(relPath);
    const totalLines = sf.getEndLineNumber();
    const text = sf.getText();

    // SP-05: Oversized files (>300 LOC) & oversized functions (>50 LOC)
    const maxFileLoc = input.contract?.maxFileLoc ?? 300;
    if (totalLines > maxFileLoc && !/seed|swagger|fixture|memory-db/i.test(relPath)) {
      pushFinding({
        ruleId: 'SP-05',
        severity: totalLines > 600 ? 'FAIL' : 'WARN',
        nodeId: node?.id,
        filePath: relPath,
        lineNumber: 1,
        message: `File has ${totalLines} LOC (limit ${maxFileLoc})`,
        fixHint: 'Split into focused domain services, validators, and repository helpers'
      });
    }

    for (const fn of [...sf.getFunctions(), ...sf.getClasses().flatMap((c) => c.getMethods())]) {
      const fnLines = fn.getEndLineNumber() - fn.getStartLineNumber() + 1;
      if (fnLines > 50) {
        const fnName = fn.getName() || 'anonymous';
        pushFinding({
          ruleId: 'SP-05',
          severity: 'WARN',
          nodeId: node?.id,
          filePath: relPath,
          lineNumber: fn.getStartLineNumber(),
          message: `Function '${fnName}' is ${fnLines} LOC (limit 50)`,
          fixHint: 'Extract cohesive helper methods or Strategy/State handlers'
        });
      }
    }

    // SP-01: N+1 DB queries in loops & unbounded findMany
    for (const call of sf.getDescendantsOfKind(SyntaxKind.CallExpression)) {
      const callee = call.getExpression().getText();
      if (DB_QUERY_RE.test(callee)) {
        if (isInsideLoop(call)) {
          pushFinding({
            ruleId: 'SP-01',
            severity: 'FAIL',
            nodeId: node?.id,
            filePath: relPath,
            lineNumber: call.getStartLineNumber(),
            message: `Potential N+1 DB query '${callee}' executed inside a loop`,
            fixHint: 'Batch IDs and fetch once with findMany({ where: { id: { in: ids } } })'
          });
        }
        if (/\.findMany$/.test(callee)) {
          const argText = call.getArguments()[0]?.getText() ?? '';
          if (!/\btake\s*:/.test(argText)) {
            pushFinding({
              ruleId: 'SP-01',
              severity: 'FAIL',
              nodeId: node?.id,
              filePath: relPath,
              lineNumber: call.getStartLineNumber(),
              message: `Unbounded '${callee}' query missing 'take' pagination limit`,
              fixHint: 'Add explicit take/cursor bounds to prevent full-table scans'
            });
          }
        }
      }

      // SP-03: Mutating routes lacking auth guard
      if (/route/i.test(relPath) && MUTATING_HTTP_RE.test(`.${call.getExpression().getText()}(`)) {
        const callText = call.getText();
        const isPublicRoute = /\/(login|register|signup|auth|webhook|health|public)/i.test(callText);
        const hasAuth = /(authenticate|requireAuth|authGuard|authorize|rbac|adminOnly|verifySignature)/i.test(callText);
        if (!isPublicRoute && !hasAuth && call.getArguments().length >= 2) {
          pushFinding({
            ruleId: 'SP-03',
            severity: 'FAIL',
            nodeId: node?.id,
            filePath: relPath,
            lineNumber: call.getStartLineNumber(),
            message: `Mutating route handler lacks explicit auth/RBAC middleware`,
            fixHint: 'Attach authenticate / authorize middleware or explicitly mark public webhook verification'
          });
        }
      }
    }

    // SP-02: Serial independent awaits (>= 3 awaits in one function without Promise.all)
    for (const block of sf.getDescendantsOfKind(SyntaxKind.Block)) {
      const stmts = block.getStatements();
      const topAwaits = stmts.filter((s) => /\bawait\b/.test(s.getText()) && !/Promise\.all/.test(s.getText()));
      if (topAwaits.length >= 3) {
        const assignedVars: string[] = [];
        let independentCount = 0;
        for (const st of topAwaits) {
          const stText = st.getText();
          const usesPrev = assignedVars.some((v) => new RegExp(`\\b${v}\\b`).test(stText.split('=').slice(1).join('=')));
          const declMatch = stText.match(/(?:const|let)\s+(\w+)\s*=/);
          if (!usesPrev) independentCount++;
          if (declMatch) assignedVars.push(declMatch[1]);
        }
        if (independentCount >= 3) {
          pushFinding({
            ruleId: 'SP-02',
            severity: 'WARN',
            nodeId: node?.id,
            filePath: relPath,
            lineNumber: topAwaits[0].getStartLineNumber(),
            message: `${independentCount} sequential awaits appear independent`,
            fixHint: 'Run independent I/O calls concurrently via Promise.all / Promise.allSettled'
          });
          break;
        }
      }
    }

    // SP-03: Fail-open catch blocks
    if (/catch\s*\([^)]*\)\s*\{[^}]*(allow\s*:\s*true|authorized\s*:\s*true|return\s+true)/s.test(text)) {
      pushFinding({
        ruleId: 'SP-03',
        severity: 'FAIL',
        nodeId: node?.id,
        filePath: relPath,
        lineNumber: 1,
        message: 'Fail-open fallback detected inside catch block',
        fixHint: 'Fail closed on auth/verification errors (throw or return deny)'
      });
    }

    // SP-04: Route/Controller directly calling prisma
    if (/(route|controller)/i.test(relPath) && /\bprisma\.\w+\./.test(text)) {
      pushFinding({
        ruleId: 'SP-04',
        severity: 'FAIL',
        nodeId: node?.id,
        filePath: relPath,
        lineNumber: 1,
        message: 'Route/Controller queries Prisma directly, skipping service/repository boundary',
        fixHint: 'Move DB persistence into a dedicated module Service or Repository'
      });
    }
  }

  // SP-04: Cycles
  const cycleIds = detectCyclesTarjan(input.edges);
  for (const edge of input.edges) {
    if (cycleIds.has(edge.fromId) && cycleIds.has(edge.toId)) {
      edge.isCycle = true;
    }
  }
  for (const nodeId of cycleIds) {
    const n = input.nodes.find((item) => item.id === nodeId);
    if (n) {
      pushFinding({
        ruleId: 'SP-04',
        severity: 'FAIL',
        nodeId: n.id,
        filePath: n.filePath ?? n.label,
        lineNumber: 1,
        message: `Module '${n.label}' participates in a circular dependency`,
        fixHint: 'Extract shared types/interfaces or invert dependency via Dependency Inversion'
      });
    }
  }

  // SP-06: Contract Drift vs .arch/contract.json
  if (input.contract && input.contract.plannedTables.length > 0) {
    const planned = new Set(input.contract.plannedTables.map((t) => t.toLowerCase()));
    for (const model of input.dataModels) {
      if (!planned.has(model.name.toLowerCase())) {
        pushFinding({
          ruleId: 'SP-06',
          severity: 'WARN',
          filePath: 'prisma/schema.prisma',
          lineNumber: 1,
          message: `Model '${model.name}' is not listed in .arch/contract.json`,
          fixHint: 'Update contract or verify schema scope before merging'
        });
      }
    }
  }

  return findings;
}
