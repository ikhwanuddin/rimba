# RIMBA

Web app where annotators listen to a short clip and answer whether the sound in the box is the named bird species.
Fork of Whombat 0.9.0: FastAPI + SQLite in `back/`, Next.js static export in `front/`, shipped as one Python wheel.
`README.md` has the full feature description; read it before changing how answers, the queue or the report work.

This repository is public: no names of annotators, accounts, server details, tokens or real data in code, tests,
commits or this file.

## Commands

| What | Command |
|---|---|
| Back-end tests, lint, types | in `back/`: `make test`, `.venv/bin/ruff check src tests`, `.venv/bin/ruff format --check src tests`, `.venv/bin/pyright src` |
| Front-end tests, lint, types | in `front/`: `npm test`, `npm run lint`, `npm run lint-tsc`, `npm run format-check` |
| See the change in a browser | `.claude/skills/verify/run.sh` (skill `verify`) |
| Wheel | `scripts/rimba/build.sh` |

- On Linux ARM `uv sync` fails (no wheel for the locked rasterio). Use
  `uv pip install -p back/.venv/bin/python -e 'back[dev]'`.
- All tests pass. Lint is not clean at 0.15.7, so compare instead of expecting zero: ruff reports 6 import-order
  errors and 2 unformatted files, pyright 17 errors, prettier 12 files. Add no new ones.
- Do not run `npm run lint-tsc` during a front-end build: the build rewrites `.next/types` and the check fails.
- After a change that can be seen on a page, run `verify` and look at the screenshots before saying it is done.

## Rules that must not break

- **Blind:** clip features starting with `rimba_` (method, score, source, repeats) never reach anyone who is not an
  admin, in any response or filter. `back/tests/test_routers/test_report.py` checks this.
- **Answers** are stored in Indonesian tags (`jawaban`, `alasan`, `spesies_benar`), whatever the page language.
- Annotators never edit the box or its label, and never see who else answered.
- No self-registration: an admin makes the accounts.
- Test accounts (`is_test`) never count in progress or in the report.

## Interface text

- Write it in Indonesian inside `t("...")` (`front/src/lib/i18n.ts`) and add the English in `i18n_en.ts`.
- Text from the database that has both languages: Indonesian, then `=== EN ===`, then English.
- Species: Latin name first, then the English name.
- A new feature for annotators gets an entry in `INTROS` (`FeatureIntroGate.tsx`) with a new key.

## Look

- Annotators use phones and iPads as much as laptops. Check 390, 820 and 1440 px, in Indonesian and English.
- Answer buttons in one step share one size. Long names wrap; they are not cut off.

## Release

What the maintainer asked for decides the work; this section only says how far it may go without asking again.
A narrower instruction in the conversation ("don't deploy yet") always wins.

**Appearance-only changes: commit, push, release and deploy without asking.** That means layout, spacing, size,
colour, wrapping, or a typo that does not change the meaning. All of these must hold; if one does not, stop before the
deploy and ask:

- The diff touches only how `front/` looks, plus version numbers and docs. No back-end code, migration, dependency or
  API call.
- Tests pass, lint and types have no new errors, and `verify` shows no new problem at 390, 820 and 1440 px.
- The production database is backed up in its current state, and the release does not change it: compare the row counts
  before and after.
- No annotator is active: no answer in the last 30 minutes.

Say in one line that the deploy is starting. Afterwards report the version, what changed and the checks. If the new
version misbehaves, put the previous version back and tell the maintainer.

**Everything else: ask before commit and push, and deploy only when the maintainer says "deploy".** Approval of a
change is not approval to deploy. This covers the answer flow, the clip queue, numbers in the report, the database,
accounts and permissions, the meaning of texts and questions, and new features. When unsure which kind it is, ask.

- The version is in `back/pyproject.toml`, `back/src/rimba/__init__.py`, `front/package.json` and
  `front/src/app/version.ts`, plus both lock files.
- Never test against a running installation or its database, and never stop processes by name
  (`pkill rimba` also hits production). Stop your own server by its PID.
