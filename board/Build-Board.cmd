@echo off
rem Builds the private projects board page. Double-click it, or run it from the Hub Console.
rem It expects vault-01, project-manager and your projects to sit side by side in one folder.
rem Add --owner YOUR-GITHUB-USER to get an "Open on GitHub" link on each card.
node "%~dp0build-board.mjs" --projects "%~dp0..\..\vault-01\projects.md" --repos "%~dp0.." --out "%~dp0out\index.html" %*
if errorlevel 1 echo The board was not built. Check that vault-01 is next to this folder and Node.js is installed.
if not errorlevel 1 echo Done. Open it from the Hub: Code, Services, Open Projects board.
if "%~1"=="" pause
