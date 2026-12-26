import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  handlePlanRefactorSlice,
  handleProposeContract,
  handleReadArchitectureContext,
  handleVerifyArchitectureDiff
} from '../tools.js';

test('specpulse-mcp tools inspect OOP classes, save contracts, plan slices, and reject SP-01..SP-04 violations', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'specpulse-mcp-'));
  try {
    fs.mkdirSync(path.join(tmpDir, 'src'), { recursive: true });
    fs.writeFileSync(
      path.join(tmpDir, 'src/order.routes.js'),
      `
import { Router } from 'express';
const router = Router();
router.post('/checkout', async (req, res) => {
  const orders = await prisma.order.findMany({});
  res.json(orders);
});
export default router;
`
    );

    const ctx = await handleReadArchitectureContext(tmpDir);
    assert.equal(ctx.summary.moduleCount, 1);

    const contractRes = handleProposeContract(tmpDir, {
      title: 'Add auth + service layer',
      optionPicked: 'A',
      allowedModules: ['orders'],
      plannedClasses: ['OrderService', 'OrderRepository'],
      plannedTables: ['Order'],
      plannedExternalServices: [],
      maxNewFiles: 2,
      maxFileLoc: 300
    });
    assert.equal(contractRes.status, 'CONTRACT_SAVED');

    const slice = await handlePlanRefactorSlice(tmpDir);
    assert.equal(slice.status, 'SLICE_READY');

    const check = await handleVerifyArchitectureDiff(tmpDir);
    assert.equal(check.passed, false);
    assert.ok(check.blockingCount >= 2);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
