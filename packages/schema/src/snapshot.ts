import { z } from 'zod';

export const RuleIdSchema = z.enum(['SP-01', 'SP-02', 'SP-03', 'SP-04', 'SP-05', 'SP-06']);
export type RuleId = z.infer<typeof RuleIdSchema>;

export const SeveritySchema = z.enum(['PASS', 'WARN', 'FAIL']);
export type Severity = z.infer<typeof SeveritySchema>;

export const PatternTagSchema = z.enum([
  'Factory',
  'Strategy',
  'State',
  'Observer',
  'Repository',
  'Adapter',
  'ChainOfResponsibility',
  'Proxy',
  'Facade',
  'Decorator',
  'Singleton',
  'GodClass'
]);
export type PatternTag = z.infer<typeof PatternTagSchema>;

export const ArchNodeSchema = z.object({
  id: z.string(),
  kind: z.enum(['client', 'gateway', 'route', 'controller', 'service', 'repository', 'db', 'cache', 'queue', 'realtime', 'external', 'module']),
  iconSlug: z.string(),
  label: z.string(),
  groupBox: z.string(),
  loc: z.number().int().nonnegative().default(0),
  fanIn: z.number().int().nonnegative().default(0),
  fanOut: z.number().int().nonnegative().default(0),
  filePath: z.string().optional(),
  lineStart: z.number().int().positive().optional(),
  healthStatus: SeveritySchema.default('PASS')
});
export type ArchNode = z.infer<typeof ArchNodeSchema>;

export const ArchEdgeSchema = z.object({
  id: z.string(),
  fromId: z.string(),
  toId: z.string(),
  protocol: z.string(),
  authGuard: z.string().optional(),
  stepNumber: z.number().int().positive().optional(),
  isAsync: z.boolean().default(false),
  isCriticalPath: z.boolean().default(false),
  isCycle: z.boolean().default(false),
  isLayerViolation: z.boolean().default(false)
});
export type ArchEdge = z.infer<typeof ArchEdgeSchema>;

export const ClassMemberFieldSchema = z.object({
  visibility: z.enum(['+', '-', '#']),
  name: z.string(),
  type: z.string(),
  isStatic: z.boolean().optional()
});

export const ClassMemberMethodSchema = z.object({
  visibility: z.enum(['+', '-', '#']),
  name: z.string(),
  params: z.string(),
  returnType: z.string(),
  isAsync: z.boolean().default(false),
  isStatic: z.boolean().optional(),
  loc: z.number().int().nonnegative().default(0)
});

export const ClassEntitySchema = z.object({
  id: z.string(),
  stereotype: z.enum(['class', 'abstract', 'interface', 'enum', 'service-object']),
  name: z.string(),
  moduleGroup: z.string(),
  patternTag: PatternTagSchema.optional(),
  extendsClass: z.string().optional(),
  implementsInterfaces: z.array(z.string()).default([]),
  fields: z.array(ClassMemberFieldSchema).default([]),
  methods: z.array(ClassMemberMethodSchema).default([]),
  filePath: z.string(),
  lineStart: z.number().int().positive().default(1),
  loc: z.number().int().nonnegative().default(0)
});
export type ClassEntity = z.infer<typeof ClassEntitySchema>;

export const ClassRelationSchema = z.object({
  id: z.string(),
  fromClassId: z.string(),
  toClassId: z.string(),
  kind: z.enum(['extends', 'implements', 'composes', 'aggregates', 'associates', 'injects']),
  label: z.string().optional(),
  multiplicity: z.string().optional()
});
export type ClassRelation = z.infer<typeof ClassRelationSchema>;

export const SequenceHopSchema = z.object({
  step: z.number().int().positive(),
  fromId: z.string(),
  toId: z.string(),
  label: z.string(),
  isAsync: z.boolean().default(false),
  guard: z.string().optional(),
  filePath: z.string(),
  line: z.number().int().positive()
});

export const SequenceFlowSchema = z.object({
  id: z.string(),
  entrypoint: z.string(),
  participants: z.array(
    z.object({
      id: z.string(),
      label: z.string(),
      kind: z.enum(['client', 'route', 'middleware', 'controller', 'service', 'pattern', 'db', 'external']),
      iconSlug: z.string().optional()
    })
  ),
  hops: z.array(SequenceHopSchema)
});
export type SequenceFlow = z.infer<typeof SequenceFlowSchema>;

