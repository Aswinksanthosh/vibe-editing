# project-manager

A guide and template for starting a new project with any AI (Claude, Gemini, others), plus a board page that shows all your projects. It keeps your rules in one place, so you never copy rules between chats.

## How to use it

1. Open a new chat in any AI tool.
2. Send this repository's URL and one line, for example: *"Start a new project using this repo: <URL>"*.
3. The AI reads `AGENTS.md`, asks you questions in short rounds, writes a one-page **project brief**, and waits for your "yes".
4. It gives you a repository **name**. You create the repository on GitHub, then tell the AI.
5. The AI builds the folder from the templates, makes a tiny first version, runs the checks, and pushes to `main`.

To bring an **older project** up to standard, send the project's URL and say: *"Bring this up to standard using <this repo's URL>"*.

## What is in here

| Folder or file | What it is |
|---|---|
| `AGENTS.md` | The rules, short, for any AI. `CLAUDE.md` and `GEMINI.md` point to it. |
| `interview/` | The flow, the question rounds and the brief template |
| `playbooks/` | One short guide per project type (static site, Node tool, Python tool, notes/guide) |
| `templates/` | Files copied into every new project (README, context.md, HEALTH-CHECK, licence, ...) |
| `checklists/` | Before the first push, definition of done, bring an old project up to standard |
| `vault/` | How the AI asks for private facts, and what goes in your private vault repository |
| `board/` | Builds a private projects board page from your vault list (`board/README.md`) |
| `scripts/check-starter.mjs` | A self-check for this repo (`node scripts/check-starter.mjs`) |

## Privacy

This repository is public and holds **no personal data**. Private facts live in your private vault repository, and the AI only asks you for them or reads them there. The board page is built from the vault's list on your own laptop, shown only over your private network, and never committed here.

## Licence

PolyForm Shield 1.0.0. See `LICENSE`.
