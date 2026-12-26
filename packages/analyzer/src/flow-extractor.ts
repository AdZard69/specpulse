import path from 'node:path';
import { SyntaxKind, type SourceFile } from 'ts-morph';
import type { ArchEdge, ArchNode, SequenceFlow } from '@specpulse/schema';

export interface RouteFlowResult {
  routeNodes: ArchNode[];
  edges: ArchEdge[];
  sequences: SequenceFlow[];
}

const HTTP_METHODS = new Set(['get', 'post', 'put', 'patch', 'delete']);

function inferGuardName(argText: string): string | undefined {
  if (/(authenticate|requireAuth|authGuard|verifyJwt|protect)/i.test(argText)) return 'AuthGuard';
  if (/(rbac|requireRole|authorize|adminOnly)/i.test(argText)) return 'RBAC';
  if (/(validate|zod|schema)/i.test(argText)) return 'Validation';
  return undefined;
}

export function extractExpressAndSocketFlows(
  repoRoot: string,
  sourceFiles: SourceFile[],
  moduleNodes: ArchNode[]
): RouteFlowResult {
  const routeNodes: ArchNode[] = [];
  const edges: ArchEdge[] = [];
  const sequences: SequenceFlow[] = [];
  const nodeByPath = new Map(moduleNodes.filter((n) => n.filePath).map((n) => [n.filePath!, n]));

  let stepCounter = 1;

  for (const sf of sourceFiles) {
    const relPath = path.relative(repoRoot, sf.getFilePath()).replace(/\\/g, '/');
    const sourceNode = nodeByPath.get(relPath);
    const isRouteFile = /route/i.test(relPath) || relPath.endsWith('routes.js') || relPath.endsWith('routes.ts');
    const isSocketFile = /socket/i.test(relPath);

    if (!isRouteFile && !isSocketFile) continue;

    for (const call of sf.getDescendantsOfKind(SyntaxKind.CallExpression)) {
      const exprText = call.getExpression().getText();
      const parts = exprText.split('.');
      const method = parts[parts.length - 1]?.toLowerCase();
      const args = call.getArguments();

      if (isRouteFile && HTTP_METHODS.has(method) && args.length >= 2) {
        const routePath = args[0].getText().replace(/['"`]/g, '');
        if (!routePath.startsWith('/')) continue;

        const middlewares = args
          .slice(1, -1)
          .map((a) => a.getText().trim())
          .filter(Boolean);
        const handlerText = args[args.length - 1].getText();
        const guard = middlewares.map(inferGuardName).find(Boolean);
        const routeLabel = `${method.toUpperCase()} ${routePath}`;

        if (sequences.length < 10) {
          const participants: SequenceFlow['participants'] = [
            { id: 'client', label: 'Client', kind: 'client', iconSlug: 'react' },
            { id: 'route', label: routeLabel, kind: 'route', iconSlug: 'express' }
          ];
          const hops: SequenceFlow['hops'] = [
            {
              step: 1,
              fromId: 'client',
              toId: 'route',
              label: routeLabel,
              isAsync: false,
              filePath: relPath,
              line: call.getStartLineNumber()
            }
          ];

          let prevId = 'route';
          let seqStep = 2;

          if (guard) {
            participants.push({ id: 'mw', label: guard, kind: 'middleware' });
            hops.push({
              step: seqStep++,
              fromId: prevId,
              toId: 'mw',
              label: middlewares.join(', '),
              isAsync: false,
              guard,
              filePath: relPath,
              line: call.getStartLineNumber()
            });
            prevId = 'mw';
          }

          const targetController = handlerText.split('.')[0].replace(/[^a-zA-Z0-9_]/g, '') || 'Handler';
          participants.push({ id: 'ctrl', label: targetController, kind: 'controller', iconSlug: 'nodedotjs' });
          hops.push({
            step: seqStep++,
            fromId: prevId,
            toId: 'ctrl',
            label: handlerText.slice(0, 48),
            isAsync: true,
            filePath: relPath,
            line: call.getStartLineNumber()
          });

          if (/prisma|Service|Repository/i.test(sf.getText())) {
            participants.push({ id: 'db', label: 'Prisma / PostgreSQL', kind: 'db', iconSlug: 'postgresql' });
            hops.push({
              step: seqStep++,
              fromId: 'ctrl',
              toId: 'db',
              label: 'Query / Mutation',
              isAsync: true,
              filePath: relPath,
              line: call.getStartLineNumber()
            });
          }

          sequences.push({
            id: `seq:${relPath}:${call.getStartLineNumber()}`,
            entrypoint: routeLabel,
            participants,
            hops
          });
        }

        if (sourceNode && guard) {
          edges.push({
            id: `edge:auth:${sourceNode.id}:${call.getStartLineNumber()}`,
            fromId: sourceNode.id,
            toId: sourceNode.id,
            protocol: `${routeLabel} (${guard})`,
            authGuard: guard,
            stepNumber: stepCounter++,
            isAsync: false,
            isCriticalPath: method !== 'get',
            isCycle: false,
            isLayerViolation: false
          });
        }
      }

      if (isSocketFile && method === 'on' && args.length >= 2) {
        const eventName = args[0].getText().replace(/['"`]/g, '');
        if (sourceNode && sequences.length < 10) {
          sequences.push({
            id: `seq:ws:${relPath}:${call.getStartLineNumber()}`,
            entrypoint: `WS ${eventName}`,
            participants: [
              { id: 'client', label: 'WS Client', kind: 'client', iconSlug: 'socketdotio' },
              { id: 'socket', label: sourceNode.label, kind: 'controller', iconSlug: 'socketdotio' }
            ],
            hops: [
              {
                step: 1,
                fromId: 'client',
                toId: 'socket',
                label: `emit('${eventName}')`,
                isAsync: true,
                filePath: relPath,
                line: call.getStartLineNumber()
              }
            ]
          });
        }
      }
    }
  }

  return { routeNodes, edges, sequences };
}
