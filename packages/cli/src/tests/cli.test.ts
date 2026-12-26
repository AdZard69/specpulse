import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { cmdAnalyze, cmdCheck, cmdPlan } from '../commands.js';

test('CLI analyze, plan, and check process a real Git repository cleanly', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'specpulse-cli-'));
  try {
    execFileSync('git', ['init'], { cwd: tmpDir });
    execFileSync('git', ['config', 'user.email', 'test@example.com'], { cwd: tmpDir });
    execFileSync('git', ['config', 'user.name', 'Tester'], { cwd: tmpDir });

    fs.mkdirSync(path.join(tmpDir, 'src'), { recursive: true });
    fs.writeFileSync(
      path.join(tmpDir, 'src/order.routes.js'),
      `
import { Router } from 'express';
const r = Router();
r.post('/orders', async (req, res) => {
  const rows = await prisma.order.findMany({});
  res.json(rows);
});
export default r;
`
    );
    execFileSync('git', ['add', '.'], { cwd: tmpDir });
    execFileSync('git', ['commit', '-m', 'add orders route'], { cwd: tmpDir });

    const analyzeCode = await cmdAnalyze(tmpDir);
    assert.equal(analyzeCode, 1);

    const checkCode = await cmdCheck(tmpDir);
    assert.equal(checkCode, 1);

    await cmdPlan(tmpDir);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
