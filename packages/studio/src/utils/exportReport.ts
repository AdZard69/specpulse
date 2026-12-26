import type { CommitSnapshot } from '@specpulse/schema';

export function buildMarkdownReport(snapshot: CommitSnapshot): string {
  const fails = snapshot.findings.filter((f) => f.severity === 'FAIL');
  const warns = snapshot.findings.filter((f) => f.severity === 'WARN');
  const lines: string[] = [
    `# SpecPulse Architecture Report (${snapshot.commitSha.slice(0, 7)})`,
    '',
    `- **Branch:** \`${snapshot.branch}\``,
    `- **Modules:** ${snapshot.summary.moduleCount} (${snapshot.summary.totalLoc} LOC)`,
    `- **OOP Classes:** ${snapshot.classes.length} (${snapshot.classRelations.length} relations)`,
    `- **Data Models:** ${snapshot.dataModels.length}`,
    `- **Complexity Score:** ${snapshot.summary.complexityScore} (${fails.length} FAIL, ${warns.length} WARN)`,
    ''
  ];

  if (snapshot.refactorSlices.length > 0) {
    lines.push('## Top Refactoring Slices');
    for (const [idx, s] of snapshot.refactorSlices.slice(0, 5).entries()) {
      lines.push(`### #${idx + 1} ${s.title} (${s.estimatedBlastRadius} risk)`);
      if (s.expectedPattern) lines.push(`- Pattern: \`${s.expectedPattern}\``);
      for (const step of s.steps.slice(0, 5)) lines.push(`- ${step}`);
      lines.push('');
    }
  }

  if (fails.length > 0) {
    lines.push('## Blocking Findings (FAIL)');
    for (const f of fails.slice(0, 10)) {
      lines.push(`- \`${f.ruleId}\` \`${f.filePath}:${f.lineNumber}\` — ${f.message}`);
    }
  }
  return lines.join('\n');
}

export function downloadSnapshotJson(snapshot: CommitSnapshot): void {
  const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `specpulse-${snapshot.commitSha.slice(0, 7)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
