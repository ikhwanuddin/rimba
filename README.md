# RIMBA

**Rainforest Identification and Monitoring through Bioacoustic Analysis**
*Mendengar rimba, mengenali penghuninya · Hear the forest, know who's calling.*

RIMBA is a web app for checking and annotating sounds in rainforest recordings from Indonesia
and Southeast Asia: machines detect the sounds, people confirm them. Annotators get one clip
at a time from a shared queue and answer one question (is the sound in the box the species on
its label?) with Yes / No / Not sure. The interface is in Indonesian and English: a saved choice
wins, otherwise visitors in Indonesia get Indonesian and everyone else English (country from
Cloudflare), with an ID | EN switch on every page.

The first project is the Way Canguk ground truth (Bukit Barisan Selatan National Park, Lampung),
recorded with MAARU multichannel recorders, part of a PhD at the Dyson School of Design
Engineering, Imperial College London, with the Wildlife Conservation Society – Indonesia
Program. That ground truth has two stages:

- **Full Annotation** (*Anotasi Penuh*): whole dawn recordings are listened to and every sound
  is boxed and labelled, without any model output. It gives the species list and the recall side.
- **Detection Validation** (*Validasi Deteksi*): BirdNET and Perch detections from mono and
  beamformed audio are checked clip by clip (Yes / No / Not sure). It gives precision per
  method and per score range. This is what RIMBA runs today.

Project and dataset names, descriptions and annotator instructions can hold both languages:
Indonesian first, then `=== EN ===`, then English. In long texts the separator stands on its own
line; in one-line names it goes inline (`Uji Bagian 2 === EN === Part 2 test`). RIMBA shows the
part for the interface language. The answer labels (`jawaban`, `alasan`, `spesies_benar` and
their values) are stored once in Indonesian and shown in the interface language.

## Built on Whombat

