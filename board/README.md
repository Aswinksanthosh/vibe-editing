# Projects board

One page that shows every project as a board: **Idea, Building, Working, Parked**. Each card shows the status, what was done lately, what is next, the licence and the backup place.

The code is public. The **data is private**: it comes from your vault, and the finished page is never stored in this repository.

## Try it with the sample data

```bash
node board/build-board.mjs --projects board/sample/projects.sample.md --repos board/sample/repos --out board/out/index.html
```

Then open `board/out/index.html` in a browser. The sample projects are made up.

## Build the real board (on your laptop)

Clone this repo, your vault and your projects next to each other, then run the builder with your own GitHub user name:

```bash
node board/build-board.mjs --projects ../vault-01/projects.md --repos .. --owner YOUR-GITHUB-USER
```

| Option | Meaning |
|---|---|
| `--projects` | the private list in the vault (a table with a `Project` column) |
| `--repos` | a folder with one clone per project; it reads `<repo>/context.md` for the "Lately" and "Next / open" lines |
| `--owner` | adds an "Open on GitHub" link to each card |
| `--out` | where to write the page (default `board/out/index.html`, which git ignores) |

## Show it on your phone (Tailscale)

1. Keep `vault-01`, `project-manager` and `vibe-hub` side by side in one folder on the laptop.
2. Double-click `board/Build-Board.cmd` (or run it in the Hub Console). Add `--owner YOUR-GITHUB-USER` for GitHub links.
3. In the Hub, open **Code, then Services, then Open Projects board**. The Hub serves the page from `board/out/` and needs your pairing key, like the Diary App.
4. Rebuild after your notes change (use **Pull all** in the Hub first so the vault and projects are current). The Hub only serves the finished file; it never runs this code.

## How a card is filled

- **Column:** the earliest matching word in the Status text decides it (`working`, `live`, `first version`, `old`, `idea`, and so on). To choose by hand, start the status with a tag: `[idea]`, `[building]`, `[working]` or `[parked]`. A status with no known word lands in **Unsorted**.
- **Lately:** the first four bullets under a heading in `context.md` that says recent, lately, changelog, history, work log or "what we did".
- **Next / open:** the first four bullets under a heading that says next, to do, open, pending, problems or ideas.
- **Open items at the top:** the bullets under `## Open items` in `projects.md`.

## Rules for this folder

- The page can hold private notes. Serve it **only over your private network (Tailscale)**. Never publish it, for example on GitHub Pages.
- Never commit `board/out/` or any real list. Only made-up sample data goes in `board/sample/`.
- The page makes no outside requests and has no scripts. Text from your files is escaped before it is shown.
- Run the tests with `node --test board/build-board.test.mjs`.
