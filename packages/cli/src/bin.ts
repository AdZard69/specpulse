#!/usr/bin/env node
import { cmdAnalyze, cmdCheck, cmdInit, cmdPlan, cmdSync, startStudioServer } from './commands.js';

const args = process.argv.slice(2);
const command = args[0] ?? 'help';
const workingTree = args.includes('--working-tree');
const jsonOut = args.includes('--json');

function readPort(defaultPort: number): number {
  const eq = args.find((a) => a.startsWith('--port='));
  if (eq) return Number(eq.split('=')[1]) || defaultPort;
  const idx = args.indexOf('--port');
  if (idx !== -1 && args[idx + 1]) return Number(args[idx + 1]) || defaultPort;
  return defaultPort;
}

const port = readPort(4318);
const skipValues = new Set([String(port)]);
const targetDir = args.find((a, i) => i > 0 && !a.startsWith('--') && !(args[i - 1] === '--port' && skipValues.has(a))) ?? process.cwd();

async function main() {
  switch (command) {
    case 'init':
      await cmdInit(targetDir);
      break;
    case 'analyze':
      await cmdAnalyze(targetDir, { workingTree, json: jsonOut });
      break;
    case 'plan':
      await cmdPlan(targetDir, { json: jsonOut });
      break;
    case 'check': {
      const code = await cmdCheck(targetDir, { json: jsonOut });
      process.exit(code);
    }
    case 'watch':
      await cmdAnalyze(targetDir, { workingTree: true });
      startStudioServer(targetDir, port, true);
      break;
    case 'ui':
      startStudioServer(targetDir, port, false);
      break;
    case 'sync':
      cmdSync(targetDir);
      break;
    default:
      console.log('Usage: specpulse <init|analyze|plan|check|watch|ui|sync> [repoRoot] [--working-tree] [--port <num>] [--json]');
  }
}

main().catch((err) => {
  console.error('[SpecPulse Error]', err);
  process.exit(1);
});
