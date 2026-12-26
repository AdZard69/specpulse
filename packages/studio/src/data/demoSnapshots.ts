import { CommitSnapshotSchema, type CommitSnapshot } from '@specpulse/schema';

export const DEMO_SNAPSHOTS: CommitSnapshot[] = [
  CommitSnapshotSchema.parse({
    schemaVersion: '1.0',
    commitSha: 'a101b22000000000000000000000000000000001',
    parentSha: null,
    branch: 'feat/orders-v1',
    timestamp: '2026-12-25T10:00:00Z',
    summary: {
      intent: 'Initial AI-generated checkout (God service + N+1 loop)',
      moduleCount: 3,
      totalLoc: 510,
      maxFileLoc: 380,
      hotspotCount: 2,
      complexityScore: 68,
      complexityDelta: 0
    },
    nodes: [
      { id: 'client', kind: 'client', iconSlug: 'react', label: 'Web App', groupBox: 'Clients', loc: 0, fanIn: 0, fanOut: 1, healthStatus: 'PASS' },
      { id: 'mod:routes', kind: 'route', iconSlug: 'express', label: 'order.routes.js', groupBox: 'API Ingress', loc: 75, fanIn: 1, fanOut: 2, filePath: 'src/orders/order.routes.js', lineStart: 1, healthStatus: 'FAIL' },
      { id: 'mod:service', kind: 'service', iconSlug: 'nodedotjs', label: 'OrderService.js', groupBox: 'Domain Services', loc: 380, fanIn: 1, fanOut: 1, filePath: 'src/orders/OrderService.js', lineStart: 1, healthStatus: 'FAIL' },
      { id: 'infra:postgres', kind: 'db', iconSlug: 'postgresql', label: 'PostgreSQL', groupBox: 'Data & Storage', loc: 0, fanIn: 2, fanOut: 0, healthStatus: 'PASS' }
    ],
    edges: [
      { id: 'e1', fromId: 'client', toId: 'mod:routes', protocol: 'POST /orders', stepNumber: 1, isAsync: false, isCriticalPath: true, isCycle: false, isLayerViolation: false },
      { id: 'e2', fromId: 'mod:routes', toId: 'mod:service', protocol: 'checkout()', stepNumber: 2, isAsync: true, isCriticalPath: true, isCycle: false, isLayerViolation: false },
      { id: 'e3', fromId: 'mod:routes', toId: 'infra:postgres', protocol: 'Direct Prisma Bypass', stepNumber: 3, isAsync: true, isCriticalPath: false, isCycle: false, isLayerViolation: true },
      { id: 'e4', fromId: 'mod:service', toId: 'infra:postgres', protocol: 'N+1 Loop Queries', stepNumber: 4, isAsync: true, isCriticalPath: true, isCycle: false, isLayerViolation: false }
    ],
    classes: [
      {
        id: 'cls:OrderService',
        stereotype: 'class',
        name: 'OrderService',
        moduleGroup: 'orders',
        patternTag: 'GodClass',
        implementsInterfaces: [],
        fields: [{ visibility: '-', name: 'gatewayMode', type: 'string' }],
        methods: [
          { visibility: '+', name: 'checkout', params: 'req', returnType: 'Promise<Order>', isAsync: true, loc: 95 },
          { visibility: '+', name: 'verifyPayment', params: 'payload', returnType: 'Promise<void>', isAsync: true, loc: 70 },
          { visibility: '+', name: 'listAllOrders', params: '', returnType: 'Promise<Order[]>', isAsync: true, loc: 40 }
        ],
        filePath: 'src/orders/OrderService.js',
        lineStart: 1,
        loc: 380
      }
    ],
    classRelations: [],
    sequences: [
      {
        id: 'seq:1',
        entrypoint: 'POST /api/v1/orders',
        participants: [
          { id: 'c', label: 'Web App', kind: 'client', iconSlug: 'react' },
          { id: 'r', label: 'order.routes.js', kind: 'route', iconSlug: 'express' },
          { id: 's', label: 'OrderService', kind: 'service', iconSlug: 'nodedotjs' },
          { id: 'db', label: 'PostgreSQL', kind: 'db', iconSlug: 'postgresql' }
        ],
        hops: [
          { step: 1, fromId: 'c', toId: 'r', label: 'POST /orders (NO AUTH!)', isAsync: false, filePath: 'src/orders/order.routes.js', line: 12 },
          { step: 2, fromId: 'r', toId: 's', label: 'checkout(items)', isAsync: true, filePath: 'src/orders/OrderService.js', line: 18 },
          { step: 3, fromId: 's', toId: 'db', label: 'for(item) findUnique()', isAsync: true, filePath: 'src/orders/OrderService.js', line: 34 }
        ]
      }
    ],
    states: [{ id: 'sm:OrderStatus', entityName: 'OrderStatus', states: ['PENDING', 'PAID', 'FAILED'], transitions: [{ from: 'PENDING', to: 'PAID', trigger: 'confirmOrder' }] }],
    dataModels: [
      {
        id: 'm:Order',
        name: 'Order',
        fields: [
          { name: 'id', type: 'String', isId: true, isUnique: true },
          { name: 'userId', type: 'String', isId: false, isUnique: false, relationTo: 'User' },
          { name: 'status', type: 'OrderStatus', isId: false, isUnique: false }
        ],
        indexes: []
      }
    ],
    findings: [
      { id: 'f1', ruleId: 'SP-01', severity: 'FAIL', nodeId: 'mod:service', filePath: 'src/orders/OrderService.js', lineNumber: 34, message: 'findUnique inside for..of loop', fixHint: 'Batch with findMany({ where: { id: { in } } })' },
      { id: 'f2', ruleId: 'SP-03', severity: 'FAIL', nodeId: 'mod:routes', filePath: 'src/orders/order.routes.js', lineNumber: 12, message: 'POST /orders lacks auth middleware', fixHint: 'Add authenticate middleware' },
      { id: 'f3', ruleId: 'SP-05', severity: 'WARN', nodeId: 'mod:service', filePath: 'src/orders/OrderService.js', lineNumber: 1, message: 'OrderService is 380 LOC (>300)', fixHint: 'Split into OrderService + OrderRepository + PaymentStrategy' }
    ],
    refactorSlices: [
      {
        id: 'slice-1',
        priority: 42,
        title: 'Untangle OrderService.js',
        targetNodeId: 'mod:service',
        targetFiles: ['src/orders/OrderService.js'],
        expectedPattern: 'Strategy + Repository',
        steps: ['SP-01: Batch item lookups into 1 findMany', 'SP-05: Split OrderRepository and PaymentStrategy'],
        proposedTargetUml: {
          classes: [
            { id: 't:svc', stereotype: 'class', name: 'OrderService', moduleGroup: 'orders', patternTag: 'Facade', implementsInterfaces: [], fields: [{ visibility: '-', name: 'repo', type: 'OrderRepository' }, { visibility: '-', name: 'payment', type: 'PaymentStrategy' }], methods: [{ visibility: '+', name: 'checkout', params: 'cmd', returnType: 'Promise<Order>', isAsync: true, loc: 32 }], filePath: 'src/orders/OrderService.js', lineStart: 1, loc: 110 },
            { id: 't:repo', stereotype: 'class', name: 'OrderRepository', moduleGroup: 'orders', patternTag: 'Repository', implementsInterfaces: [], fields: [], methods: [{ visibility: '+', name: 'findItemsBatch', params: 'ids', returnType: 'Promise<Item[]>', isAsync: true, loc: 14 }], filePath: 'src/orders/OrderRepository.js', lineStart: 1, loc: 85 },
            { id: 't:strat', stereotype: 'interface', name: 'PaymentStrategy', moduleGroup: 'orders', patternTag: 'Strategy', implementsInterfaces: [], fields: [], methods: [{ visibility: '+', name: 'charge', params: 'order', returnType: 'Promise<Receipt>', isAsync: true, loc: 1 }], filePath: 'src/orders/PaymentStrategy.js', lineStart: 1, loc: 20 }
          ],
          relations: [
            { id: 'tr1', fromClassId: 't:svc', toClassId: 't:repo', kind: 'injects', label: 'persists via', multiplicity: '1' },
            { id: 'tr2', fromClassId: 't:svc', toClassId: 't:strat', kind: 'injects', label: 'charges via', multiplicity: '1' }
          ]
        },
        estimatedBlastRadius: 'medium'
      }
    ],
    decisions: [
      { id: 'd1', problem: 'Initial checkout mixes HTTP, N+1 loops, and raw gateway switches', solution: 'Decompose incrementally using Slice #1', patternName: 'GodClass -> Strategy + Repository', tradeoff: '3 clean files vs 1 tangled 380-LOC monolith', failureAt10x: 'N+1 loop saturates PG pool at ~200 RPS' }
    ],
    drills: [
      { id: 'q1', topicTag: 'SP-01', question: 'Why does fetching order items inside a loop collapse p95 latency as cart size grows?', expectedKeyPoints: ['Linear DB round trips', 'Pool exhaustion'], optional: true }
    ],
    lenses: [
      { id: 'l1', kind: 'Flowchart', tier: '2', title: 'Checkout Flow', spec: 'flowchart LR\n  Web --> Route --> OrderService --> PostgreSQL' },
      { id: 'l2', kind: 'State Diagram', tier: '2', title: 'Order Lifecycle', spec: 'stateDiagram-v2\n  [*] --> PENDING\n  PENDING --> PAID\n  PENDING --> FAILED' }
    ]
  }),
  CommitSnapshotSchema.parse({
    schemaVersion: '1.0',
    commitSha: 'c402f99000000000000000000000000000000002',
    parentSha: 'a101b22000000000000000000000000000000001',
    branch: 'feat/orders-v1',
    timestamp: '2026-12-26T10:30:00Z',
    summary: {
      intent: 'Untangle OrderService into Repository + PaymentStrategy + Redis cache',
      moduleCount: 5,
      totalLoc: 310,
      maxFileLoc: 120,
      hotspotCount: 0,
      complexityScore: 14,
      complexityDelta: -54
    },
    nodes: [
      { id: 'client', kind: 'client', iconSlug: 'react', label: 'Web App', groupBox: 'Clients', loc: 0, fanIn: 0, fanOut: 1, healthStatus: 'PASS' },
      { id: 'mod:routes', kind: 'route', iconSlug: 'express', label: 'order.routes.js', groupBox: 'API Ingress', loc: 55, fanIn: 1, fanOut: 1, filePath: 'src/orders/order.routes.js', lineStart: 1, healthStatus: 'PASS' },
      { id: 'mod:service', kind: 'service', iconSlug: 'nodedotjs', label: 'OrderService.js', groupBox: 'Domain Services', loc: 110, fanIn: 1, fanOut: 2, filePath: 'src/orders/OrderService.js', lineStart: 1, healthStatus: 'PASS' },
      { id: 'mod:repo', kind: 'repository', iconSlug: 'prisma', label: 'OrderRepository.js', groupBox: 'Data Access Layer', loc: 85, fanIn: 1, fanOut: 1, filePath: 'src/orders/OrderRepository.js', lineStart: 1, healthStatus: 'PASS' },
      { id: 'infra:redis', kind: 'cache', iconSlug: 'redis', label: 'Redis Cache', groupBox: 'Data & Storage', loc: 0, fanIn: 1, fanOut: 0, healthStatus: 'PASS' },
      { id: 'infra:postgres', kind: 'db', iconSlug: 'postgresql', label: 'PostgreSQL', groupBox: 'Data & Storage', loc: 0, fanIn: 1, fanOut: 0, healthStatus: 'PASS' }
    ],
    edges: [
      { id: 'e1', fromId: 'client', toId: 'mod:routes', protocol: 'POST /orders', authGuard: 'AuthGuard', stepNumber: 1, isAsync: false, isCriticalPath: true, isCycle: false, isLayerViolation: false },
      { id: 'e2', fromId: 'mod:routes', toId: 'mod:service', protocol: 'checkout()', stepNumber: 2, isAsync: true, isCriticalPath: true, isCycle: false, isLayerViolation: false },
      { id: 'e5', fromId: 'mod:service', toId: 'infra:redis', protocol: 'idempotency key', stepNumber: 3, isAsync: true, isCriticalPath: false, isCycle: false, isLayerViolation: false },
      { id: 'e6', fromId: 'mod:service', toId: 'mod:repo', protocol: 'findItemsBatch()', stepNumber: 4, isAsync: true, isCriticalPath: true, isCycle: false, isLayerViolation: false },
      { id: 'e7', fromId: 'mod:repo', toId: 'infra:postgres', protocol: 'Prisma Tx + Index', stepNumber: 5, isAsync: true, isCriticalPath: true, isCycle: false, isLayerViolation: false }
    ],
    classes: [
      { id: 'cls:OrderService', stereotype: 'class', name: 'OrderService', moduleGroup: 'orders', patternTag: 'Facade', implementsInterfaces: [], fields: [{ visibility: '-', name: 'repo', type: 'OrderRepository' }, { visibility: '-', name: 'strategy', type: 'PaymentStrategy' }], methods: [{ visibility: '+', name: 'checkout', params: 'cmd', returnType: 'Promise<Order>', isAsync: true, loc: 34 }], filePath: 'src/orders/OrderService.js', lineStart: 1, loc: 110 },
      { id: 'cls:OrderRepo', stereotype: 'class', name: 'OrderRepository', moduleGroup: 'orders', patternTag: 'Repository', implementsInterfaces: [], fields: [{ visibility: '-', name: 'prisma', type: 'PrismaClient' }], methods: [{ visibility: '+', name: 'findItemsBatch', params: 'ids', returnType: 'Promise<Item[]>', isAsync: true, loc: 16 }], filePath: 'src/orders/OrderRepository.js', lineStart: 1, loc: 85 },
      { id: 'cls:PayStrat', stereotype: 'interface', name: 'PaymentStrategy', moduleGroup: 'orders', patternTag: 'Strategy', implementsInterfaces: [], fields: [], methods: [{ visibility: '+', name: 'charge', params: 'order', returnType: 'Promise<Receipt>', isAsync: true, loc: 1 }], filePath: 'src/orders/PaymentStrategy.js', lineStart: 1, loc: 20 },
      { id: 'cls:CardStrat', stereotype: 'class', name: 'CardPaymentStrategy', moduleGroup: 'orders', patternTag: 'Strategy', implementsInterfaces: ['PaymentStrategy'], fields: [], methods: [{ visibility: '+', name: 'charge', params: 'order', returnType: 'Promise<Receipt>', isAsync: true, loc: 24 }], filePath: 'src/orders/CardPaymentStrategy.js', lineStart: 1, loc: 60 }
    ],
    classRelations: [
      { id: 'r1', fromClassId: 'cls:OrderService', toClassId: 'cls:OrderRepo', kind: 'injects', label: 'persists', multiplicity: '1' },
      { id: 'r2', fromClassId: 'cls:OrderService', toClassId: 'cls:PayStrat', kind: 'injects', label: 'charges', multiplicity: '1' },
      { id: 'r3', fromClassId: 'cls:CardStrat', toClassId: 'cls:PayStrat', kind: 'implements', label: 'implements' }
    ],
    sequences: [
      {
        id: 'seq:2',
        entrypoint: 'POST /api/v1/orders',
        participants: [
          { id: 'c', label: 'Web App', kind: 'client', iconSlug: 'react' },
          { id: 'r', label: 'order.routes.js', kind: 'route', iconSlug: 'express' },
          { id: 'mw', label: 'AuthGuard', kind: 'middleware' },
          { id: 's', label: 'OrderService', kind: 'service', iconSlug: 'nodedotjs' },
          { id: 'repo', label: 'OrderRepository', kind: 'pattern', iconSlug: 'prisma' },
          { id: 'db', label: 'PostgreSQL', kind: 'db', iconSlug: 'postgresql' }
        ],
        hops: [
          { step: 1, fromId: 'c', toId: 'r', label: 'POST /orders', isAsync: false, filePath: 'src/orders/order.routes.js', line: 10 },
          { step: 2, fromId: 'r', toId: 'mw', label: 'authenticate()', isAsync: false, guard: 'AuthGuard', filePath: 'src/orders/order.routes.js', line: 10 },
          { step: 3, fromId: 'mw', toId: 's', label: 'checkout(cmd)', isAsync: true, filePath: 'src/orders/OrderService.js', line: 15 },
          { step: 4, fromId: 's', toId: 'repo', label: 'findItemsBatch(ids)', isAsync: true, filePath: 'src/orders/OrderRepository.js', line: 12 },
          { step: 5, fromId: 'repo', toId: 'db', label: 'SELECT ... WHERE id IN (...)', isAsync: true, filePath: 'src/orders/OrderRepository.js', line: 15 }
        ]
      }
    ],
    states: [{ id: 'sm:OrderStatus', entityName: 'OrderStatus', states: ['PENDING', 'PAID', 'FAILED'], transitions: [{ from: 'PENDING', to: 'PAID', trigger: 'confirmOrder' }] }],
    dataModels: [
      {
        id: 'm:Order',
        name: 'Order',
        fields: [
          { name: 'id', type: 'String', isId: true, isUnique: true },
          { name: 'userId', type: 'String', isId: false, isUnique: false, relationTo: 'User' },
          { name: 'status', type: 'OrderStatus', isId: false, isUnique: false }
        ],
        indexes: ['@@index([userId, status])']
      }
    ],
    findings: [],
    refactorSlices: [],
    decisions: [
      { id: 'd2', problem: 'Checkout coupled HTTP, N+1 DB loops, and provider switches', solution: 'Extracted OrderRepository + PaymentStrategy + AuthGuard + composite index', patternName: 'Strategy + Repository', tradeoff: '4 focused files (~70 LOC avg) instead of 1 bloated service', failureAt10x: 'Add Redis idempotency TTL cleanup + queue fallback if gateway times out' }
    ],
    drills: [
      { id: 'q2', topicTag: 'Strategy', question: 'How does PaymentStrategy keep checkout unchanged if you add a second payment provider tomorrow?', expectedKeyPoints: ['Open/Closed Principle', 'Interface contract'], optional: true }
    ],
    lenses: [
      { id: 'l1', kind: 'Flowchart', tier: '2', title: 'Clean Checkout Flow', spec: 'flowchart LR\n  Web --> AuthGuard --> OrderService --> OrderRepository --> PostgreSQL' },
      { id: 'l2', kind: 'XY Chart', tier: '2', title: 'Complexity Reduction', spec: 'xychart-beta\n  title "Complexity Score Across Commits"\n  x-axis ["Before (a101)", "After (c402)"]\n  y-axis "Score" 0 --> 80\n  bar [68, 14]' }
    ]
  })
];
