# CROSSCUT
Offline Marvel watch journal · catalog 2026.12.20

## Quick start

Track releases across the MCU and connected franchises, mark individual episodes, undo changes and transfer a journal by JSON. The app ships with its own catalog, artwork and fonts. No backend or API keys are needed.

![CROSSCUT watch desk](docs/watch-desk.png)

Use Node.js 22.18 or later with npm. From the extracted CROSSCUT directory run

    npm ci
    npm run check
    npm run catalog
    npm test
    npm run build
    npm run preview -- --host localhost --port 4173 --strictPort

Open http://localhost:4173/ in a browser. Use npm start for Vite development. The full package can also run without Node by serving dist with python3 -m http.server 4173 --bind 127.0.0.1 --directory dist and opening http://127.0.0.1:4173/. Keep one origin consistent. Host dist on HTTPS to install on a phone. A LAN HTTP address generally cannot install a service worker. Wait for Ready offline in Settings, then use Install app or Add to Home Screen where supported. The HTML preview can run directly from disk but file storage varies by browser.

## Personal progress

Start with Blade or open Choose a starting point. Pick an episode and press Watch next. Earlier gaps stay open. Journal allows undo of the last history change. Use My goal to change scope. Individual overrides survive scope changes until reset. Back up before changing browsers, moving devices, clearing site data, or updating.

In Settings use Export JSON. Keep the file private. Open Settings on the destination and select Restore JSON. Inspect the replacement summary, export the destination journal first and confirm. Transfer is manual. Schema 2 stores each watch as an ISO calendar date, including repeat viewings. Schema 1 accepts one date per ID with the same surrounding fields. Unmatched history remains in the journal. The one-step undo marker and device export timestamp stay local. A stale tab must reload before writing.

## Maintaining the catalog

Open Catalog, Add title, choose Series, set the title, continuity and goal group. Save, add a season, save and add episode 1 with its verified release date. For further episodes use Add episode under the season. To correct an episode open the series, select its season and episode, then Edit episode. Use Settings to manage empty seasons and restore archives.

For base updates, add a permanent ID to the appropriate catalog JSON, reference a group in its .sources.json, and update the corresponding independent tests/*.expected.json from the source inventory. Standalone expectations are empty arrays. Series expectations contain counts for each season. Bump revision in src/application/backup.ts, update any date-specific test snapshot deliberately and rebuild. Never renumber an existing ID or reuse one. Preserve parents referenced by edits. Test a backup in a disposable profile before migrating. Track files with Git. User edits overlay the base by ID. Duplicate IDs or colliding episode numbers require reconciliation. Updates replace the asset cache after existing tabs close and leave IndexedDB in place.

### Artwork

Series and specials take their covers from TVmaze. To add one, put the title's id and its TVmaze reference in catalog/artwork/tvmaze.json, for example `"t036": {"tvmaze": "shows/12345"}` or `{"tvmaze": "episodes/67890"}` for a special listed as an episode. Pushing that file to main runs the Fetch artwork workflow, which downloads the image, converts it to WebP under public/art/tv and records the network credit. To run it yourself, install ImageMagick and run `node scripts/art.mjs` (add `--refresh` to fetch every image again). Films and shorts take theirs from TMDB in catalog/artwork/tmdb.json: `{"tmdb": "movie"}` (or `"tv"`) searches by the catalog title and year, and `"movie/12345"` pins an exact TMDB id when a search picks the wrong one or finds nothing. TMDB needs an API key: add it as the repository secret `TMDB_API_KEY` (Settings → Secrets and variables → Actions), or set the environment variable when running the script yourself. Titles without artwork keep their typographic cover.

## Browser regression

With the production preview running, run npx playwright install chromium and node tests/browser.mjs. Alternatively set CHROME_PATH to a Chromium binary. The optional CROSSCUT_URL should be a localhost or HTTPS preview. This creates disposable contexts, tests offline transfer and writes screenshots to test-results. The browser clock is fixed to the catalog revision. See [verification and catalog coverage](docs/verification.md).

## GitHub Pages

The Vite build uses relative paths so the app can run at a project URL such as `/crosscut/`. The source belongs on `main`. Only the contents of `dist` belong on the `gh-pages` branch. The included `.nojekyll` file keeps these files unchanged.

With Git, Node, Bash and GitHub CLI installed, sign in with `gh auth login` and confirm the intended personal account with `gh auth status`. For a **new public source repository** and public Pages site, start from a clean checkout or freshly extracted project and run the following command.

    bash scripts/pages.sh --public

Use `--private` instead if the personal account supports Pages from private repositories. The web app itself is public. For existing installations created by this script, commit changes on main and run `bash scripts/pages.sh --update`. The script runs checks before pushing and uses ordinary fast-forward pushes. It never changes the visibility of an existing repository. Check the URL and status under **Settings → Pages** after the build completes.

Keep exported journals outside this repository. Local storage belongs to the browser origin. Project sites under the same hostname share that origin. Use a trusted account and keep backups. Export your local journal before moving to the Pages address.

## Credits

This is an independent fan project. Adapted TVmaze episode data is licensed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). See [third-party notices](public/credits.txt) and the per-title references in the catalog.
