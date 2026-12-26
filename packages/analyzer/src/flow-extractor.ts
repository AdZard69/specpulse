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

function buildRouteSequence(
  relPath: string,
  line: number,
  routeLabel: string,
  middlewares: string[],
  handlerText: string,
  guard: string | undefined,
  touchesData: boolean,
  controllerLabel?: string
): SequenceFlow {
  const participants: SequenceFlow['participants'] = [
    { id: 'client', label: 'Client', kind: 'client', iconSlug: 'react' },
    { id: 'route', label: routeLabel, kind: 'route', iconSlug: controllerLabel ? 'nestjs' : 'express' }
  ];
  const hops: SequenceFlow['hops'] = [
    { step: 1, fromId: 'client', toId: 'route', label: routeLabel, isAsync: false, filePath: relPath, line }
  ];

  let prevId = 'route';
  let seqStep = 2;

  if (guard) {
    participants.push({ id: 'mw', label: guard, kind: 'middleware' });
    hops.push({
      step: seqStep++,
      fromId: prevId,
      toId: 'mw',
      label: middlewares.join(', ') || guard,
      isAsync: false,
      guard,
      filePath: relPath,
      line
    });
    prevId = 'mw';
  }

  const targetController = controllerLabel ?? (handlerText.split('.')[0].replace(/[^a-zA-Z0-9_]/g, '') || 'Handler');
  participants.push({ id: 'ctrl', label: targetController, kind: 'controller', iconSlug: 'nodedotjs' });
  hops.push({
    step: seqStep++,
    fromId: prevId,
    toId: 'ctrl',
    label: handlerText.slice(0, 64),
    isAsync: true,
    filePath: relPath,
    line
  });

  if (touchesData) {
    participants.push({ id: 'db', label: 'Prisma / PostgreSQL', kind: 'db', iconSlug: 'postgresql' });
    hops.push({
      step: seqStep++,
      fromId: 'ctrl',
      toId: 'db',
      label: 'Query / Mutation',
      isAsync: true,
      filePath: relPath,
      line
    });
  }

  return { id: `seq:${relPath}:${line}`, entrypoint: routeLabel, participants, hops };
}

