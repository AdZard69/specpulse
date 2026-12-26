import type {
  ArchNode,
  ClassEntity,
  ClassRelation,
  FitnessFinding,
  RefactorSlice
} from '@specpulse/schema';

const SEVERITY_WEIGHT: Record<FitnessFinding['severity'], number> = {
  FAIL: 12,
  WARN: 5,
  PASS: 0
};

function buildProposedTargetUml(
  cls: ClassEntity | undefined,
  moduleName: string,
  targetFiles: string[]
): RefactorSlice['proposedTargetUml'] | undefined {
  if (!cls || cls.loc <= 300) return undefined;

  const base = cls.name.replace(/(Service|Controller)$/i, '') || moduleName;
  const repoId = `target:${base}Repository`;
  const readId = `target:${base}QueryService`;
  const cmdId = `target:${base}CommandService`;
  const fileBase = targetFiles[0] ?? cls.filePath;

  const classes: ClassEntity[] = [
    {
      id: readId,
      stereotype: 'class',
      name: `${base}QueryService`,
      moduleGroup: cls.moduleGroup,
      patternTag: 'Facade',
      implementsInterfaces: [],
      fields: [{ visibility: '-', name: 'repo', type: `${base}Repository` }],
      methods: cls.methods.filter((m) => /^(get|list|find|search|count)/i.test(m.name)).slice(0, 6),
      filePath: fileBase.replace(/\.(js|ts)$/, '.query.$1'),
      lineStart: 1,
      loc: Math.round(cls.loc * 0.35)
    },
    {
      id: cmdId,
      stereotype: 'class',
      name: `${base}CommandService`,
      moduleGroup: cls.moduleGroup,
      patternTag: 'Strategy',
      implementsInterfaces: [],
      fields: [{ visibility: '-', name: 'repo', type: `${base}Repository` }],
      methods: cls.methods.filter((m) => !/^(get|list|find|search|count)/i.test(m.name)).slice(0, 6),
      filePath: fileBase.replace(/\.(js|ts)$/, '.command.$1'),
      lineStart: 1,
      loc: Math.round(cls.loc * 0.35)
    },
    {
      id: repoId,
      stereotype: 'class',
      name: `${base}Repository`,
      moduleGroup: cls.moduleGroup,
      patternTag: 'Repository',
      implementsInterfaces: [],
      fields: [{ visibility: '-', name: 'prisma', type: 'PrismaClient' }],
      methods: [
        { visibility: '+', name: 'findBatchByIds', params: 'ids: string[]', returnType: 'Promise<Entity[]>', isAsync: true, loc: 12 },
        { visibility: '+', name: 'saveTransactional', params: 'input', returnType: 'Promise<Entity>', isAsync: true, loc: 18 }
      ],
      filePath: fileBase.replace(/\.(js|ts)$/, '.repo.$1'),
      lineStart: 1,
      loc: Math.round(cls.loc * 0.25)
    }
  ];

  const relations: ClassRelation[] = [
    { id: `rel:t1:${base}`, fromClassId: readId, toClassId: repoId, kind: 'injects', label: 'reads via' },
    { id: `rel:t2:${base}`, fromClassId: cmdId, toClassId: repoId, kind: 'injects', label: 'writes via' }
  ];

  return { classes, relations };
}

export function buildRefactorSlices(
  nodes: ArchNode[],
  classes: ClassEntity[],
  findings: FitnessFinding[]
): RefactorSlice[] {
  const byFile = new Map<string, FitnessFinding[]>();
  for (const f of findings) {
    if (f.severity === 'PASS') continue;
    const list = byFile.get(f.filePath) ?? [];
    list.push(f);
    byFile.set(f.filePath, list);
  }

  const slices: RefactorSlice[] = [];
  let idx = 1;

  for (const [filePath, fileFindings] of byFile) {
    const node = nodes.find((n) => n.filePath === filePath);
    const cls = classes.find((c) => c.filePath === filePath);
    const fanIn = node?.fanIn ?? 1;
    const locExcess = Math.max(0, (node?.loc ?? 0) - 300) / 20;
    const score = fileFindings.reduce((acc, f) => acc + SEVERITY_WEIGHT[f.severity] * (1 + fanIn), 0) + locExcess;

    const hasNPlusOne = fileFindings.some((f) => f.ruleId === 'SP-01');
    const hasLayerSkip = fileFindings.some((f) => f.ruleId === 'SP-04');
    const hasGodBloat = fileFindings.some((f) => f.ruleId === 'SP-05');
    const hasAuthGap = fileFindings.some((f) => f.ruleId === 'SP-03');

    const sortedFindings = [...fileFindings].sort(
      (a, b) => SEVERITY_WEIGHT[b.severity] - SEVERITY_WEIGHT[a.severity]
    );
    const uniqueSteps = [...new Set(sortedFindings.map((f) => `${f.ruleId} (L${f.lineNumber}): ${f.fixHint}`))];
    const steps =
      uniqueSteps.length > 8
        ? [...uniqueSteps.slice(0, 8), `...plus ${uniqueSteps.length - 8} more findings in ${filePath}`]
        : uniqueSteps;
    const expectedPattern = hasLayerSkip
      ? 'Repository + Service Boundary'
      : hasGodBloat
        ? 'CQRS Split + Strategy/Repository'
        : hasNPlusOne
          ? 'Batched Loader'
          : hasAuthGap
            ? 'Middleware Guard Chain'
            : undefined;

    const blast: RefactorSlice['estimatedBlastRadius'] =
      fanIn >= 5 || (node?.loc ?? 0) > 600 ? 'high' : fanIn >= 2 ? 'medium' : 'low';

    slices.push({
      id: `slice-${idx++}`,
      priority: Math.round(score * 10) / 10,
      title: `Untangle ${node?.label ?? filePath}`,
      targetNodeId: node?.id ?? `file:${filePath}`,
      targetFiles: [filePath],
      expectedPattern,
      steps,
      proposedTargetUml: hasGodBloat ? buildProposedTargetUml(cls, node?.label ?? 'Domain', [filePath]) : undefined,
      estimatedBlastRadius: blast
    });
  }

  return slices.sort((a, b) => b.priority - a.priority);
}
