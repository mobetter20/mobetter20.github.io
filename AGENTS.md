# mobetter20.github.io

Static site hosted on GitHub Pages. Ajin's writing, cartoons, worlds and builds.

**North-Star:** A distinctive front door into Writing and Building, with Running as an occasional personal discovery in the viewer. Keep Writing's newspaper reading experience and complete artwork, Building's cabinet, and Running's journey as distinct worlds rather than flattening them into one house style.

## With the preview or title options

For **each new ajin.im viewer piece**, recommend **Opener, Regular, Deep discovery or Archive only** to Ajin with the first publication preview or title suggestions. Give one reason and say where it would go in the current sequence. Ask about title and placement together. If the title is settled and placement was missed, raise it before publishing. Carry forward Ajin’s choice across retries. Never silently assume Regular. Follow the [category check](PUBLISHING.md#what-gets-featured) on every assisted release, including manual GitHub releases.

## Maintenance documentation

Start with [PUBLISHING.md](PUBLISHING.md) for adding writing or cartoons, editing existing pieces, changing curation and requesting withdrawals. Routine image preparation uses `_scripts/piece.py` and one batch check. Read [MAINTENANCE.md](MAINTENANCE.md) for source ownership, unusual changes or publishing behavior. Read [VIEWER.md](VIEWER.md) before changing how a piece sits in the `/browse/` viewer; it also holds any unfinished viewer work. Keep the guides current when behavior changes; routine content batches belong in the catalog and release PR, without rewriting a running inventory in the guide. Git records exact changes. Distinguish a local preview, a pushed branch and a verified live release. The cartoon app verifies public bytes; the automatic prose watcher reports a pushed release and does not verify Pages deployment. `CLAUDE.md` imports this file, so the same entry point applies across agents.

For a single cartoon in the default Regular slot, agents and the on-demand **Publish Cartoon** Mac app both use `_scripts/cartoon_publisher.py` around the same helper. It owns a separate worktree and release PR, preserves canonical and essay-publisher state, and confirms the deployed bytes before reporting success. State and resumable logs live under `~/.local/share/cartoon-publisher/`. Use Ajin’s chosen or approved title, and do not invoke the publishing command for a preview. See PUBLISHING.md for use and MAINTENANCE.md for recovery. There is no new watcher or AI service.

## Design System — typographic tiers

Keep the ajin.im masthead and shared navigation unchanged. In a viewer embed, the outer masthead supplies the Home link; omit the piece’s own site-name link. Give each piece room for its own presentation. Keep the original “is…” phrasing where it belongs in the piece, including “is writing” and “is running to the Moon.” Do not add universal format indicators or force a gerund onto every format. Add a short introduction within a piece only when readers otherwise lack the context to understand or use it. Favor immediate comprehension, minimalism, and enjoyable surprise.

**Tier test — does the visitor *dwell* in the page, or *scan past* it?**

| Tier | Test | Serif | Where |
|---|---|---|---|
| **Frame** | scan-and-navigate; points at things | EB Garamond | `/`, `/is/running`, `/is/reading`, `/is/learning`, `/is/building` |
| **House** | dwell; the page *is* the made thing | EB Garamond (`creative-house.css`) | `/is/writing` + rooms (bird-coo, bird-docket) |
| **Bespoke** | a singular work whose form is part of the art | its own | avian-district, secondnest, konbini, perch-chat, Small Ware's sub-tools |

Tier follows a page's **nature, not its URL parent** — konbini (bespoke) sits under frame `/is/learning`; Small Ware (house) sits under frame `/is/building`. A sub-page keeps its own tier and gets a working up-link to its parent; it does NOT inherit the parent's serif.

**Existing section and bespoke treatments:** Preserve their typography, palette and local way home. Keep existing section title devices where they belong; they are not a template for every creative format. Bespoke pieces retain their own art direction.
- **The "made by ajin.im" colophon** is the standard form of that *way home* for Bespoke pages and standalone sites (own domain) that don't wear the title device. It's a maker's *signature* — meta, sitting outside the fiction — so it rides fiction-heavy worlds (the bird-universe, BIC) where a back-breadcrumb would break character; keep it to one discreet, muted footer line. Internal ajin.im pages link `/` (same tab); standalone sites link `https://ajin.im` (new tab, `rel=noopener`). **On:** omen.ops, BIC (propagandaformyself.xyz), seoulcrushing, the historical **avian-district** page. **NOT on:** standard section pages (the existing local link already leads home), the sealed bird-universe leaf rooms, **bird-coo / The Municipal Coo** (it added footer bulk — rejected 2026-06), or archived/noindex pages. Per-site bird-universe status (SecondNest, The Perch and Karen Hawk active, former district sites archived) lives in `_scripts/bird-universe/bird_universe_registry.json`.

The newspaper Home and unified Writing page use EB Garamond, IBM Plex Mono, cream `#fffef8`, ink `#101b33`, blue `#1c4286`, and yellow `#fff200`. Their original varied editorial typography is intentional. Individual writing readers share those fonts and colors but keep a single reading column. `/writes/` and `/wrote/` are compatibility redirects to `/is/writing/#all`; article URLs and the essay feed remain durable. The other worlds keep their own visual identities.

**Favicon scheme:** `a1` = frame hubs (`/`, running, reading, learning, building); `a2` = error/404; `a3` = house + all generated pages; bespoke pages carry their own art. (Single 180px PNGs today; full sized-set + manifest deferred.)

## Information architecture

- **Home (`/`)** uses one published order for every visitor. Follow [the category workflow](PUBLISHING.md#what-gets-featured) before building. A new Opener leads Home. Insert Regular and Deep works once, leaving earlier pieces in the same relative order. Keep Archive-only work out of the sequence. Preserve Ajin’s category choices and the separate Home share image. Stage `_scripts/browse_releases.json` with the generated pages. Check [the deferred Archive decision](VIEWER.md#archive-indicator-review) after ten new publications and flag it to Ajin in the release report when due. No indicator is approved. Test fresh and returning visits, direct links, Previous, Random, Next and Archive.
- **Archive (`/browse/archive.html`)** opens on All with the format filters first. Keep the page heading available to screen readers only; the masthead Archive label marks the current page without linking to itself. On format pages and elsewhere, Archive remains a same-tab link to All.
- **About (`/about/`)** appears once in the browsing sequence, including swipes and Random. Keep it out of the masthead and archive. `_scripts/build_browse.py` owns it.
- **Writing (`/is/writing/`)** remains the newspaper selection with one early "Browse all writing" link. `#all` opens one column of article titles ordered by publication date, newest first, in 22px regular EB Garamond. Undated work follows dated pieces; do not invent dates. Withdrawn pieces are removed from the catalog and reader routes, and their stable Medium IDs are excluded from reimport. No visible archive heading, search, dates, counts, mode toolbar, or duplicated browse link. Keep the accessible hidden heading. Home and the Writing selection omit the illustration credit. The Municipal Coo is archived. Keep the issue URLs and omit it from active selections.
- **Writing selection:** Hand-picked by Ajin, independent of publication order. There are two distinct essay placements: “An Open Letter to Jensen Huang From His Leather Jacket” above Scientist (`paper_site.WRITING_TOP_ESSAY_SLUG`), and “A good time to be Randall Flagg.” in the lower brief slot formerly occupied by Dear Seoul (`paper_site.WRITING_BRIEF_ESSAY_SLUG`). Do not collapse these into a one-essay limit across the page. Publishing changes neither choice. If either selected source is missing from a nonempty registry, fail with the slot name; an empty registry omits both slots. “Wife Evolves Into a Scarier Pokemon” stays in the feature slot and “Step on Me Please” in the sidebar. Use actual source excerpts, including the trash-can setup; do not invent subtitles or dates. All these pieces remain in Browse all, including Chekhov's Gun.
- **Building (`/is/building/`)** is its own blue/yellow cabinet. Canonical choices live in `content/building.json`: BIC, Seoul Crushing, Instrument Bus, then Bird to Bird, omen.ops, Kenbaiki, Passport Stamp Archive, Metro Match, LunarOnce, the sky over Seoul. Bird to Bird links to `/is/building/bird-to-bird/play/` and is presented as 30 puzzles, without promising an ongoing daily service. Crossings is unlisted, not deleted. Do not restore a section-button strip or footer Home link; the cabinet title already links Home. `night` controls the project's dark press-face.
- **Running (`/is/running/`)** keeps the blue Earth/runner/Moon journey and the heading “is running to the Moon.” Keep it as an occasional stop in the browsing sequence, with its standalone URL intact. The embed uses the viewer masthead alone; the standalone keeps its existing Home link. Do not add it to a permanent header or footer. Its figures come from `content/stats.md`, updated by the existing running sync.
- **Navigation:** the existing newspaper category links, Home title and reader return links explicitly use `target="_self"`. Article links and external projects retain their existing new-tab behavior. Arrows describe actual behavior: → same tab, ↗ new tab.
- **Future essays:** the `_src/` directory remains the registry. Every published essay is rendered at `/writes/<slug>/` and linked from the unified Writing archive. Publishing never changes the hand-picked Writing selection. Feature changes require Ajin's choice and a separate renderer edit. Publisher proof is the exact archive link plus committed source and reader, not a Home card. Direct arrivals and reader returns go to unified Writing. Zero essays is valid; do not restore the seven retracted essays.
- **Cartoons:** all catalog cartoons have an overview at `/is/writing/cartoons/`, an entry slide at `/is/writing/cartoons/slides/#cartoon`, and native slide URLs at `/is/writing/cartoons/slides/<slug>/#cartoon`. Writing's “All cartoons” enters slides; overview links to slides. JavaScript switches the generated slide content in place after decoding its artwork, keeping the existing look, native URLs and Back/Forward. Cache only the current slide and its immediate neighbours; skip speculative loading for data-saving or 2G connections and cancel obsolete work. Swiping is a touch-only enhancement over native arrows. No-JavaScript and failed-load navigation remain native. GA4 already measures history changes; do not add duplicate manual page-view events. The original individual reader routes stay canonical. Credit is absent on Home and Writing selection, but appears at the bottom of the overview, slides and individual readers; the collection omits email. The supplied versioned Market PNG replaces its displayed art while the older asset remains retained.
- **Distinct worlds:** Coo, BIC, Instrument Bus, Seoul Crushing and the individual builds retain their own interfaces. These entrance changes do not flatten their designs.
- **Reader engagement** — Use C, a single Share icon in the piece footer. Keep the masthead and paging rail clear. Pair it with the cartoon credit or the existing destination link where possible. Cartoons and embeds share their exact viewer URL, including from Home and slides. Prose shares its individual reader. Keep Like off all surfaces. No public counts, comments, rankings, Follow, subscriptions or dashboard. Preserve GA4 exclusions and see MAINTENANCE.md for checks.
- **Image pieces:** `content/image-pieces.json` owns titles, publication dates, assets, dimensions, accessible descriptions and optional captions. Each piece has its own `/is/writing/<slug>/` page and appears in the newest-first Writing list. Keep complete artwork and native enlargement; avoid duplicating a title or caption embedded in the image. Existing undated work stays undated. New cartoons appear in Writing, on their own pages and in the Home viewer; they do not change the curated Writing features. The shared credit is "Words and ideas by Ajin. Illustrations generated with AI." belongs at the bottom of cartoon overview/slides/readers, never in the archive or entrance pages. Existing prose URLs and the automatic essay publisher remain unchanged.
- `assets/paper/home-preview.png` is the 1200x630 Home social preview. Recapture it when Home materially changes.

## Build Scripts

`_scripts/build_root.py` generates Home, Running, Reading and Learning from `templates/` and `content/stats.md`. Home reads the image catalog and selected browsing sequence. `--check-home` verifies exact source/output agreement. **Daily running sync must continue to change only `content/stats.md`, `index.html`, and `is/running/index.html`.** It does not generate Writing or Building.

`_scripts/build_sections.py` owns Writing, Building, individual image readers, cartoon collection/slide pages and the old writing section-index redirects. It reads `content/comedy.json`, `content/building.json`, `content/image-pieces.json`, and the essay registry. `_scripts/image_pieces.py` validates the image catalog and renders readers; `_scripts/cartoon_collection.py` renders the overview and native slides; both use the paper reader family. `_scripts/build_writes.py` calls sections and then refreshes Home during normal publishing. Edit source catalogs, templates and renderers, not generated HTML or screen copies. Routine image batches run `_scripts/piece.py check` to produce the tracked screen WebPs; retain the original links and social artwork. Paper assets are in `assets/paper/`; `assets/entrances/cabinet.css` remains shared and is not globally restyled.

For a deliberately composed pair of equal square panels in a 2:1 image, optional `mobile_panels: 2` stacks the full left and right halves on phones. This is presentation only: the original asset and full-size link remain intact. Never infer panel divisions automatically from an image’s shape; verify the seam and caption legibility before using it.

External titles are hidden by default for every cartoon on individual readers, slides and the overview, including titles that could supply context. Ajin will put any necessary setup in the artwork. Set optional `show_title: true` only when Ajin explicitly asks for that piece's title to be visible; choosing a title alone is not that request. Keep titles in the Writing list, URLs, browser tabs, social/sharing metadata and accessible headings. Existing separate captions remain part of the work and are not hidden by this title rule.

The committed `content/comedy.json` holds the published Medium articles; the standalone Markdown piece is maintained separately. The owner-confirmed Medium comment `585a1f5d093f` is excluded from import and removed from the public archive and reader routes. Ordinary builds never require private exports. `_scripts/build_comedy.py --import-medium` is an explicit importer. It removes verified promotional nodes, never an entire `section--last`: short articles and substantive final sections use that class. Empty bodies, duplicate slugs and malformed data fail the build.

Comedy posts may have an optional `illustration` object with exactly `image`, `width`, `height` and `alt`. It is a local addition rendered before the prose, with native enlargement, an AI illustration credit and matching social-image metadata. The importer preserves it by slug. Do not insert it into `body_html`: the Medium cleaner deliberately strips imported figures. Adding an illustration must not change the article's text, date, title, URL or list position.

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

`_scripts/build_bird_coo.py` generates all Municipal Coo HTML (index, issues, archive). Manual edits to generated files will be overwritten on next build. Make template changes in the build script.

The script also auto-updates the "From the Municipal Coo" excerpt block on `is/writing/avian-district/index.html`. The block lives between `<!-- COO-EXCERPT-START -->` and `<!-- COO-EXCERPT-END -->` markers — manual edits inside that range will be overwritten on next build. Edit the renderer in `_scripts/build_bird_coo.py` (`render_avian_district_excerpt`) instead.

The writing readers are generated by `_scripts/build_comedy.py` and `_scripts/build_essays.py` using `writes.css` and `_scripts/writes_common.py`. `_scripts/build_writes.py` and `_scripts/build_wrote.py` generate the compatibility redirects, not competing indexes. The essay feed stays at `/writes/feed.xml`.

To add an essay, place its Markdown in `is/writing/essays/_src/`. Every `*.md` is an essay; `_`-prefixed notes are skipped. Front matter requires `title:` and a unique `order:` (highest newest); `date:` and `excerpt:` are optional. Bespoke essays use `build_writes.BESPOKE_ESSAYS`. The existing `_scripts/writes_publisher/` watches approved releases from `~/Documents/Ajin-Publishing/`; read its README before manually editing essay sources while armed. It requires a clean canonical checkout on `master` with nothing unpushed, and fast-forwards it to `origin/master` before building; any untracked, unignored file there (for example a new agent scratch folder) holds both it and the running sync. Worktrees let development proceed without disturbing scheduled publishing.

## CSS / Layout Changes

Any change to padding, margin, width, max-width, grid, or flexbox layout requires verification at three widths before committing:

1. **Mobile** (375px) — check nothing overflows or misaligns
2. **Tablet** (~768px) — check breakpoint transitions
3. **Desktop** (1280px+) — check content is properly constrained

Before adding padding or margin to any element, check if that selector appears in a `@media` block — mobile overrides will stack with your change and cause double-padding or misalignment.

When changing a container's width or padding, inspect the computed width of the changed element AND the elements visually adjacent to it (above/below) to confirm they still align.

## Cross-Site Links

### Analytics and browser checks

`analytics.js` is handwritten source, with navigation and GA4 loading in separate blocks. GA4 is allowed only on the exact production origins `https://ajin.im` and `http://ajin.im` in a non-automated browser with readable opt-out storage. HTTP currently also serves the real site; do not silently exclude those visitors. Local/file previews, other origins and ports, `navigator.webdriver`, and storage failures must send no analytics. `?notrack` persists the browser's `_notrack` flag; `?track` clears only that manual flag and cannot bypass the origin or automation guards. If both parameters appear, `notrack` wins. Do not remove these guards to make a browser check pass.

Before any agent-controlled visit to the live site, set `_notrack=1` in an origin-scoped browser-context init script and block Google Analytics / Google Tag Manager requests at the browser-context level. Install these before the first navigation, including for new tabs. Assert that no tracking request was attempted. Some agent browsers report `navigator.webdriver=false`, so the webdriver guard is a second line of defence, not a substitute for isolating test traffic. For a normal-visitor positive control, use a fresh isolated context with every Google endpoint blocked; never send a real analytics event as a test. Keep navigation checks enabled even when analytics is off.

Run `node --test _scripts/test_analytics.js` when changing the shared loader. CI and the publishing batch check run it automatically. After an analytics change deploys, verify the live script bytes, an unmarked automated-browser negative control, and a network-blocked normal-visitor positive control. See MAINTENANCE.md for the collection boundary and historical-data limits.

- Use root-relative paths (`/is/writing/nest-court/`) not relative (`../nest-court/`)
- The pre-push hook enforces root-relative paths for structural links
- **New tabs are global, by design.** `/analytics.js` (loaded on every page) runs a `retarget()` on load that sets `target="_blank"` on *every* `<a href>` except in-page `#anchors` and links that already declare a target. The home cabinet and Bus return explicitly override this where described above. Elsewhere, **links without explicit targets open in a new tab** — internal page-to-page navigation included, not just cross-site/external links. This is intentional: the current page stays open when you click out.
  - You don't need to hand-add `target="_blank"` — analytics.js does it. Adding it explicitly (e.g. on a cross-site link) is a harmless fallback; analytics.js skips links that already have a target.
  - **Don't infer tab behavior from a page's own markup** — it's overridden at runtime. To verify, inspect the rendered DOM (read `a.target`), not the source.
  - On the approved entrances, → denotes same-tab navigation and ↗ denotes a new tab. Elsewhere, inspect the actual runtime target before using an arrow: analytics supplies `_blank` when no explicit target exists. Do not infer same-tab behavior merely from an internal URL.

## AMD Tooling

`_scripts/bird-universe/` contains three tools that automate cross-reference checks
when working on Avian Municipal District pages. Read `_scripts/bird-universe/README.md`
for full details. Quick reference:

- **`generate_graph.py`** — produces `bird_universe_graph.json`, a precomputed
  cross-reference cache (sites + characters + cases, with reverse-index
  `mentions` per entity). Runs from `publish.sh` before other build scripts.
  When you need to know "where is X mentioned?" or "is this case in the
  registry?", read this file instead of re-greping HTML and re-reading
  `02-registry.md`. Path to the registry repo is configured in
  `_scripts/bird-universe/config.json`.
- **`check_bird_universe_links.py`** — pre-push validator. In addition to
  registry/structural rules, now also verifies that every `<a href="#X">`
  in bird-universe pages has a matching `id="X"` on the same page. SVG
  internal references (`<textPath>`, `<use>`, `<clipPath>`) are intentionally
  not checked.
- **`lint_identifiers.py`** — pre-push warning system. Scans HTML for
  case-number patterns (`AMNC-YYYY-NNN[A-Z]`) and form-ID patterns
  (`CL-XX-NN`). Errors on case-format typos; warns on identifiers in HTML
  that aren't in the registry yet. Also warns when
  `bird_universe_graph.json` is stale relative to `02-registry.md` (rebuild
  with `generate_graph.py`). Character-name linting is intentionally
  deferred — single-token names like "Conrad" / "Dennis" collide with
  ordinary English.

## Metro Cards (was: World Metros Atlas)

A bespoke build at `/is/building/metro-match/` (soft-launched, noindex; URL
moved from `world-metros` at D33, stub redirects; the
atlas-era prototype is live and gets rebuilt as a card deck per DECISIONS
D17–D19). Before touching anything metro-related, read
`_scripts/world_metros/README.md` — reading order, product contract, data
contract, and the decision log live there. Open forks need owner ratification
before frontend work starts (see `_scripts/world_metros/STATUS.md`).
