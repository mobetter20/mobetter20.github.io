## Build Scripts

`_scripts/build_root.py` generates Home, Running, Reading and Learning from `templates/` and `content/stats.md`. Home reads the image catalog and selected browsing sequence. `--check-home` verifies exact source/output agreement. **Daily running sync must continue to change only `content/stats.md`, `index.html`, and `is/running/index.html`.** It does not generate Writing or Building.

`_scripts/build_sections.py` owns Writing, Building, individual image readers, cartoon collection/slide pages and the old writing section-index redirects. It reads `content/comedy.json`, `content/building.json`, `content/image-pieces.json`, and the essay registry. `_scripts/image_pieces.py` validates the image catalog and renders readers; `_scripts/cartoon_collection.py` renders the overview and native slides; both use the paper reader family. `_scripts/build_writes.py` calls sections and then refreshes Home during normal publishing. Edit source catalogs, templates and renderers, not generated HTML or screen copies. Routine image batches run `_scripts/piece.py check` to produce the tracked screen WebPs; retain the original links and social artwork. Paper assets are in `assets/paper/`; `assets/entrances/cabinet.css` remains shared and is not globally restyled.

Validation before publication:

```sh
python3 -m unittest discover -s _scripts -p 'test_*.py'
python3 _scripts/build_comedy.py
python3 _scripts/build_essays.py
python3 _scripts/build_writes.py
python3 _scripts/build_wrote.py
python3 _scripts/build_root.py
python3 _scripts/build_root.py --check-home
python3 _scripts/build_sections.py --check
python3 _scripts/check_links.py
python3 _scripts/build_sitemap.py
node --test _scripts/test_cartoon_swipe.js _scripts/test_cartoon_navigation.js _scripts/test_analytics.js _scripts/test_share.js _scripts/test_browse_random.js _scripts/test_browse_visits.js
python3 _scripts/check_turns.py --all
```

The PR workflow `check-paper.yml` repeats the deterministic build without private files and rejects generated drift, missing social artwork, and stale sitemap routes. Sitemap `lastmod` dates follow Git commits and are refreshed by the root workflow after merge. The existing root/stats workflow keeps its narrow staging list. Re-run the layout at 375, 768 and 1280px after layout changes, including every eligible image lead, the archive and a reader. Test native image-page navigation, no-JavaScript and failed-image fallbacks, caption/link consistency, complete uncropped artwork and layout stability during image loading.

`_scripts/canary/` is **retired (2026-11-08)**: LaunchAgent `com.ajin.canary-watcher` is unloaded (plist parked in `~/Library/LaunchAgents/_retired-20261108/`), `is/building/did-claude-just-reset-usage/` stays up as a noindex, unlisted record (its `state.json` carries `retired`, which the page reads), and nothing writes to master on its behalf any more. Revival steps are in `_scripts/canary/README.md`.
