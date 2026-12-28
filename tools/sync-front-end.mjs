#!/usr/bin/env node
// Refreshes the front end agent's skills and hooks from the gallery, which is where they are written
// and kept. Nothing under plugins/front-end-agent/skills or /scripts is edited by hand.
//
//   node tools/sync-front-end.mjs                    from https://guide.tankersley.ai/agent/
//   node tools/sync-front-end.mjs --from <folder>    from a local copy of that folder
//   node tools/sync-front-end.mjs --check            exit 1 if anything here is out of date
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const BASE = 'https://guide.tankersley.ai/agent/';
const FILES = [
  ['pick-a-part.SKILL.md', 'skills/pick-a-part/SKILL.md'],
  ['front-end-parts.SKILL.md', 'skills/front-end-parts/SKILL.md'],
  ['check-the-page.SKILL.md', 'skills/check-the-page/SKILL.md'],
  ['unfinished-work.mjs', 'scripts/unfinished-work.mjs'],
  ['accessibility-basics.mjs', 'scripts/accessibility-basics.mjs'],
];

const args = process.argv.slice(2);
const from = args.includes('--from') ? resolve(args[args.indexOf('--from') + 1]) : null;
const check = args.includes('--check');
const plugin = join(dirname(fileURLToPath(import.meta.url)), '..', 'plugins', 'front-end-agent');

async function get(name) {
  if (from) return readFileSync(join(from, name), 'utf8');
  const response = await fetch(BASE + name);
  if (!response.ok) throw new Error(`${BASE}${name} answered ${response.status}`);
  return response.text();
}

let stale = 0;
for (const [name, target] of FILES) {
  const text = await get(name);
  const path = join(plugin, target);
  const same = existsSync(path) && readFileSync(path, 'utf8') === text;
  if (same) continue;
  stale += 1;
  if (check) { console.log(`out of date: ${target}`); continue; }
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
  console.log(`updated ${target}`);
}
if (!stale) console.log('up to date');
process.exit(check && stale ? 1 : 0);
