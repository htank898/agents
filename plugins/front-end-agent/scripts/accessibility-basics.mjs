#!/usr/bin/env node
// MIT License. Copyright (c) 2026 Harrison Tankersley. https://guide.tankersley.ai/LICENSE.txt
//
// A hook for coding agents. After the agent edits a front end file, this reads the
// file and tells the agent about accessibility mistakes a script can see for certain,
// so it fixes them before moving on. It needs Node 18 or later and nothing else.
//
//   node accessibility-basics.mjs --agent claude|codex|gemini|cursor|copilot
//   node accessibility-basics.mjs path/to/file.html        run it by hand on a file
//
// Claude Code, in .claude/settings.json:
//   { "hooks": { "PostToolUse": [ { "matcher": "Edit|Write|MultiEdit",
//       "hooks": [ { "type": "command", "command": "node .claude/hooks/accessibility-basics.mjs" } ] } ] } }
//
// It catches only what is certain. Passing it does not make a page accessible.
const TITLE = 'Accessibility basics';
const ADVICE = 'Use a real button or link for anything clickable, give every picture an alt (empty for decoration), and never remove the focus outline without drawing another.';

function check(text, ext) {
  const out = [];
  const each = (re, why, test = () => true) => { for (const m of text.matchAll(re)) if (test(m)) out.push([m.index, why]); };
  if (ext !== '.css' && ext !== '.scss') {
    each(/<img\b[^>]*>/gi, 'picture with no alt. Describe it, or use alt="" if it is decoration.', (m) => !/\balt\s*=/i.test(m[0]) && !/\{\s*\.\.\./.test(m[0]));
    each(/<(div|span|li|td|p|img)\b[^>]*\bon-?click\b[^>]*>/gi, 'click handler on an element that is not a button or link. Keyboards and screen readers cannot use it.', (m) => !/\brole\s*=\s*["'{]?\s*["']?(button|link|tab|menuitem|option|checkbox|switch)/i.test(m[0]));
    each(/<a\b(?![^>]*\bhref\b)[^>]*\bon-?click\b[^>]*>/gi, 'link with a click handler and no href. If it does something, make it a button.');
    each(/\btabindex\s*=\s*["'{]?\s*["']?[1-9]/gi, 'positive tabindex. It breaks the order people tab through. Use 0 and put the element where it belongs.');
    each(/<meta\b[^>]*name\s*=\s*["']viewport["'][^>]*>/gi, 'viewport that blocks zooming. Remove user-scalable=no and maximum-scale=1.', (m) => /user-scalable\s*=\s*(no|0)|maximum-scale\s*=\s*1(\.0)?\b/i.test(m[0]));
    each(/<html\b[^>]*>/gi, 'html element with no lang attribute.', (m) => ext.startsWith('.htm') && !/\blang\s*=/i.test(m[0]));
    each(/<(button|a)\b([^>]*)>\s*(<(svg|img|i|span)\b[^>]*(\/>|>\s*<\/\4>))?\s*<\/\1>/gi, 'button or link with no text. Add visible text or an aria-label.', (m) => !/aria-label|aria-labelledby|title\s*=/i.test(m[2]) && !/\balt\s*=\s*["'][^"']/i.test(m[3] || ''));
  }
  // outline removed with nothing put back anywhere in the same file
  if (!/:focus-visible|:focus\b[^{]*\{[^}]*(outline|box-shadow|border)/i.test(text.replace(/outline\s*:\s*(none|0)\b/gi, ''))) {
    each(/outline\s*:\s*(none|0)\b/gi, 'focus outline removed and nothing drawn in its place. Add a :focus-visible style.');
  }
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
