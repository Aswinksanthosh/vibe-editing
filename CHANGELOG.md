# Changelog

## 0.2.0
- Renamed the repository from `project-starter` to `project-manager`.
- New `board/`: builds one self-contained, private projects board page (Idea, Building, Working, Parked) from the vault's `projects.md` and each project's `context.md`. Sample data and tests included. The built page is git-ignored.
- Self-check now requires the board files and that `board/out/` stays git-ignored; CI also runs the board tests.

## 0.1.0
- First version: rules (`AGENTS.md`), interview flow with approval gates, four project-type playbooks, templates, checklists, vault protocol, self-check script.
- Defaults: public repo with private files in the vault, licence PolyForm Shield 1.0.0, one branch only (`main`).
