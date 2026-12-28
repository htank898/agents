#!/usr/bin/env node
// MIT License. Copyright (c) 2026 Harrison Tankersley. https://guide.tankersley.ai/LICENSE.txt
//
// A hook for coding agents. After the agent edits a front end file, this reads the
// file and tells the agent about filler it left behind: placeholder text, links that
// go nowhere, and pictures from placeholder services. It needs Node 18 or later and
// nothing else.
//
//   node unfinished-work.mjs --agent claude|codex|gemini|cursor|copilot
//   node unfinished-work.mjs path/to/file.html             run it by hand on a file
//
// Claude Code, in .claude/settings.json:
//   { "hooks": { "PostToolUse": [ { "matcher": "Edit|Write|MultiEdit",
//       "hooks": [ { "type": "command", "command": "node .claude/hooks/unfinished-work.mjs" } ] } ] } }
const TITLE = 'Unfinished work';
const ADVICE = 'Write the real text, point each link at a real address or remove it, and use a real picture or leave the space out. If the content has to come from the person, ask them for it instead of inventing filler.';

function check(text, ext) {
  const out = [];
  const each = (re, why) => { for (const m of text.matchAll(re)) out.push([m.index, why]); };
  each(/lorem ipsum|dolor sit amet/gi, 'placeholder text.');
  each(/\b(your (company|brand|name|logo|tagline|headline) here|company name|acme (inc|corp)|john doe|jane doe|example@example\.com|123[- ]456[- ]7890)\b/gi, 'stand-in content.');
  if (ext !== '.css' && ext !== '.scss') {
    each(/\bhref\s*=\s*(["'])\s*(#|javascript:\s*(void\(0\))?;?)?\s*\1/gi, 'link that goes nowhere.');
    each(/\b(TODO|FIXME|XXX)\b:?/g, 'note to self left in the page.');
  }
  each(/https?:\/\/(via\.placeholder\.com|placehold\.co|placeholder\.com|placekitten\.com|picsum\.photos|dummyimage\.com|loremflickr\.com|source\.unsplash\.com)[^\s"')]*/gi, 'picture from a placeholder service.');
  return out;
}

import { readFileSync, existsSync } from 'node:fs';
import { isAbsolute, resolve, extname } from 'node:path';

const agent = (process.argv[process.argv.indexOf('--agent') + 1] || 'claude').toLowerCase();
const FRONT = new Set(['.html', '.htm', '.css', '.scss', '.jsx', '.tsx', '.vue', '.svelte', '.astro']);

function readStdin() {
  return new Promise((done) => {
    if (process.stdin.isTTY) return done('');
    let data = '';
    process.stdin.setEncoding('utf8');
    process.stdin.on('data', (c) => { data += c; });
    process.stdin.on('end', () => done(data));
    process.stdin.on('error', () => done(data));
    setTimeout(() => done(data), 3000);
  });
}

// Each agent shapes its tool call differently, so look for file paths wherever they are.
function pathsFrom(value, cwd, out = new Set(), key = '') {
  if (typeof value === 'string') {
    if (/\*\*\* (?:Add|Update) File: /.test(value)) {          // a patch: the paths are in its header lines
      for (const m of value.matchAll(/^\*\*\* (?:Add|Update) File: (.+)$/gm)) out.add(resolve(cwd, m[1].trim()));
    } else if (/^(file_?path|path|file|filename|target_?file|absolute_?path)$/i.test(key) && value.length < 1024 && !value.includes('\n')) {
      out.add(isAbsolute(value) ? value : resolve(cwd, value));
    }
  } else if (Array.isArray(value)) {
    for (const v of value) pathsFrom(v, cwd, out, key);
  } else if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) pathsFrom(v, cwd, out, k);
  }
  return out;
}

function tell(message) {
  if (agent === 'codex') console.log(JSON.stringify({ decision: 'block', reason: message }));
  else if (agent === 'gemini') console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: 'AfterTool', additionalContext: message } }));
  else if (agent === 'cursor') console.log(JSON.stringify({ additional_context: message }));
  else if (agent === 'copilot') console.log(JSON.stringify({ additionalContext: message }));
  else { console.error(message); process.exit(2); }   // Claude Code: exit code 2 hands standard error to the agent
  process.exit(0);
}

try {
  let input = {};
  try { input = JSON.parse((await readStdin()) || '{}'); } catch { /* no input */ }
  const cwd = typeof input.cwd === 'string' && existsSync(input.cwd) ? input.cwd : process.cwd();
  const paths = [...pathsFrom(input.tool_input ?? input.toolArgs ?? input.tool_args ?? input, cwd), ...process.argv.slice(2).filter((a) => !a.startsWith('--') && a !== agent).map((a) => resolve(cwd, a))];
  const found = [];
  for (const file of new Set(paths)) {
    if (!FRONT.has(extname(file).toLowerCase()) || !existsSync(file)) continue;
    const text = readFileSync(file, 'utf8');
    const lineOf = (index) => text.slice(0, index).split('\n').length;
    const lines = text.split('\n');
    for (const [index, why] of check(text, extname(file).toLowerCase())) {
      const line = lineOf(index);
      if (/hook-ignore:/.test(lines[line - 1] || '')) continue;
      found.push(`${file}:${line}  ${why}`);
    }
  }
  if (!found.length) process.exit(0);
  tell(`${TITLE}: ${found.length} thing${found.length === 1 ? '' : 's'} to fix in the file you just changed.\n\n${found.slice(0, 20).join('\n')}${found.length > 20 ? `\n...and ${found.length - 20} more` : ''}\n\n${ADVICE} A deliberate exception needs a comment on that line that says "hook-ignore:" and the reason.`);
} catch (error) {
  console.error(`hook skipped: ${error?.message || error}`);   // never stop the agent because the hook itself failed
  process.exit(0);
}
