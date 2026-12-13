# مَسار — Masar (unified)

One client-only app for inspection-visit analytics: members, facilities (جهات),
regions, locations and plans. Open `index.html` — no build step, no backend,
data stays in this browser.

This is the **unified** app: the full engine of **Masar v3.2** (the 229 KB
single-file app), restructured with the discipline of the commented lite
rebuild, with every known security issue fixed. The analysis logic is provably
identical to v3.2 (verified by diffing the complete model output — every site
score, tier, rank, schedule, finding and matrix — on the sample data).

## Files

| File | Purpose |
|---|---|
| `index.html` | Shell: theme pre-paint, fonts, the app skeleton, script chain |
| `css/style.css` | One stylesheet for screen and print (A4 landscape report) |
| `js/01-core.js` | Icons, sample tables, default weights, `RULES`, global state, helpers |
| `js/02-parsers.js` | CSV/TSV parsing, header detection, the date parser |
| `js/03-build.js` | `build()`: the data model, filters, stats primitives |
| `js/04-charts.js` | HTML building blocks + hand-rolled SVG charts |
| `js/05-tables.js` | The shared table registry (sort/pagination), findings, KPI rows |
| `js/06-members.js` | Overview / members / regions / locations views |
| `js/07-analysis.js` | `AN()`: plans, per-site rows, priority scoring, tiers, ranking |
| `js/08-plans.js` | Plans & coverage views, trees, matrices, site cards |
| `js/09-quality.js` | Data quality: Levenshtein duplicates, merge/undo, settings |
| `js/10-schedule.js` | The proposed-schedule generator and agenda |
| `js/11-views.js` | Quality / next-plan / sites views + the insight cards |
| `js/12-copy-models.js` | Copy system, part 1: shared table models, `modelOf` |
| `js/13-copy-serial.js` | Copy system, part 2: TSV/text/Markdown/HTML/CSV serialisers |
| `js/14-columns.js` | Column builders shared by tabs / report / exports |
| `js/15-report.js` | Report modal, print/PDF, CSV & XLSX export |
| `js/16-shell.js` | Hash state (validated), filters bar, dock, render cycle |
| `js/17-import.js` | The import pool: multi-sheet XLSX/CSV detection & merging |
| `js/18-dialogs.js` | Drag & drop, drawer/report dialogs, themes, date field |
| `js/19-events.js` | All delegated events (click switch, input, keyboard) |
| `js/20-init.js` | Bootstrap: load saved data (or migrate the lite app's) |

Data: paste or upload the three tables in «البيانات» — visits (required),
facility directory (optional), location cost (optional). Same columns and the
same import pool as v3.2: every sheet and every side-by-side table is read,
classified, and each field picks its best candidate; member names are filled
per visit purpose from sibling tables; plans can be inferred from date
windows. Storage key is unchanged (`masar.v1`), so existing users' data loads
as-is; on first run, the lite rebuild's `masar.v4` data is migrated in.

## Lessons adopted from the lite rebuild

- **Numbered, commented modules** instead of one uncommented file. Every
  module carries a banner; the core functions carry explanations.
- **`RULES`** (in `js/01-core.js`): every fixed analysis threshold in one
  commented object — similarity cutoffs, import heuristics, schedule caps,
  insight rules. The user-editable priority weights remain in `W0`/`WL` and
  the report drawer.
- **Insight cards**: the lite app's rule-based sentences («ملاحظات») now
  appear in the member, site and region detail panels, alongside v3.2's
  charts — workload vs team average, concentration, fixed partner, coverage,
  idle days, surprise visits, travel; per-site rotation and late/over-visit
  notes; per-region coverage, dominant site and dominant member.
- **First-run migration** of the lite app's `masar.v4` storage.

## Security fixes (v3.2 vulnerabilities closed here)

1. **XSS via URL hash** — `readHash` accepted arbitrary strings as the
   `from`/`to` filter dates and `dateField` interpolated them unescaped into
   `value="…"`/`data-v="…"`, so a crafted link executed script on load.
   Fixed at both ends: hash dates must match `^\d{4}-\d{2}-\d{2}$` (arrays are
   capped), and `dateField` now escapes every interpolated value. The payload
   `#{"from":"\"><img src=x onerror=…>"}` was verified executing on the
   original and inert here.
2. **CSV formula injection** — `doCSV` and `cpCSV` quoted cells but did not
   guard them; a site named `=HYPERLINK(…)` exported as a live formula. Both
   now share `csvQ`, which prefixes `'` to cells starting with `= + - @`
   unless the column is numeric — same guard the TSV/HTML paths always had.
3. **CSS injection hardening** — report titles flow into `@page` running
   headers via `setPfoot`/`pfx`; the escape set now includes `{};<>"`.

## Bug fix beyond security

- **Per-purpose team merging** (v3.2's documented intent, not its behavior):
  person-kind tables were merged by site+date only, so a different-purpose
  visit on the same day (e.g. a surprise inspection by someone else) leaked
  into the plan visit's team. Rows are now merged per site+date+**purpose**;
  verified with a crafted plan + مأموريات pair in both upload orders, with
  the different-purpose inspector correctly excluded.

## Verified (browser-tested)

- Full-output parity with the original v3.2 on the sample data (KPIs, dock
  counts, findings, all 33 site scores/tiers/ranks, gap events, the complete
  proposed schedule, data-quality results, region and member stats — byte
  identical).
- All nine tabs, the report modal (25 sections) and the export buttons run
  without console errors.
- Import pipeline: multi-sheet XLSX with title rows and side-by-side
  directory+cost tables, per-member مأموريات merged per purpose, plan
  inferred from the date window, windows-1256 CSV decoded via fallback,
  upload order independence.
- Storage: `masar.v1` continuity and `masar.v4` migration.
- Security: hash-payload XSS blocked, dateField escaping, guarded CSV cells.

## Deploying (Vercel or any static host)

The app is 100% client-side — a static folder with no build step, no backend
and no environment variables. No `.vercel` file is needed for Vercel: that
file is not hand-written config — the CLI creates `.vercel/project.json`
itself when you link a project, it is machine-specific, and it should not be
committed (keep it in `.gitignore`).

Two ways to put this app on Vercel:

- **Git integration** — push this repo to GitHub/GitLab/Bitbucket, import the
  repo in Vercel, and set **Root Directory** to `download/masar`. Framework
  preset stays **Other**: no build command, no output directory; Vercel just
  serves the files.
- **CLI** — `npm i -g vercel`, then run `vercel --prod` from inside the
  `masar/` folder; it will link (creating the local `.vercel/` directory),
  upload the files and print the URL.

GitHub Pages, Netlify or any file server work the same way: upload the
contents of this folder so `index.html` sits at the root of the served path.

One caveat: saved data lives in this browser's `localStorage`, which is tied
to the origin. Changing the deployment URL starts a fresh, empty app —
export data from the report drawer first and re-import it on the new URL.

## Notes

- Excel import/export loads SheetJS from a CDN (three fallbacks); CSV/TSV
  work fully offline. `@page` running headers/page numbers print in
  Chromium-based browsers only.
- Thresholds changed? Edit `RULES` at the top of `js/01-core.js` — nothing
  else needs touching. Priority weights are editable in the app («أوزان
  الأولوية») and persist with settings.
