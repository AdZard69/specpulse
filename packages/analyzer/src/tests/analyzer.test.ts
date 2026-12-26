import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { analyzeCommitHistory, analyzeRepository, listGitHistory } from '../index.js';

test('analyzer extracts JS ESM OOP patterns, Prisma models, SP-01/SP-04/SP-05 violations, and refactor slices', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'specpulse-analyzer-'));
  try {
    fs.mkdirSync(path.join(tmpDir, 'prisma'), { recursive: true });
    fs.mkdirSync(path.join(tmpDir, 'src/modules/payments'), { recursive: true });

    fs.writeFileSync(
      path.join(tmpDir, 'package.json'),
      JSON.stringify({ name: 'sample-api', type: 'module', dependencies: { express: '^4.21.0', '@prisma/client': '^7.0.0' } })
    );

    fs.writeFileSync(
      path.join(tmpDir, 'prisma/schema.prisma'),
      `
enum OrderStatus {
  PENDING
  PAID
  FAILED
}

model PaymentOrder {
  id String @id
  status OrderStatus
  user User @relation(fields: [userId], references: [id])
  userId String
  @@index([status])
}

model User {
  id String @id
  orders PaymentOrder[]
}
`
    );

    fs.writeFileSync(
      path.join(tmpDir, 'src/modules/payments/gateway.js'),
      `
export class BaseGateway {
  async charge(amount) { throw new Error('not implemented'); }
}

export class CardGateway extends BaseGateway {
  async charge(amount) { return { ok: true, amount }; }
}

export class GatewayFactory {
  static create(type) {
    switch (type) {
      case 'card': return new CardGateway();
      default: return new BaseGateway();
    }
  }
}
`
    );

    // Messy route file hitting prisma directly + N+1 loop + unguarded POST
    fs.writeFileSync(
      path.join(tmpDir, 'src/modules/payments/payment.routes.js'),
      `
import { Router } from 'express';
import { GatewayFactory } from './gateway.js';
const router = Router();
router.post('/batch-pay', async (req, res) => {
  const gw = GatewayFactory.create('card');
  for (const id of req.body.ids) {
    await prisma.paymentOrder.findUnique({ where: { id } });
  }
  const all = await prisma.paymentOrder.findMany({});
  res.json({ all, gw });
});
export default router;
`
    );

    const snapshot = await analyzeRepository(tmpDir, { workingTree: true });

    assert.equal(snapshot.dataModels.length, 2);
    assert.equal(snapshot.states[0].entityName, 'OrderStatus');
    assert.ok(snapshot.classes.some((c) => c.name === 'GatewayFactory' && c.patternTag === 'Factory'));
    assert.ok(snapshot.classRelations.some((r) => r.kind === 'extends'));
    assert.ok(snapshot.sequences.some((s) => s.entrypoint.includes('POST /payments/batch-pay')));
    assert.ok(snapshot.findings.some((f) => f.ruleId === 'SP-01'));
    assert.ok(snapshot.findings.some((f) => f.ruleId === 'SP-03'));
    assert.ok(snapshot.findings.some((f) => f.ruleId === 'SP-04'));
    assert.ok(snapshot.refactorSlices.length >= 1);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('analyzer extracts NestJS DI edges, decorator sequences, and monorepo parent schema.prisma', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'specpulse-nest-'));
  try {
    const apiDir = path.join(tmpDir, 'apps', 'api');
    fs.mkdirSync(path.join(tmpDir, 'packages', 'prisma'), { recursive: true });
    fs.mkdirSync(path.join(apiDir, 'src', 'modules', 'bookings'), { recursive: true });
    fs.writeFileSync(path.join(apiDir, 'package.json'), JSON.stringify({ name: 'nest-api', dependencies: { '@nestjs/bull': '^10.0.0' } }));
    fs.writeFileSync(path.join(tmpDir, 'packages', 'prisma', 'schema.prisma'), 'model Booking {\n  id String @id\n}\n');
    fs.writeFileSync(path.join(apiDir, 'src', 'modules', 'bookings', 'bookings.service.ts'), 'export class BookingsService {\n  async list() { return []; }\n}\n');
    fs.writeFileSync(
      path.join(apiDir, 'src', 'modules', 'bookings', 'bookings.controller.ts'),
      `import { BookingsService } from '@/modules/bookings/bookings.service';\n@Controller('/v2/bookings')\n@UseGuards(ApiAuthGuard)\nexport class BookingsController {\n  constructor(private readonly bookingsService: BookingsService) {}\n  @Get('/')\n  async findAll() { return this.bookingsService.list(); }\n}\n`
    );

    const snapshot = await analyzeRepository(apiDir, { workingTree: true });
    assert.equal(snapshot.dataModels.length, 1);
    assert.ok(snapshot.classRelations.some((r) => r.kind === 'injects' && r.label === 'DI'));
    assert.ok(snapshot.sequences.some((s) => s.entrypoint === 'GET /v2/bookings'));
    assert.ok(snapshot.nodes.some((n) => n.id === 'infra:queue'));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('analyzer backfills multi-commit Git history and resolves dotted GitHub repository URLs', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'specpulse-hist-'));
  try {
    const git = (args: string[]) => execFileSync('git', args, { cwd: tmpDir, stdio: 'ignore' });
    git(['init']);
    git(['config', 'user.name', 'Test User']);
    git(['config', 'user.email', 'test@example.com']);
    git(['remote', 'add', 'origin', 'git@github.com:org/my.repo.git']);
    fs.mkdirSync(path.join(tmpDir, 'src'), { recursive: true });

    fs.writeFileSync(path.join(tmpDir, 'src/a.ts'), 'export class AlphaService { ping() { return 1; } }\n');
    git(['add', '.']);
    git(['commit', '-m', 'init alpha']);

    fs.writeFileSync(path.join(tmpDir, 'src/b.ts'), 'export class BetaService { pong() { return 2; } }\n');
    git(['add', '.']);
    git(['commit', '-m', 'add beta']);

    const listing = listGitHistory(tmpDir, 5);
    assert.equal(listing.repoUrl, 'https://github.com/org/my.repo');
    assert.equal(listing.commits.length, 2);

    const snaps = await analyzeCommitHistory(tmpDir, { count: 2 });
    assert.equal(snaps.length, 2);
    assert.equal(snaps[0].summary.moduleCount, 2);
    assert.equal(snaps[1].summary.moduleCount, 1);
    assert.ok(snaps[0].githubUrl?.startsWith('https://github.com/org/my.repo/commit/'));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
