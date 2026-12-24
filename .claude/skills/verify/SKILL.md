---
name: verify
description: Check a RIMBA change in a real browser before calling it done. Builds the front end, starts a private server on invented data, walks through the annotator and admin pages in Indonesian and English at phone, iPad and laptop size, saves screenshots, and lists overflow, cut-off or tiny text, covered buttons, errors, endless rendering and blind features leaking to annotators. Use after any change in front/ or in a route the pages use, and when asked to check how RIMBA looks.
---

# Verify RIMBA

```bash
.claude/skills/verify/run.sh                        # build + everything
.claude/skills/verify/run.sh --no-build             # only back/ or this skill changed
.claude/skills/verify/run.sh --no-build --only flow # one part: intro, home, label, report, accounts, project, flow...
```

It makes its own database, audio, password and free port in a temporary folder and removes them at the end. It never
needs, copies or opens a real RIMBA database. Do not point it at one.

## What to do

1. Run it. Without `--no-build` the pages are the ones from your working tree.
2. Read the findings (also in `report.txt`). `BLIND FEATURE SENT TO AN ANNOTATOR` stops everything: fix it first.
3. **Look at the screenshots** of every page the change touches, at each size and in both languages. The list cannot
   judge empty space, odd alignment, unclear wording or an ugly page. Those are what gets sent back most often.
4. Compare with "Already there" below. Fix what your change caused and run again. Mention older problems at the end;
   do not fix them unasked.
5. Report: what you looked at, what you fixed, what is left. Send the maintainer the screenshots that matter.

If the change adds a page or a step, add it to `PAGES` or `flow()` in `shots.mjs`. If it needs data that is not there,
add invented data to `seed.py` (long names on purpose: short ones hide overflow).

## What it cannot see

- Safari: it runs Chromium only. The black band or blank strip of the installed iPad app needs a real iPad.
- The public address: requests go straight to the server, so a path blocked by the tunnel in front of production
  looks fine here. Check new API paths against its rules.
- Sound: nobody listens. Speed with thousands of clips: there are 16.

## Already there (0.15.6)

- Report from iPad up: long full names are cut off.
- Phone: "Tidak yakin" and "Buat baru" take two lines ("Tidak yakin" on purpose: the three buttons share one size).
- Project page: "Unduh" and "Hapus proyek" differ in height.
- 10 px text on chart axes, small badges and the picture in the introduction.
