# TokenLumo 0.6.0

[Русский](README.ru.md) · [MIT license](LICENSE) · [Roadmap](ROADMAP.md) · [Test report](REPORT.md)

**Maintained by Jakevirtus.** TokenLumo is a local command-line assistant for preparing Codex prompts, resuming project decisions and verifying scripted fixes. Its interactive prompts are in Russian.

## Quick start

Install Node.js 22 or later. Extract the archive and open a terminal in the folder containing this README. No npm dependencies, server or API keys are required.

```sh
node --version
node scripts/start.mjs --help
node scripts/start.mjs --lite 2 "Fix the filter"
```

Copy the generated prompt into your coding assistant. The CLI does not call a model. Run `node scripts/start.mjs` for the menu. Choose 1 to plan, 2 to fix code, 3 to adjust layout or 4 to review without edits.

For PyCharm, open the extracted folder and run main.py with Python 3.10+ and Node.js on PATH. See [PyCharm instructions](PYCHARM.md).

## Profiles and local history

Use `--profile balanced` for the default workflow or `--profile max` for extended checks. The `--lite` shortcut selects economy mode. Planning and higher-risk tasks retain full instructions. Full prompts depend on the named skills being available in your target workspace.

For a new project with no saved entries, try the following commands.

```sh
node scripts/memory.mjs save 0 0.6.0 "Search" "Local filter" "Review search"
node scripts/memory.mjs show
node scripts/start.mjs --resume 4
node scripts/memory.mjs history
```

Use the latest record number instead of 0 on subsequent saves. Notes are stored in plain text under .ai-dev-memory in the current directory. Keep secrets out of notes and check the generated prompt before sharing it.

## Checks and fixes

```sh
node scripts/audit.mjs
node scripts/repair.mjs --audit
node --test scripts/start.test.mjs scripts/memory.test.mjs scripts/profiles.test.mjs scripts/repair.test.mjs
```

The audit compares instruction lengths in characters. Actual token use and cost depend on the model session. The repair command regenerates [the audit report](AUDIT.ru.md) if it is out of date. Run `node scripts/repair.mjs --help` for custom scripts. Back up your work and use only trusted scripts. They run with your permissions and changes are not rolled back.

## Project structure

- scripts/*.mjs contains the CLI, prompt profiles, task classification, memory, audit, repair loop and tests developed for TokenLumo.
- skills and agents contain inherited methodology resources. .agents and .codex contain Codex configuration.
- .githooks and the Python and Bash utilities support optional synchronization. These tools have known Windows compatibility issues and are unnecessary for the CLI.
- templates/legacy-publish-skills.yml.example contains a legacy publishing workflow. Do not run it without separate configuration.

See [technical provenance](PROVENANCE.md) for the origin of the inherited components and [the Russian guide](README.ru.md) for additional examples.
