#!/usr/bin/env node
import { cmdAnalyze, cmdCheck, cmdInit, cmdPlan, cmdSync, startStudioServer } from './commands.js';

const args = process.argv.slice(2);
const command = args[0] ?? 'help';
const targetDir = args.find((a) => !a.startsWith('--') && a !== command) ?? process.cwd();
const workingTree = args.includes('--working-tree');

async function main() {
  switch (command) {
    case 'init':
      await cmdInit(targetDir);
      break;
    case 'analyze':
      await cmdAnalyze(targetDir, { workingTree });
      break;
    case 'plan':
      await cmdPlan(targetDir);
      break;
    case 'check': {
      const code = await cmdCheck(targetDir);
      process.exit(code);
    }
    case 'watch':
      await cmdAnalyze(targetDir, { workingTree: true });
      startStudioServer(targetDir, 4318, true);
      break;
    case 'ui':
      startStudioServer(targetDir, 4318, false);
      break;
    case 'sync':
      cmdSync(targetDir);
      break;
    default:
      console.log('Usage: specpulse <init|analyze|plan|check|watch|ui|sync> [repoRoot] [--working-tree]');
  }
}

main().catch((err) => {
  console.error('[SpecPulse Error]', err);
  process.exit(1);
});