RIMBA is a modified version of [Whombat](https://github.com/mbsantiago/whombat) 0.9.0 by
Santiago Martínez Balvanera et al. (GPL-3.0). It keeps Whombat's database, API and
spectrogram tools and adds:

- a simple annotator page (Yes / No / Not sure, keys 1-3), with the answer stored as the clip tag `jawaban`;
  Not sure needs a reason (tag `alasan`: faint, overlapping, similar to another species, or typed) and No needs
  what was actually heard (tag `spesies_benar`: a species picked or typed, with suggestions from the annotator's
  recent entries (`GET /api/v1/annotation_tasks/recent/`), or `tidak tahu` / `bukan burung` / `tidak ada suara`);
  the box label is never changed and the box (the 3 s BirdNET window) cannot be edited; the whole 6 s clip is shown;
  after answering the clip stays open until Next (or →), and species are named Latin first
  ("*Malacopteron magnirostre* (Moustached Babbler)", also searchable by Latin name);
- "My answers": each annotator's own answers (`GET /api/v1/annotation_tasks/mine/`), any of which can be reopened
  and corrected;
- a shared clip queue with a 30 min lease (`POST /api/v1/annotation_tasks/claim/`, `.../answer/`) and a progress endpoint;
- a home dashboard (team progress, answers per day, finish estimate, clips answered per annotator for everyone);
- an admin report per project (`GET /api/v1/annotation_tasks/report/`, CSV at `.../report/csv/`): progress per
  species × method × 0.05 score class, answers and precision with the share of Not sure (flagged above 15%),
  what was heard after No, annotator notes and Not sure reasons, and each annotator's pace;
- blind clip features: `rimba_metode` (0 mono, 1 beam), `rimba_skor` (BirdNET score) and `rimba_sumber`
  (1 season sample, 2 unboxed beam claim) are removed from every API response to non-admins, and filtering by them
  is refused, so annotators cannot see where a clip came from;
- an Indonesian and English interface, readable tag colours, a kHz frequency axis and admin-only menus;
- no self-registration: `POST /api/v1/auth/register` only works for a logged-in admin, who creates each account.

If you use RIMBA in research, please also cite Whombat:

> Balvanera, S. M., Mac Aodha, O., Weldy, M. J., Pringle, H., Browning, E., & Jones, K. E. (2023).
> Whombat: An open-source annotation tool for machine learning development in bioacoustics.
> arXiv preprint [arXiv:2308.12688](https://arxiv.org/abs/2308.12688).

### Compared with Whombat (Table 1 of the Whombat paper)

The Whombat paper compares seven annotation tools on 14 features (Table 1). RIMBA 0.3 against
the same list:

| Feature (Table 1) | Whombat 0.9.0 | RIMBA 0.3 |
|---|---|---|
| Open-source | ✓ | ✓ GPL-3.0 |
| Self-host | ✓ server, desktop bundles, Docker | ✓ server only (Python wheel); bundles and Docker removed |
| Collaborative | ✓ many users, each picks tasks | ✓ shared queue: each clip goes to one annotator, 30 min lease, team dashboard |
| Large datasets | ✓ | ✓ unchanged |
| Rich metadata | ✓ | ✓ admins only; annotators see the clip, not the metadata |
| Search capabilities | ✓ | ✓ admins only |
| Annotation exploration | ✓ gallery, histograms, scatter plots | hidden (code kept) |
| Flexible spectrogram | ✓ | admins: ✓; annotators: fixed 6 s viridis view with a kHz axis |
| Flexible annotations | ✓ points, intervals, boxes, key-value tags | admins: ✓; annotators: one answer per box (plus label change and note) |
| Quality assurance | ✓ notes, issues, review status | ✓ the same, plus a Not sure list for team discussion |
| Training tools | ✓ | hidden (code kept) |
| Prediction evaluation | ✓ model runs, metrics | hidden; the admin report shows precision per species and method from the answers |
| Export annotations | ✓ AOEF JSON, CSV | ✓ unchanged |
| Integrated detectors | – | – BirdNET and Perch run outside (HPC), clips are imported |

Beyond Table 1, RIMBA adds the one-question annotator page, the clip lease with a check that
rejects answers to clips handed to someone else, the progress dashboard, the bilingual
interface, and a deployment recipe with email sign-in (Cloudflare Access) and daily backups.

## Roadmap

RIMBA grows with the research. Whombat features that are hidden now stay in the code and come
back when a project needs them.

1. **Now: Way Canguk Detection Validation.** 6-second clips of BirdNET detections, from mono and from the beams, sampled per score band and shuffled in one queue, so annotators do not know where a clip came from. The result is precision per method per score range and a score threshold per method. The sampling design is being settled with the WCS team.
2. **Full Annotation in RIMBA.** The Way Canguk Full Annotation stage (85 dawn recordings listened to in full) was done by the WCS team in Raven, starting from automatic candidate boxes. Next, this stage moves into RIMBA, including import of Raven tables and candidate boxes.
3. **Answer quality.** Every Not sure answer already stores its reason, and every No stores what was actually heard, so false detections split into another species, not a bird, or no sound. The admin report lists them with their clips; next, a page where the team discusses Not sure clips, grouped by reason.
4. **Model evaluation.** The Full Annotation analysis (PR-AUC per species at window, recording and point scale, after Metcalf et al. 2026) still runs as scripts outside RIMBA. Next, Whombat's evaluation features come back: BirdNET and then Perch detections, precision, recall and score thresholds per species.
5. **Local species names.** A crosswalk from the species names in the WCS tables to BirdNET labels exists for Way Canguk, including species split after the BirdNET taxonomy. Next, Indonesian, scientific and BirdNET names in one species list per site inside RIMBA.
6. **Multichannel and spatial audio.** MAARU recorders use a microphone array, and beam detections use 274 directions. Next, playing each channel and beam, showing where a sound came from, and mapping the recording points.
7. **More sites and partners.** Projects for other forests in Indonesia and Southeast Asia, with admin roles per project.
8. **Annotator practice.** Practice sessions from verified clips, so new team members learn the sounds quickly.
9. **Open and citable.** RIMBA's code is open on GitHub with tagged releases. Answers with their strata download as CSV from the admin report. Next, a DOI for each release and export to Raven selection tables.

## Install and run

Each release has a wheel with the front end built in:

```bash
uv tool install --python 3.12 https://github.com/ikhwanuddin/rimba/releases/download/v0.9.2/rimba-0.9.2-py3-none-any.whl
RIMBA_DATA_DIR=~/rimba-data rimba
```

Settings live in `$RIMBA_DATA_DIR/settings.json`; every field can also be set with a `RIMBA_`
environment variable.

## Build

```bash
scripts/rimba/build.sh                                        # front end + wheel in dist/ (needs node and uv)
uv run -q --with fonttools python scripts/rimba/make_logo.py  # logos (Indonesian and English tagline), icon, favicon
```

Interface texts are written in Indonesian in the code and wrapped in `t()`
(`front/src/lib/i18n.ts`); the English texts are in `front/src/lib/i18n_en.ts`.

## Hosting and support

RIMBA is free to use, modify and share under GPL-3.0. If your team would rather
not run the server yourselves, I offer paid help:

- installation on your own server or cloud (domain, HTTPS, Google sign-in),
- hosting and maintenance (updates, hourly backups, monitoring),
- project setup (importing clips, species lists, inviting annotators),
- training for annotators and reports for the project lead.

Write to the contact below.

## Contact

Rifqi Ikhwanuddin, rifqi.ikhwanuddin@tf.itera.ac.id.

## Licence

GPL-3.0, as Whombat (see `LICENSE`). Anyone may use, change and share RIMBA; a
changed version that is distributed must also be released under GPL-3.0. Whombat's original authors are listed in
`back/AUTHORS.md`.
