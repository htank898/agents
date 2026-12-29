#!/usr/bin/env node
// Writes each Claude Code agent from its instructions, so the text is kept in one place.
// agents/<id>/instructions.md is the source. The agent file in the plugin keeps its own settings
// (the lines between the --- marks) and gets everything below them from the instructions.
//
//   node tools/build-agents.mjs            write them
//   node tools/build-agents.mjs --check    exit 1 if any is out of date
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const check = process.argv.includes('--check');
let stale = 0;
for (const agent of JSON.parse(readFileSync(join(root, 'agents.json'), 'utf8')).agents) {
  const target = join(agent.path, 'agents', `${agent.agent.split(':')[1]}.md`);
  const current = readFileSync(join(root, target), 'utf8');
  const settings = current.match(/^---\n[\s\S]*?\n---\n/);
  if (!settings) throw new Error(`${target} has no settings between --- marks`);
  const wanted = `${settings[0]}\n${readFileSync(join(root, 'agents', agent.id, 'instructions.md'), 'utf8')}`;
  if (wanted === current) continue;
  stale += 1;
  if (check) { console.log(`out of date: ${target}`); continue; }
  writeFileSync(join(root, target), wanted);
  console.log(`updated ${target}`);
}
if (!stale) console.log('up to date');
process.exit(check && stale ? 1 : 0);
