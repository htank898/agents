#!/usr/bin/env node
// Checks that agents.json, the marketplace file, each plugin and each agents/<id> folder agree, so a
// program that lists or imports agents never offers one that will not load. Exits 1 on any mismatch.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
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

// The importable form: agents/<id>/agent.json and instructions.md.
const TOOLS = new Set(['file.read', 'file.write', 'file.edit', 'shell', 'search', 'web.search', 'web.fetch', 'subagent']);
const PARTS = new Set(['hooks', 'agents']);
const FIELDS = new Set(['agentFormat', 'name', 'description', 'plugins', 'prefers', 'needs']);
const ids = readdirSync(join(root, 'agents'));
for (const agent of index.agents) if (!ids.includes(agent.id)) problems.push(`agents/${agent.id} is missing`);
for (const id of ids) {
  const where = `agents/${id}`;
  const agent = json(`${where}/agent.json`);
  const listing = index.agents.find((a) => a.id === id);
  if (!listing) problems.push(`${where} is not in agents.json`);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id) || id.length > 40) problems.push(`${where}: not a valid id`);
  if (agent.agentFormat !== 1) problems.push(`${where}: agentFormat must be 1`);
  if (!agent.name || agent.name.length > 40) problems.push(`${where}: name is missing or over 40 characters`);
  if (!agent.description || agent.description.length > 200) problems.push(`${where}: description is missing or over 200 characters`);
  for (const field of Object.keys(agent)) if (!FIELDS.has(field)) problems.push(`${where}: unknown field ${field}`);
  for (const tool of agent.needs?.tools || []) if (!TOOLS.has(tool)) problems.push(`${where}: unknown tool ${tool}`);
  for (const part of agent.needs?.parts || []) if (!PARTS.has(part)) problems.push(`${where}: unknown part ${part}`);
  if (readFileSync(join(root, where, 'instructions.md'), 'utf8').length > 8000) problems.push(`${where}: instructions.md is over 8,000 characters`);
  if (listing && (agent.name !== listing.name || agent.description !== listing.purpose)) problems.push(`${where}: name or description differs from agents.json`);
  // A plugin is a folder here, or comes from a repository that agents.json names for this agent.
  const elsewhere = new Set((listing?.plugins || []).map((p) => p.name));
  for (const name of agent.plugins || []) if (!existsSync(join(root, 'plugins', name)) && !elsewhere.has(name)) problems.push(`${where}: no plugin ${name}`);
}

console.log(problems.length ? problems.join('\n') : `ok: ${index.agents.length} agents`);
process.exit(problems.length ? 1 : 0);
