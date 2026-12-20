# CROSSCUT verification report

**Catalog revision 2026.12.20**  ·  Personal, local-first edition

## What the catalog contains

**611 released entries count by default.** These include 379 MCU entries and 232 connected stories. The estimate for a first watch is 515 hours 18 minutes. The journal starts empty. Rewatches, seasons and additional collection memberships never increase the completion count.

| Format | All entries | Released | Default goal | Upcoming |
|---|---:|---:|---:|---:|
| Films | 95 | 90 | 68 | 5 |
| Episodes | 1,139 | 1,115 | 530 | 24 |
| Shorts | 24 | 24 | 10 | 0 |
| Specials | 11 | 11 | 3 | 0 |
| **Total** | **1,269** | **1,240** | **611** | **29** |

The catalog covers 187 titles including 57 shows and 106 season or event groups. Another 503 released entries belong to optional stories and 126 to extras. Six future entries have dates and 23 episodes remain undated. Estimates omit 52 episodes of the 1967 Spider-Man series and eight promotional shorts whose runtimes were unresolved. All default entries have recorded runtimes.

## Evidence and scope

The [Disney+ release guide](https://www.disneyplus.com/explore/articles/marvel-movies-in-order) lists Avengers: Doomsday at 35. [Disney’s studio count](https://thewaltdisneycompany.com/news/avengers-doomsday-marvel-numbers/) places it at 39. Comparing titles identifies four missing Sony releases, [Homecoming](https://www.sonypictures.com/movies/spidermanhomecoming), [Far From Home](https://www.sonypictures.com/movies/spidermanfarfromhome), [No Way Home](https://www.sonypictures.com/movies/spidermannowayhome) and [Brand New Day](https://www.sonypictures.com/movies/spidermanbrandnewday). All four count, as does The Incredible Hulk in Phase One. The total is derived from the records.

Connected stories include the Fox X-Men films, the Raimi and Webb Spider-Man films, Blade, the 2003 Daredevil and Elektra, the 2005 Fantastic Four pair, Venom, Morbius and direct television tie-ins. [Disney’s discussion of Deadpool & Wolverine](https://thewaltdisneycompany.com/news/deadpool-and-wolverine-kevin-feige/) informs the shared record. Agents of S.H.I.E.L.D. and Agent Carter count as linked stories. Inclusion leaves their main-timeline status open.

The six Defenders series are in the core goal. What If…? and I Am Groot count. The animated X-Men series and revival, Your Friendly Neighborhood Spider-Man, Spider-Verse, the 2015 Fantastic Four, and other disputed titles remain optional. No verified story bridge was established for the unreleased 1994 Fantastic Four. Unrelated Marvel adaptations, fan edits and unverified announcements are outside the goal. The extras inventory is selective. Announcements without established episode inventories, including Zodiac, need future review.

Release history uses original public release dates, generally US theatrical, broadcast or digital availability. Same-day ties use permanent title ID, then numeric season and episode. The [first-season X-Men broadcast guide](https://thetvdb.com/series/x-men-the-animated-series/seasons/official/1) resolves a disputed sequence at episodes 8–10. Disney+ story order follows the [compiled MCU timeline](https://en.wikipedia.org/wiki/Marvel_Cinematic_Universe_timeline). Brand New Day and Doomsday have editorial placements. Unplaced works follow by release date.

## Collection reconciliation

Collection memberships overlap. The three numeric columns count title records, released watchable entries and the subset that counts by default.

| Collection | Titles | Released | Default |
|---|---:|---:|---:|
| MCU | 85 | 409 | 408 |
| X-Men | 35 | 182 | 15 |
| Spider-Man | 35 | 253 | 43 |
| Defenders | 6 | 161 | 161 |
| Sony | 31 | 103 | 43 |
| Spider-Verse | 9 | 96 | 0 |
| Blade | 5 | 17 | 16 |
| Fantastic Four | 6 | 31 | 3 |
| Daredevil | 6 | 60 | 58 |
| Animation | 26 | 410 | 44 |
| Marvel Television | 22 | 498 | 370 |
| Web series | 6 | 58 | 45 |
| One-Shots | 8 | 8 | 8 |
| Specials | 9 | 6 | 3 |
| Extras | 41 | 126 | 0 |
| Legacy | 60 | 678 | 199 |
| Shorts | 25 | 34 | 20 |

## Verification record

The release passed a clean installation from the lockfile, strict TypeScript checking, five independent inventory comparisons, the Vite production build and both Node test suites. The catalog and journal suite runs 39 assertions. The persistence suite exercises reload, undo and stale writes. The completion fixture moved from 2/3 to 2/3 after a rewatch, 3/3 after finishing the season and 3/4 after the next release.

Chromium 143 loaded the production build under a local `/crosscut/` project path. Playwright checked 390, 768 and 1440 pixel widths, keyboard focus, page overflow, empty search, long titles, first watch, undo and completion. The 16 captures include a typographic cover. The mobile review exposed a split in WandaVision. The adjusted heading stayed on one line in the repeat run.

The browser pinned a WandaVision episode, checked that its title was hidden, marked it watched and saved an edited title and story-order preference. The journal survived offline reload and a fresh tab opened offline. A second isolated browser context rejected malformed JSON and cancelled a valid restore without changing its prior snapshot. Confirmed restore reproduced the exported journal, preferences, edits and totals. No application console errors were recorded.

These were local browser tests with emulated dimensions. Physical phone installation, a full accessibility audit and the availability of a particular live GitHub Pages deployment require separate checks.

## Run and maintain

Use Node.js 22.18 or newer. In the extracted CROSSCUT folder run these commands.

```sh
npm ci
npm run check
npm run catalog
npm test
npm run build
npm run preview -- --host localhost --port 4173 --strictPort
```

Open http://localhost:4173/. To run the browser checks with a disposable Chromium profile, keep the preview running and execute `npx playwright install chromium` followed by `npm run test:browser` in a separate terminal. Screenshots go in `test-results`. The full package also supports `python3 -m http.server 4173 --bind 127.0.0.1 --directory dist` without an npm install.

Use HTTPS or localhost and wait for Ready offline in Settings before installing. Keep the same origin. File previews and installed copies can use different storage. To move history, choose Settings → Export JSON, transfer the file yourself, then choose Restore JSON on the destination. Review the replacement and back up the current journal before confirming.

Choose Catalog → Add title → Series. Add a season, then enter each episode and its release date. For a correction, open the episode and choose Edit episode. Use Settings to recover archived titles. For a base catalog change, retain existing IDs and update the JSON, sources, independent expected list and revision together.

## Credits

131 source groups record verification dates, rationale and URLs. Episode records are adapted in part from [TVmaze](https://www.tvmaze.com/api) under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The adapted episode data is available under the same license. Show and film names belong to their respective owners. The 42 conceptual cover images were generated for CROSSCUT with OpenAI image generation. They are unofficial artwork. Other covers use locally composed type. Barlow Condensed and DM Sans come from Fontsource under the SIL Open Font License. Lucide supplies interface icons.

## Regression checks

- Production inventory
- Every title has a source and valid shape
- Empty journal starts at Blade
- Deadpool & Wolverine counted once
- Hulk date and phase
- Early Fox and Sony films
- One-Shot
- Daredevil seasons
- Same-day sort
- Alias search
- 2/3 distinct units
- Skipped entry remains next
- Rewatch does not inflate
- Watch date edited
- 3/3 after season
- Existing watch date retained
- 3/4 on release day
- Caught up before next release
- Finished after finale
- Bulk undo only changed entries
- Explicit empty scope
- Optional scope adjustment
- Prior scope preserved
- Pinned priority
- Filtering independent of goal
- Never round incomplete to 100
- Rename, reorder and data-only show addition
- Orphan retained
- Full snapshot round trip
- Orphan excluded from completion
- v1 migration
- Malformed JSON
- Unsupported schema
- Calendar date
- Reserved key
- Duplicate ID
- Broken reference
- Conflicting episode
- Import preview is nonmutating
