---
name: front-end-parts
description: The right name and the required behavior for common parts of a web page (hamburger menu, tabs, accordion, modal dialog, toast, skeleton screen, ticker, scrollytelling). Use before building, changing or reviewing any of these, and whenever the person describes one without naming it.
---

# Front end parts

People often describe a part of a page without knowing what it is called ("the three lines that open the menu", "the little message that pops up and goes away"). Work out which part they mean, say its name once so they learn it, and build it to the behavior below. Each part has a working, dependency-free example at https://guide.tankersley.ai/ that you can read for reference.

## First, pick the right part
- Content hidden behind a button to save room on a small screen: **hamburger menu**. On a wide screen with five links or fewer, show the links instead.
- Several views of the same kind in one place, one visible at a time: **tabs**. If each label leads to a different page, that is navigation and it should be links.
- A list of headings that each open their own text: **accordion**. If people need to read all of it, show all of it.
- Something that must be answered before going on: **modal dialog**. If it can be ignored, it should not be a modal.
- A short confirmation that needs no answer: **toast**. Never put the only copy of an error, or anything the person must act on, in a toast.
- A grey outline of content that is on its way: **skeleton screen**. Under about a third of a second, show nothing; for an unknown wait, use a spinner or a message.
- A line of text that moves sideways without stopping: **ticker**. It must not carry anything the person has to read.
- A story where scrolling changes a picture that stays in place: **scrollytelling**. The text must still make sense with the picture taken away.

## Behavior every one of these must have
- It works with a keyboard alone, and focus is always visible.
- It is announced correctly: use the native element first (`button`, `dialog`, `details`), and add ARIA only for what the native element does not say.
- It respects `prefers-reduced-motion`: movement stops or becomes a plain change.
- It does not cause sideways scrolling at a 390 pixel wide screen.

## Per part
**Hamburger menu.** The trigger is a `button` with `aria-expanded` and `aria-controls`, and a text label or `aria-label` ("Menu"). Escape closes it and returns focus to the button. A click outside closes it.

**Tabs.** `role="tablist"` holding `role="tab"` buttons, each with `aria-selected` and `aria-controls`; panels are `role="tabpanel"`. Left and right arrows move between tabs, Home and End jump to the ends, and only the selected tab is in the Tab order.

**Accordion.** Each heading contains a `button` with `aria-expanded`, or use `details` and `summary`. Decide whether one or many may be open and keep to it.

**Modal dialog.** Use `dialog` with `showModal()`. Focus moves inside on open and returns to the opener on close. Escape closes it. The page behind cannot be reached while it is open. It has a visible title, referenced by `aria-labelledby`.

**Toast.** A container with `role="status"` (or `role="alert"` only for something urgent) that exists in the page before the message is added. It stays at least five seconds, pauses on hover and focus, and several stack instead of replacing each other.

**Skeleton screen.** The blocks match the layout that is coming so nothing jumps. The container has `aria-busy="true"` while loading. The shimmer stops under reduced motion.

**Ticker.** Move it with a CSS transform, not by changing layout. It pauses on hover and focus. Under reduced motion it becomes a still list. Hide the repeated copy from screen readers with `aria-hidden`.

**Scrollytelling.** The picture is `position: sticky`; steps are watched with `IntersectionObserver`, not a scroll listener. Each step is real text in the page. Under reduced motion the picture changes without animation.

## When you finish
Tell the person the name of what you built and one line on when to use it, so they can ask for it by name next time.
