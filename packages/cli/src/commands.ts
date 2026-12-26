import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { analyzeRepository } from '@specpulse/analyzer';
import {
  hydrateIndexFromGitRef,
  persistSnapshot,
  SnapshotIndexStore,
  syncOrphanRefWithRemote
} from '@specpulse/store';

const CLI_DIR = path.dirname(fileURLToPath(import.meta.url));

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.json': 'application/json'
};

export async function cmdInit(repoRoot: string): Promise<void> {
  const absRoot = path.resolve(repoRoot);
  const presetAgents = path.resolve(CLI_DIR, '../../../presets/agents/AGENTS.md');
  const targetAgents = path.join(absRoot, 'AGENTS.md');

  if (!fs.existsSync(targetAgents) && fs.existsSync(presetAgents)) {
    fs.copyFileSync(presetAgents, targetAgents);
    console.log('Created AGENTS.md with SpecPulse anti-bloat rules.');
  }

  const hooksDir = path.join(absRoot, '.git', 'hooks');
  if (fs.existsSync(hooksDir)) {
    const postCommit = path.join(hooksDir, 'post-commit');
    const hookCmd = 'npx specpulse analyze >/dev/null 2>&1 || true';
    if (!fs.existsSync(postCommit)) {
      fs.writeFileSync(postCommit, `#!/bin/sh\n${hookCmd}\n`, { mode: 0o755 });
      console.log('Installed .git/hooks/post-commit');
    } else {
      const existing = fs.readFileSync(postCommit, 'utf8');
      if (!existing.includes('specpulse analyze')) {
        fs.appendFileSync(postCommit, `\n${hookCmd}\n`);
        console.log('Updated .git/hooks/post-commit');
      }
    }
  }
}

export async function cmdAnalyze(
  repoRoot: string,
  opts: { workingTree?: boolean; json?: boolean } = {}
): Promise<number> {
  const absRoot = path.resolve(repoRoot);
  const snapshot = await analyzeRepository(absRoot, { workingTree: opts.workingTree });
  const { archCommit } = persistSnapshot(absRoot, snapshot);

  const fails = snapshot.findings.filter((f) => f.severity === 'FAIL').length;
  const warns = snapshot.findings.filter((f) => f.severity === 'WARN').length;

  if (opts.json) {
    console.log(JSON.stringify({ commitSha: snapshot.commitSha, archCommit, summary: snapshot.summary, failCount: fails, warnCount: warns, refactorSlices: snapshot.refactorSlices.slice(0, 10) }, null, 2));
  } else {
    console.log(
      `[SpecPulse] ${snapshot.commitSha.slice(0, 7)} | modules=${snapshot.summary.moduleCount} | classes=${snapshot.classes.length} | models=${snapshot.dataModels.length} | FAIL=${fails} WARN=${warns} | score=${snapshot.summary.complexityScore}`
    );
    if (archCommit) console.log(`[SpecPulse] Saved orphan ref snapshot commit ${archCommit.slice(0, 7)}`);
  }
  return fails > 0 ? 1 : 0;
}

export async function cmdPlan(repoRoot: string, opts: { json?: boolean } = {}): Promise<void> {
  const absRoot = path.resolve(repoRoot);
  const snapshot = await analyzeRepository(absRoot, { workingTree: true });
  if (opts.json) {
    console.log(JSON.stringify({ summary: snapshot.summary, refactorSlices: snapshot.refactorSlices }, null, 2));
    return;
  }
  if (snapshot.refactorSlices.length === 0) {
    console.log('[SpecPulse] Clean architecture — 0 untangling slices needed.');
    return;
  }

  console.log(`[SpecPulse] ${snapshot.refactorSlices.length} ranked untangling slices:`);
  for (const [i, slice] of snapshot.refactorSlices.entries()) {
    console.log(`\n#${i + 1} [priority=${slice.priority}, risk=${slice.estimatedBlastRadius}] ${slice.title}`);
    if (slice.expectedPattern) console.log(`   Target pattern: ${slice.expectedPattern}`);
    for (const step of slice.steps) console.log(`   - ${step}`);
  }
}

