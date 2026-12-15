# Changelog

## 0.4.1
- Frozen: the rules and templates moved to the Vibe Hub repository (`AGENTS.md` and the `playbook/` folder). This repository only keeps a pointer.

## 0.4.0
- The projects board moved into the owner's Vibe Hub (`src/board.mjs` in vibe-hub): it is built live from the vault and each project's `context.md`. `board/`, `Build-Board.cmd` and the board checks are removed from this repo, which is again only rules, templates, checklists and the interview.

## 0.3.0
- Board: the builder now writes `board/out/index.html` (the file the Hub serves). New `board/Build-Board.cmd` (one click, ASCII, CRLF). `.gitattributes` keeps `*.cmd` line ends as written.
- The Hub (vibe-hub) can now show the board over Tailscale: Code, Services, Open Projects board. See `board/README.md`.
- Self-check also requires every `.cmd` file to be ASCII with CRLF line ends.

## 0.2.0
- Renamed the repository from `project-starter` to `project-manager`.
- New `board/`: builds one self-contained, private projects board page (Idea, Building, Working, Parked) from the vault's `projects.md` and each project's `context.md`. Sample data and tests included. The built page is git-ignored.
- Self-check now requires the board files and that `board/out/` stays git-ignored; CI also runs the board tests.

## 0.1.0
- First version: rules (`AGENTS.md`), interview flow with approval gates, four project-type playbooks, templates, checklists, vault protocol, self-check script.
- Defaults: public repo with private files in the vault, licence PolyForm Shield 1.0.0, one branch only (`main`).
