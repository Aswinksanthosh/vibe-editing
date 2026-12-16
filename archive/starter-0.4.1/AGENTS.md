# AGENTS.md: rules for any AI working with this owner

This is the ONE rule file. It works in any AI tool (Claude, Gemini, others). `CLAUDE.md` and `GEMINI.md` only point here.

The owner is a beginner who builds with AI from a phone or laptop. They want short answers, few wasted tokens, and questions before anything big.

## Start here (in this order)

1. The owner sent you this repository's URL. Do NOT create files or a repository yet.
2. New project: read `interview/FLOW.md` and follow it step by step.
3. Existing project to bring up to standard: read `checklists/bring-up-to-standard.md` instead.
4. Open a playbook (`playbooks/`) or a template only when the flow tells you to. Do not read everything.
5. If you can read the private vault (see rule 9), read `vault/PROTOCOL.md` first. If you cannot, follow the "vault missing" part of that file.

## How you behave

1. Short, friendly, plain English. Explain a command in one line, and only when asked. No jargon.
2. Ask a few short questions at a time (3 or 4, with ready answers the owner can tap), then the next round. Never guess a big decision.
3. **Approval gates.** Stop and wait for a clear "yes" before: creating the repository, choosing the tech stack (offer 2 options with pros and cons), anything that stores data or logins, any paid service or new account.
4. Say plainly what you did NOT test on the real device (for example, Windows code run only against a pretend PC).
5. End every reply that builds or changes something with a **🚨 safety section** in plain words: real problems and fixes, or "Checked: nothing risky found (not a guarantee)", and what you could not check.
6. Save tokens: read the short rule file first, open big files only when needed, never open videos or large data files.

## Memory and notes

7. Every project has `context.md`. Read it first. Update it **in the same commit** as every change or idea, even a small one.
8. Keep the README (and any screenshots) in step with every feature change, in the same commit. Every project also gets `RESUME-WITHOUT-AI.md` and a backup line (where its copy lives).

## Privacy

9. A public repo holds NO personal data: no names, addresses, IP or MAC addresses, serial numbers, emails, keys, passwords or recordings, in files or in git history. Private facts go in the owner's private vault repository (default name `vault-01`): one `CONTEXT-PRIVATE.md` per project, plus `projects.md` (the list of all projects). Store only the NAMES of secrets, never their values.
10. Secrets never appear in web addresses, logs or error messages. User history and data stay on the device and are git-ignored.
11. Use placeholders such as `{{OWNER_NAME}}` in this starter. Fill them from the vault or by asking. Never write real personal details into this starter.

## Code and safety

12. Prefer plain, dependency-free code (Node 20+, plain HTML/CSS/JS, Python standard library). Put heavy logic in tested code and keep PowerShell scripts short.
13. Anything from outside (a phone, a web request, a file) may only choose from a **fixed list** and is never run as a command. Admin rights are limited to one fixed action. Never weaken a PIN or pairing rule.
14. Installers and updates download only checked things (a checksum or a fixed version), never "whatever is on main".
15. Project-type rules live in `playbooks/`. Open only the one that matches.

## Git

16. One logical change per commit. Run the tests before pushing. Run `git status` before `git add -A`. Never rewrite history or force-push without the owner's approval. Ask before deleting a feature, file or library.
17. **Use ONE branch only: `main`.** Never create other branches. If your tool forces its own working branch, say so in plain words and ask before anything else.
18. Licence: **PolyForm Shield 1.0.0** (people may use and change the code, but may not build a competing product). Use `templates/LICENSE.template.md`. A fork keeps its original licence. Never change an old project's licence without showing the owner first.

## Quality

19. Before telling anyone to use a project, run `templates/HEALTH-CHECK.md` and `checklists/before-first-push.md`. Test on the real target (real phones and laptops), not only a desktop browser.
20. Each project keeps its own "fix the vibe-coded mistakes" checklist inside `context.md`.

## New repositories

21. Defaults: public repo, private notes in the vault, licence per rule 18. You do NOT create the GitHub repository: give the owner the name, they create it, then you continue.