export async function cmdCheck(repoRoot: string, opts: { json?: boolean } = {}): Promise<number> {
  const absRoot = path.resolve(repoRoot);
  const snapshot = await analyzeRepository(absRoot, { workingTree: true });
  const fails = snapshot.findings.filter((f) => f.severity === 'FAIL').length;

  if (opts.json) {
    console.log(JSON.stringify({ passed: fails === 0, failCount: fails, warnCount: snapshot.findings.length - fails, findings: snapshot.findings }, null, 2));
    return fails > 0 ? 1 : 0;
  }

  for (const f of snapshot.findings) {
    console.log(`[${f.severity}] ${f.ruleId} ${f.filePath}:${f.lineNumber} — ${f.message}\n  Hint: ${f.fixHint}`);
  }

  console.log(`[SpecPulse Check] ${fails} blocking violation(s), ${snapshot.findings.length - fails} warning(s).`);
  return fails > 0 ? 1 : 0;
}

export function cmdSync(repoRoot: string): void {
  const absRoot = path.resolve(repoRoot);
  const res = syncOrphanRefWithRemote(absRoot, 'both');
  const hydrated = hydrateIndexFromGitRef(absRoot);
  console.log(`[SpecPulse Sync] fetched=${res.fetched}, pushed=${res.pushed}, hydrated=${hydrated}`);
}

export function startStudioServer(repoRoot: string, port = 4318, enableWatch = false): http.Server {
  const absRoot = path.resolve(repoRoot);
  hydrateIndexFromGitRef(absRoot);
  const studioDist = path.resolve(CLI_DIR, '../../studio/dist');
  const sseClients = new Set<http.ServerResponse>();

  const broadcastReload = () => {
    for (const client of sseClients) client.write(`data: reload\n\n`);
  };

  if (enableWatch) {
    let timer: ReturnType<typeof setTimeout> | null = null;
    const watchTarget = fs.existsSync(path.join(absRoot, 'src')) ? path.join(absRoot, 'src') : absRoot;
    fs.watch(watchTarget, { recursive: true }, (_evt, filename) => {
      if (!filename || /node_modules|\.git|dist/.test(String(filename))) return;
      if (timer) clearTimeout(timer);
      timer = setTimeout(async () => {
        try {
          const snap = await analyzeRepository(absRoot, { workingTree: true });
          persistSnapshot(absRoot, snap);
          broadcastReload();
        } catch {
          // Preserve last valid snapshot if mid-edit file has syntax errors
        }
      }, 450);
    });
  }

  const server = http.createServer(async (req, res) => {
    const reqPath = (req.url ?? '/').split('?')[0];
    if (reqPath === '/api/events') {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive'
      });
      sseClients.add(res);
      req.on('close', () => sseClients.delete(res));
      return;
    }

    if (reqPath === '/api/snapshots') {
      const store = new SnapshotIndexStore(absRoot);
      let snapshots = store.listSnapshots(40);
      store.close();
      if (snapshots.length === 0) {
        const fresh = await analyzeRepository(absRoot, { workingTree: true });
        persistSnapshot(absRoot, fresh);
        snapshots = [fresh];
      }
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ snapshots }));
      return;
    }

    const cleanRel = reqPath === '/' ? 'index.html' : reqPath.replace(/^\/+/, '');
    const assetPath = path.join(studioDist, cleanRel);
    const resolved = fs.existsSync(assetPath) && fs.statSync(assetPath).isFile()
      ? assetPath
      : path.join(studioDist, 'index.html');

    if (!fs.existsSync(resolved)) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('Studio bundle missing. Run npm run build first.');
      return;
    }

    const ext = path.extname(resolved);
    res.writeHead(200, { 'Content-Type': MIME[ext] ?? 'application/octet-stream' });
    fs.createReadStream(resolved).pipe(res);
  });

  server.on('error', (err: NodeJS.ErrnoException) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`[SpecPulse Studio] Port ${port} is already in use. Retry with --port ${port + 1}.`);
    } else {
      console.error('[SpecPulse Studio Error]', err.message);
    }
  });

  server.listen(port, () => {
    console.log(`[SpecPulse Studio] Running at http://localhost:${port} (repo: ${absRoot})`);
  });
  return server;
}
