import fs from 'node:fs';
import path from 'node:path';
import { analyzeRepository } from '@specpulse/analyzer';
import { ContractProposalSchema, type ContractProposal } from '@specpulse/schema';

export async function handleReadArchitectureContext(repoRoot: string) {
  const snapshot = await analyzeRepository(repoRoot, { workingTree: true });
  return {
    summary: snapshot.summary,
    modules: snapshot.nodes.map((n) => ({
      id: n.id,
      label: n.label,
      kind: n.kind,
      loc: n.loc,
      fanIn: n.fanIn,
      fanOut: n.fanOut,
      health: n.healthStatus,
      filePath: n.filePath
    })),
    classes: snapshot.classes.map((c) => ({
      name: c.name,
      stereotype: c.stereotype,
      patternTag: c.patternTag,
      extendsClass: c.extendsClass,
      implementsInterfaces: c.implementsInterfaces,
      filePath: c.filePath,
      loc: c.loc
    })),
    dataModels: snapshot.dataModels.map((m) => ({
      name: m.name,
      indexes: m.indexes.length,
      relations: m.fields.filter((f) => f.relationTo).map((f) => f.relationTo)
    })),
    topHotspots: snapshot.refactorSlices.slice(0, 5).map((s) => ({
      id: s.id,
      title: s.title,
      priority: s.priority,
      expectedPattern: s.expectedPattern
    }))
  };
}

export async function handlePlanRefactorSlice(repoRoot: string, targetId?: string) {
  const snapshot = await analyzeRepository(repoRoot, { workingTree: true });
  const match = targetId
    ? snapshot.refactorSlices.find(
        (s) => s.id === targetId || s.targetNodeId === targetId || s.targetFiles.includes(targetId)
      )
    : snapshot.refactorSlices[0];

  if (!match) {
    return { status: 'CLEAN', message: 'No pending untangling slices found.', slice: null };
  }
  return { status: 'SLICE_READY', slice: match };
}

export function handleProposeContract(repoRoot: string, proposal: ContractProposal) {
  const validated = ContractProposalSchema.parse(proposal);
  const archDir = path.join(path.resolve(repoRoot), '.arch');
  fs.mkdirSync(archDir, { recursive: true });
  const outPath = path.join(archDir, 'contract.json');
  fs.writeFileSync(outPath, JSON.stringify(validated, null, 2));
  return {
    status: 'CONTRACT_SAVED',
    contractPath: outPath,
    contract: validated
  };
}

export async function handleVerifyArchitectureDiff(repoRoot: string) {
  const snapshot = await analyzeRepository(repoRoot, { workingTree: true });
  const blocking = snapshot.findings.filter((f) => f.severity === 'FAIL');
  const warnings = snapshot.findings.filter((f) => f.severity === 'WARN');

  return {
    passed: blocking.length === 0,
    blockingCount: blocking.length,
    warningCount: warnings.length,
    blocking,
    warnings,
    nextSliceHint: snapshot.refactorSlices[0] ?? null
  };
}
