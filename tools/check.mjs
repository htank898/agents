#!/usr/bin/env node
// Checks that agents.json, the marketplace file and each plugin agree, so a program that lists
// agents from agents.json never offers one that will not load. Exits 1 on any mismatch.
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const json = (path) => JSON.parse(readFileSync(join(root, path), 'utf8'));
const problems = [];
const index = json('agents.json');
const market = json('.claude-plugin/marketplace.json');
const allowed = new Set(market.allowCrossMarketplaceDependenciesOn || []);

if (index.marketplace !== market.name) problems.push(`agents.json names marketplace "${index.marketplace}", marketplace.json is "${market.name}"`);
const listed = new Set(index.agents.map((a) => a.plugin));
for (const entry of market.plugins) if (!listed.has(entry.name)) problems.push(`${entry.name} is in marketplace.json but not in agents.json`);

for (const agent of index.agents) {
  const where = `agents.json "${agent.id}"`;
  const entry = market.plugins.find((p) => p.name === agent.plugin);
  if (!entry) { problems.push(`${where}: plugin ${agent.plugin} is not in marketplace.json`); continue; }
  if (entry.source !== `./${agent.path}`) problems.push(`${where}: path ${agent.path} does not match source ${entry.source}`);
  const manifest = json(`${agent.path}/.claude-plugin/plugin.json`);
  if (manifest.name !== agent.plugin) problems.push(`${where}: plugin.json is named ${manifest.name}`);
  const [plugin, name] = agent.agent.split(':');
  if (plugin !== agent.plugin || !existsSync(join(root, agent.path, 'agents', `${name}.md`))) problems.push(`${where}: no agent file for ${agent.agent}`);
  const declared = (manifest.dependencies || []).map((d) => (typeof d === 'string' ? d : `${d.name}@${d.marketplace || market.name}`)).sort();
  const indexed = agent.plugins.map((p) => `${p.name}@${p.marketplace}`).sort();
  if (declared.join() !== indexed.join()) problems.push(`${where}: plugins [${indexed}] differ from plugin.json dependencies [${declared}]`);
  for (const p of agent.plugins) if (p.marketplace !== market.name && !allowed.has(p.marketplace)) problems.push(`${where}: ${p.marketplace} is not in allowCrossMarketplaceDependenciesOn`);
}

console.log(problems.length ? problems.join('\n') : `ok: ${index.agents.length} agents`);
process.exit(problems.length ? 1 : 0);
