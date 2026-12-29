# agents

Agents for one kind of work each. Each is a Claude Code plugin that holds the agent and names the plugins it relies on, so installing the agent brings its tools with it. The tools stay in their own repositories and are not copied here.

| Agent | Start it with | What it does | Relies on |
| --- | --- | --- | --- |
| Research | `claude --agent research-agent:research` | Maps your documents, sets up your library of accepted sources, then hands the writing to agents whose every claim is checked as a direct quote | [citation-guard](https://github.com/htank898/context-engineering-tools/tree/main/plugins/citation-guard) and [recursive-research](https://github.com/htank898/context-engineering-tools/tree/main/plugins/recursive-research) |
| Front end | `claude --agent front-end-agent:front-end` | Shows you the options for each part of a page from the gallery at [guide.tankersley.ai](https://guide.tankersley.ai/), builds the one you pick, then checks the page in a browser | The gallery's skills and hooks, synced into the plugin |

## Install

Add both marketplaces first. Claude Code only installs an agent's tools from a marketplace you have added yourself.

    /plugin marketplace add htank898/context-engineering-tools
    /plugin marketplace add htank898/agents
    /plugin install research-agent@tankersley-agents
    /plugin install front-end-agent@tankersley-agents

Installing `research-agent` also installs `citation-guard` and `recursive-research`. Their own READMEs say what each needs: Python 3.9 or later, [uv](https://docs.astral.sh/uv/), and a `library/` folder of accepted sources in your project.

## For programs that list agents

[agents.json](agents.json) is the list in a form a program can read: each agent's id, name, purpose, the plugin that holds it, the name to pass to `--agent`, and the plugins it relies on with the repository each comes from. A tool that runs Claude Code can read it to offer the agents as choices, then start the one picked:

    claude -p --agent research-agent:research "your request"

`node tools/check.mjs` fails if agents.json, the marketplace file, the plugins and the `agents/` folders disagree.

## Import an agent into another app

Each folder in `agents/` describes one agent without tying it to Claude Code:

- `agent.json` has its name, what to pick it for, the plugins it uses and what it needs to run.
- `instructions.md` is what the agent is told.

The plugins it names are folders in `plugins/` here, or in the repository that agents.json gives for them. Automatic checks (hooks) and helper agents run in Claude Code only, and the research agent depends on both, so `needs.parts` in its `agent.json` says so. This form is new and may still change.

## How an agent is put together

- `agents/<id>/instructions.md` is the agent's text: what it does and how it works. Edit it here only.
- `plugins/<name>/agents/<agent>.md` is the Claude Code version. `node tools/build-agents.mjs` writes its text from the instructions. The settings at the top of the file are its own.
- `plugins/<name>/.claude-plugin/plugin.json` lists the plugins it relies on under `dependencies`, each with the marketplace it comes from.
- `.claude-plugin/marketplace.json` lists the agents, and names the other marketplaces their tools may come from under `allowCrossMarketplaceDependenciesOn`.

To add an agent, add those files and an entry in agents.json, then run `node tools/build-agents.mjs` and `node tools/check.mjs`.

The front end agent's skills and hooks are written and kept in the gallery. `node tools/sync-front-end.mjs` refreshes the copies here, and `--check` says whether they are out of date. Do not edit them here.

## What has and has not been tested

Checked with Claude Code 2.1.358: both plugins pass `claude plugin validate`, and with both marketplaces added, installing `research-agent` installs its two tools and all four plugins load. The front end hooks were run by hand on a sample file. The agents have not yet been run through a real job in a live session.

## License

MIT. See [LICENSE](LICENSE).
