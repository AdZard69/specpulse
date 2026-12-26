#!/usr/bin/env node
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { ContractProposalSchema } from '@specpulse/schema';
import {
  handlePlanRefactorSlice,
  handleProposeContract,
  handleReadArchitectureContext,
  handleVerifyArchitectureDiff
} from './tools.js';

const server = new McpServer({
  name: 'specpulse-mcp',
  version: '0.1.0'
});

const jsonText = (data: unknown) => ({
  content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }]
});

server.registerTool(
  'read_architecture_context',
  {
    title: 'Read Architecture Context',
    description: 'Inspect current HLD modules, OOP classes/patterns, Prisma models, and top complexity hotspots before coding.',
    inputSchema: { repoRoot: z.string().default('.') }
  },
  async ({ repoRoot }) => jsonText(await handleReadArchitectureContext(repoRoot))
);

server.registerTool(
  'plan_refactor_slice',
  {
    title: 'Plan Next Refactor Slice',
    description: 'Get the single highest-priority untangling slice (including target UML preview and bloat limits) for incremental refactoring.',
    inputSchema: {
      repoRoot: z.string().default('.'),
      targetId: z.string().optional()
    }
  },
  async ({ repoRoot, targetId }) => jsonText(await handlePlanRefactorSlice(repoRoot, targetId))
);

server.registerTool(
  'propose_contract',
  {
    title: 'Propose Pre-Code Contract',
    description: 'Save an approved pre-code architecture contract and bloat budget into .arch/contract.json.',
    inputSchema: {
      repoRoot: z.string().default('.'),
      proposal: ContractProposalSchema
    }
  },
  async ({ repoRoot, proposal }) => jsonText(handleProposeContract(repoRoot, proposal))
);

server.registerTool(
  'verify_architecture_diff',
  {
    title: 'Verify Architecture Diff',
    description: 'Run SP-01..SP-06 anti-bloat and security/DB fitness checks on the repository before reporting completion.',
    inputSchema: { repoRoot: z.string().default('.') }
  },
  async ({ repoRoot }) => {
    const res = await handleVerifyArchitectureDiff(repoRoot);
    return {
      isError: !res.passed,
      ...jsonText(res)
    };
  }
);

async function run() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

run().catch((err) => {
  console.error('[specpulse-mcp] fatal:', err);
  process.exit(1);
});
