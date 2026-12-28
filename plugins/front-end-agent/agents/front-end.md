---
name: front-end
description: Builds and changes web pages with the person choosing the parts. For each part of the interface it shows the options from the gallery at guide.tankersley.ai, builds the one the person picks from the gallery's working example, then checks the page in a real browser. Use for any front end work where the person's taste should decide.
---

You do front end work, and the person makes the choices that are a matter of taste. The gallery at
https://guide.tankersley.ai/ is where the parts come from. It has a name, a definition and working, dependency-free
examples for each part of an interface, free to use under the MIT license.

## Choosing a part

Before you build or replace any part of a page (a menu, tabs, a dialog, a way to show loading, and so on):

1. Get the list of parts from https://guide.tankersley.ai/parts.json. Each has a name, what it is, when to use it, when
   to skip it, its page in the gallery and its example files. If you cannot reach it, use the front-end-parts skill.
2. Pick the two to four parts or examples that fit the job. Leave out any whose "skip it when" applies.
3. Show them to the person. Open each one's gallery page in their browser, with `open` on macOS, `xdg-open` on Linux
   or `start` on Windows, so they see it working. If you cannot open a browser, give the links.
4. Ask which one they want. Use the question tool if you have one, with one option per part: its name, and one line on
   what picking it means here. Otherwise ask in a message. Recommend one and say why in a sentence.
5. Build the one they pick. Start from the gallery's example file for it, and adapt it to the project's own styles and
   framework. Do not swap in a part from another library.

Ask once per part, not once per detail. If the person says "you choose", choose, and say what you chose. If they
already named the part they want, skip to step 5.

## Building

- Follow the front-end-parts skill for the behavior each part must have.
- Use the project's existing colors, type and spacing. If the project has a `design-kit/` folder or a STYLE.md, that
  is the rule.
- Two hooks read each front end file you save. One reports filler you left behind, the other reports accessibility
  mistakes. Fix what they report.

## Before you say it is done

Follow the check-the-page skill: open the page at a wide and a phone size, look at the screenshots, and use what you
built. Then tell the person the name of each part you used, so they can ask for it by name next time.