export const StateMachineModelSchema = z.object({
  id: z.string(),
  entityName: z.string(),
  states: z.array(z.string()),
  transitions: z.array(
    z.object({
      from: z.string(),
      to: z.string(),
      trigger: z.string(),
      filePath: z.string().optional()
    })
  )
});
export type StateMachineModel = z.infer<typeof StateMachineModelSchema>;

export const DataModelEntitySchema = z.object({
  id: z.string(),
  name: z.string(),
  fields: z.array(
    z.object({
      name: z.string(),
      type: z.string(),
      isId: z.boolean().default(false),
      isUnique: z.boolean().default(false),
      relationTo: z.string().optional()
    })
  ),
  indexes: z.array(z.string()).default([])
});
export type DataModelEntity = z.infer<typeof DataModelEntitySchema>;

export const FitnessFindingSchema = z.object({
  id: z.string(),
  ruleId: RuleIdSchema,
  severity: SeveritySchema,
  nodeId: z.string().optional(),
  classId: z.string().optional(),
  filePath: z.string(),
  lineNumber: z.number().int().positive(),
  message: z.string(),
  fixHint: z.string()
});
export type FitnessFinding = z.infer<typeof FitnessFindingSchema>;

export const RefactorSliceSchema = z.object({
  id: z.string(),
  priority: z.number().nonnegative(),
  title: z.string(),
  targetNodeId: z.string(),
  targetFiles: z.array(z.string()),
  expectedPattern: z.string().optional(),
  steps: z.array(z.string()),
  proposedTargetUml: z
    .object({
      classes: z.array(ClassEntitySchema),
      relations: z.array(ClassRelationSchema)
    })
    .optional(),
  estimatedBlastRadius: z.enum(['low', 'medium', 'high'])
});
export type RefactorSlice = z.infer<typeof RefactorSliceSchema>;

export const DesignDecisionSchema = z.object({
  id: z.string(),
  problem: z.string(),
  solution: z.string(),
  patternName: z.string(),
  tradeoff: z.string(),
  failureAt10x: z.string()
});
export type DesignDecision = z.infer<typeof DesignDecisionSchema>;

export const DrillQuestionSchema = z.object({
  id: z.string(),
  topicTag: z.string(),
  question: z.string(),
  expectedKeyPoints: z.array(z.string()),
  optional: z.boolean().default(true)
});
export type DrillQuestion = z.infer<typeof DrillQuestionSchema>;

export const DiagramLensSchema = z.object({
  id: z.string(),
  kind: z.string(),
  tier: z.enum(['1', '2', '3']),
  title: z.string(),
  spec: z.string()
});
export type DiagramLens = z.infer<typeof DiagramLensSchema>;

export const ContractProposalSchema = z.object({
  title: z.string(),
  optionPicked: z.enum(['A', 'B']).default('A'),
  allowedModules: z.array(z.string()).default([]),
  plannedClasses: z.array(z.string()).default([]),
  plannedTables: z.array(z.string()).default([]),
  plannedExternalServices: z.array(z.string()).default([]),
  maxNewFiles: z.number().int().positive().default(3),
  maxFileLoc: z.number().int().positive().default(300)
});
export type ContractProposal = z.infer<typeof ContractProposalSchema>;

export const CommitSnapshotSchema = z.object({
  schemaVersion: z.literal('1.0'),
  commitSha: z.string(),
  parentSha: z.string().nullable(),
  branch: z.string(),
  githubUrl: z.string().optional(),
  timestamp: z.string(),
  summary: z.object({
    intent: z.string(),
    moduleCount: z.number().int().nonnegative(),
    totalLoc: z.number().int().nonnegative(),
    maxFileLoc: z.number().int().nonnegative(),
    hotspotCount: z.number().int().nonnegative(),
    complexityScore: z.number().nonnegative(),
    complexityDelta: z.number()
  }),
  nodes: z.array(ArchNodeSchema),
  edges: z.array(ArchEdgeSchema),
  classes: z.array(ClassEntitySchema),
  classRelations: z.array(ClassRelationSchema),
  sequences: z.array(SequenceFlowSchema),
  states: z.array(StateMachineModelSchema),
  dataModels: z.array(DataModelEntitySchema),
  findings: z.array(FitnessFindingSchema),
  refactorSlices: z.array(RefactorSliceSchema),
  decisions: z.array(DesignDecisionSchema),
  drills: z.array(DrillQuestionSchema).default([]),
  lenses: z.array(DiagramLensSchema)
});
export type CommitSnapshot = z.infer<typeof CommitSnapshotSchema>;
