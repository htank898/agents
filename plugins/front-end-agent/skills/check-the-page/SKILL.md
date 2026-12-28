---
name: check-the-page
description: Look at a web page in a real browser before saying front end work is done. Use after creating or changing any page, component, style sheet or layout, and whenever the person says something looks wrong, is cut off, overlaps or does not work on a phone.
---

# Check the page

Code that reads correctly can still look wrong. Before you report front end work as finished, open the page and look at it. Do not describe how it "should" look from the code.

## Steps
1. Serve the page the way the project serves it. For plain files, a static server from the project folder is enough.
2. Open it in a headless browser at two sizes: 1280 by 900 and 390 by 844.
3. At each size, collect:
   - a full page screenshot, and look at it;
   - sideways overflow: `document.documentElement.scrollWidth - window.innerWidth` must be 0;
   - errors from the console and failed requests (anything 400 or above);
   - any text that is clipped, overlapping or smaller than 12 pixels.
4. Use what you changed. Click the button, open the menu, submit the form with good and bad input, press Tab through it and confirm focus is visible and in a sensible order, press Escape where something opens.
5. If the page moves, check it once with reduced motion turned on.
6. Fix what you find and run the same checks again. Re-run only the check that failed while you fix it.

## A script to start from
With Playwright installed (`npm i -D playwright`), this covers step 3:

```js
import { chromium } from 'playwright';
const url = process.argv[2];
const browser = await chromium.launch();
for (const [width, height] of [[1280, 900], [390, 844]]) {
  const page = await browser.newPage({ viewport: { width, height } });
  const problems = [];
  page.on('pageerror', (e) => problems.push(`error: ${e.message}`));
  page.on('console', (m) => m.type() === 'error' && problems.push(`console: ${m.text()}`));
  page.on('response', (r) => r.status() >= 400 && problems.push(`${r.status()} ${r.url()}`));
  await page.goto(url, { waitUntil: 'networkidle' });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  if (overflow > 0) problems.push(`sideways overflow of ${overflow}px`);
  await page.screenshot({ path: `check-${width}.png`, fullPage: true });
  console.log(width, problems.length ? problems.join('\n  ') : 'clean');
}
await browser.close();
```

## What to tell the person
Say what you checked and what you did not. "Looked at it at desktop and phone width, no overflow, no console errors, menu opens and closes with the keyboard. Did not test in Safari." If you could not open a browser, say that plainly instead of implying you looked.