function extractNestControllerPath(clsText: string): string {
  const pathProp = clsText.match(/path\s*:\s*['"`]([^'"`]+)['"`]/);
  if (pathProp) return pathProp[1];
  const direct = clsText.match(/@Controller\(\s*['"`]([^'"`]+)['"`]/);
  return direct ? direct[1] : '';
}

function extractNestDecoratorRoutes(
  sf: SourceFile,
  relPath: string,
  touchesData: boolean,
  sequences: SequenceFlow[]
): void {
  if (!/\.controller\./i.test(relPath) && !/@Controller\b/.test(sf.getText())) return;
  let perFileSeq = 0;

  for (const cls of sf.getClasses()) {
    const ctrlDec = cls.getDecorators().find((d) => d.getName() === 'Controller');
    if (!ctrlDec) continue;
    const basePath = extractNestControllerPath(ctrlDec.getText()).replace(/\/$/, '');
    const clsGuards = cls.getDecorators().filter((d) => d.getName() === 'UseGuards').map((d) => d.getText());
    const clsName = cls.getName() ?? 'Controller';

    for (const method of cls.getMethods()) {
      if (sequences.length >= 24 || perFileSeq >= 2) break;
      const httpDec = method.getDecorators().find((d) => HTTP_METHODS.has(d.getName().toLowerCase()));
      if (!httpDec) continue;
      const verb = httpDec.getName().toUpperCase();
      const rawArg = httpDec.getArguments()[0]?.getText().replace(/['"`]/g, '') ?? '';
      const subPath = rawArg && !rawArg.startsWith('/') ? `/${rawArg}` : rawArg;
      const rawPath = `/${`${basePath}${subPath}`.replace(/^\/+/, '')}`.replace(/\/+/g, '/');
      const fullPath = rawPath.length > 1 ? rawPath.replace(/\/+$/, '') : rawPath;
      const mGuards = method.getDecorators().filter((d) => d.getName() === 'UseGuards').map((d) => d.getText());
      const allGuards = [...clsGuards, ...mGuards];
      const guard = allGuards.length > 0 ? inferGuardName(allGuards.join(' ')) ?? 'AuthGuard' : undefined;
      const serviceCall = method.getText().match(/this\.(\w+Service|\w+Repository)\.(\w+)/);
      const handlerLabel = serviceCall ? `${serviceCall[1]}.${serviceCall[2]}` : `${clsName}.${method.getName()}`;

      sequences.push(
        buildRouteSequence(relPath, method.getStartLineNumber(), `${verb} ${fullPath}`, allGuards, handlerLabel, guard, touchesData, clsName)
      );
      perFileSeq++;
    }
  }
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

  // Prioritize module routes and socket files before root aggregator routes
  const orderedFiles = [...sourceFiles].sort((a, b) => {
    const aMod = /modules\//.test(a.getFilePath()) ? 0 : 1;
    const bMod = /modules\//.test(b.getFilePath()) ? 0 : 1;
    return aMod - bMod;
  });

  let stepCounter = 1;

  for (const sf of orderedFiles) {
    const relPath = path.relative(repoRoot, sf.getFilePath()).replace(/\\/g, '/');
    const sourceNode = nodeByPath.get(relPath);
    const isRouteFile = /route|controller/i.test(relPath) || relPath.endsWith('routes.js') || relPath.endsWith('routes.ts');
    const isSocketFile = /socket/i.test(relPath);

    if (!isRouteFile && !isSocketFile) continue;

    let perFileSeq = 0;
    const sfText = sf.getText();
    const touchesData = /prisma|Service|Repository|Store/i.test(sfText);
    if (/controller/i.test(relPath)) extractNestDecoratorRoutes(sf, relPath, touchesData, sequences);

    for (const call of sf.getDescendantsOfKind(SyntaxKind.CallExpression)) {
      const exprText = call.getExpression().getText();
      const parts = exprText.split('.');
      const method = parts[parts.length - 1]?.toLowerCase();
      const args = call.getArguments();

      if (isRouteFile && HTTP_METHODS.has(method) && args.length >= 2) {
        const routePath = args[0].getText().replace(/['"`]/g, '');
        if (!routePath.startsWith('/')) continue;

        const middlewares = args.slice(1, -1).map((a) => a.getText().trim()).filter(Boolean);
        const handlerText = args[args.length - 1].getText();
        const guard = middlewares.map(inferGuardName).find(Boolean);
        const modPrefix = relPath.match(/modules\/([^/]+)/)?.[1];
        const routeLabel = modPrefix
          ? `${method.toUpperCase()} /${modPrefix}${routePath === '/' ? '' : routePath}`
          : `${method.toUpperCase()} ${routePath}`;

        if (sequences.length < 24 && perFileSeq < 2) {
          sequences.push(
            buildRouteSequence(
              relPath,
              call.getStartLineNumber(),
              routeLabel,
              middlewares,
              handlerText,
              guard,
              touchesData
            )
          );
          perFileSeq++;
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
        if (sourceNode && sequences.length < 24 && perFileSeq < 2 && !/^(connection|disconnect|error)$/.test(eventName)) {
          sequences.push({
            id: `seq:ws:${relPath}:${call.getStartLineNumber()}`,
            entrypoint: `WS ${eventName}`,
            participants: [
              { id: 'client', label: 'WS Client', kind: 'client', iconSlug: 'socketdotio' },
              { id: 'socket', label: sourceNode.label, kind: 'controller', iconSlug: 'socketdotio' },
              ...(touchesData ? [{ id: 'db', label: 'Store / PostgreSQL', kind: 'db' as const, iconSlug: 'postgresql' }] : [])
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
              },
              ...(touchesData
                ? [{
                    step: 2,
                    fromId: 'socket',
                    toId: 'db',
                    label: 'Persist & Broadcast Room',
                    isAsync: true,
                    filePath: relPath,
                    line: call.getStartLineNumber()
                  }]
                : [])
            ]
          });
          perFileSeq++;
        }
      }
    }
  }

  return { routeNodes, edges, sequences };
}
