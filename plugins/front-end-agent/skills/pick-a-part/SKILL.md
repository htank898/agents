---
name: pick-a-part
description: Let the person choose the interface parts. Use during front end work, before building or upgrading any visible piece of a page or app (navigation, menus, forms, lists, cards, loading, messages, a hero, effects) when more than one kind of part would do the job and they have not said which they want.
---

# Pick a part

Front end work is full of choices that are a matter of taste: tabs or an accordion, a drawer or a dialog. Do not settle those silently. Stop at the choice, show the person a few parts that would work, and build the one they pick.

## When to ask, and when not to
Ask when two or more parts would do the job well and the page would look or feel different depending on which.

Do not ask when:
- they already named the part, or the project already uses one for this job (use that one)
- only one part really fits, or the difference would not be noticed
- they told you to decide, or nobody is there to answer. Then pick the best fit, build it, and say in one line what you picked and what else would have worked.

Look at the whole request first and gather the choices, so you ask once with everything in it. Three choices is plenty for one go. Decide the small ones yourself.

## How
1. **Get the list.** Fetch `https://guide.tankersley.ai/parts.json` as raw JSON (with curl, not a tool that summarizes pages). `choices` lists common needs and the parts that suit each. `parts` has every part: `id`, `name`, `also_called`, `what`, `use_when`, `skip_when`, `prompt`, `url` and `examples`. It is long, so filter it down to the parts you need. If you cannot reach it, offer parts from your own knowledge and leave out the links.
2. **Shortlist two to four.** Start from the closest `choices` entry, then drop any part whose `skip_when` describes this page. Put the one you would choose first.
3. **Show them.** Every option can be seen moving, side by side, at one address: `https://guide.tankersley.ai/interface/?pick=` followed by the ids with commas between, such as `?pick=tabs,accordion,segmented-control`. If you have a browser the person can see, open it there. Give them the link either way.
4. **Ask, then wait.** Use your question tool if you have one, and a numbered list in the chat if not. For each option give the name, what it would look like on this page in a few words, and the catch. Say which you would pick and why, in one line. Do not build that piece until they answer. Work that does not depend on the answer can carry on.
5. **Build what they picked.** Follow the part's `prompt`, fitted to the page. If `examples` has a file, fetch it and start from how it behaves, but use the project's own colors, type and components. If an example has `htmlInCanvas`, that is the same asset with an animated version: build the plain one, then offer the animation as an extra. If they ask for something that is not on the list, build that instead.
6. **Keep to it.** Use the same part for the same job on the rest of the site without asking again.

## What the question looks like

> The settings page has three groups. How should people move between them?
> See them side by side: https://guide.tankersley.ai/interface/?pick=tabs,sidebar,accordion
>
> 1. **Tabs** (my pick): one row on top, one group showing. Gets cramped past five groups.
> 2. **Sidebar**: groups down the left. Room to grow, but takes width.
> 3. **Accordion**: all groups on one page, each opens in place. Easy to scan, more clicking.
