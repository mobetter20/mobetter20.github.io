# Maintaining ajin.im

This is the maintainer's source map, verification and recovery guide. [PUBLISHING.md](PUBLISHING.md) is the owner-facing starting point for additions, edits, curation and withdrawals. [AGENTS.md](AGENTS.md) holds the design decisions and project rules. Git and release PRs record exact changes and evidence. Update the relevant guide when behavior changes.

The writing release-folder contract is tracked at [_scripts/writes_publisher/RELEASE-README.md](_scripts/writes_publisher/RELEASE-README.md) and installed as `~/Documents/Ajin-Publishing/_README.md`. Keep those copies identical. It links to PUBLISHING.md for curation rather than repeating a second list of selected articles. The watcher README owns operator-specific installation and recovery instructions.

## Release status

**Deployment evidence:** The release PR records the approved diff, build checks and public-page verification. A local preview, a branch push and a successful build are not proof of a live release. Historical checkpoints below describe the state at that time.

The current image inventory is [content/image-pieces.json](content/image-pieces.json), which generates the public Writing list and cartoon collection. Home and the mixed-format sequence follow the [reviewed categories](PUBLISHING.md#what-gets-featured). The still-cartoon credit sits only at the bottom of All Cartoons, not on individual readers, slides, the viewer, archive or entrance pages.

Preview ordinary pages with a loopback-only static server from a worktree. A localhost preview is temporary; visitors use <https://ajin.im/> and <https://ajin.im/is/writing/#all>.

## Adding pieces: what Ajin needs to do

Use **Publish Cartoon.app** for a finished cartoon, or the approved Markdown release folder for prose. [PUBLISHING.md](PUBLISHING.md) gives the short steps, examples, editing rules and troubleshooting. Neither requires an agent session. Images do not publish by being put in the Markdown release folder.

An agent can still handle a batch, add an illustration to existing prose, or prepare a local preview. “Publish these in Writing” authorizes release; “Preview first” keeps it local. Use the existing helper and fixed defaults. Preview and publish bespoke interactions through the separate [interactive release path](PUBLISHING.md#interactive-pieces).

### Choosing what appears on Writing

Publishing and featuring are separate. New essays get a reader, a feed entry and a newest-first entry in Browse all. They do not replace or add to the newspaper selection. A request naming the replacement and its slot is sufficient; the agent maps it to the owning source.

The top essay slot above Scientist is “An Open Letter to Jensen Huang From His Leather Jacket” (`WRITING_TOP_ESSAY_SLUG` in `_scripts/paper_site.py`). The separate lower brief slot is “A good time to be Randall Flagg.”, replacing Dear Seoul (`WRITING_BRIEF_ESSAY_SLUG`). Dear Seoul remains in Browse all. These are independent placements, not a page-wide limit of one essay. To change one, identify the position and its replacement; keep the other choice. Source excerpts supply the introductions. A missing selection in a nonempty essay registry fails with the slot name; retracting all essays omits both. There is no automatic latest-essay fallback. Other published work remains in Browse all, and Home keeps a separate mix of formats.

## Adding an image: maintainer procedure

The `add` command implements steps 2 through 4 below, including lossless conversion and pixel checks. `illustrate` attaches artwork to an existing comedy article without adding another Writing entry. `check` implements the build and mechanical checks once for the whole batch. The commands and short release sequence are in [PUBLISHING.md](PUBLISHING.md).

1. Check the active branch, worktree and Git status. Use a feature worktree based on the current default branch; continue an existing one if its work is still under review. Keep the canonical checkout free for the essay publisher, and investigate unrelated changes before touching them.
2. Inspect the original image. Choose a stable, descriptive lowercase slug with hyphens. The helper writes the web asset under `assets/paper/pieces/<slug>.webp`, using Pillow's lossless WebP encoder and comparing all decoded RGBA pixels. Earlier additions used `cwebp -lossless`. Do not change the illustration, crop away captions, or stretch it to match other pieces.
3. Add a record to [content/image-pieces.json](content/image-pieces.json). Use an existing record as a structural example, with a new unique slug. The fields are:

   | Field | Meaning |
   |---|---|
   | `slug`, `title` | Stable URL segment and the title used in Writing and page metadata. Changing a title need not change its URL. |
   | `published_date` | Site publication date as `yyyy-mm-dd`, or blank when genuinely unknown. Preview dates must be checked at publication. Do not derive historical publication dates from downloaded filenames. |
   | `image`, `width`, `height` | Root-relative asset path and its actual pixel dimensions. The build validates them. |
   | `alt` | Describe the relevant scene and include the words needed to understand the joke. |
   | `caption` | Separate caption text, or an empty string when the caption is already in the artwork. |
   | `featured` | Set new pieces to `false`; this field is not the Home opener selector. |
   | `show_title` | Optional boolean, default `false`. Set to `true` only when Ajin explicitly requests a visible external title on readers, slides and the overview. A supplied title or useful context is not permission to show it. |
   | `mobile_panels` | Optional integer `2`, only for a deliberately composed 2:1 image containing two equal square panels. See the mobile guidance below. |

4. Leave the catalog’s `fallback_slug` and its `featured` record unchanged during routine releases. The reviewed sequence sets the first opener. New still pieces appear in Writing automatically. Sorting is by publication date, newest first; equal-date image entries retain their catalog order. Prepending a new same-day batch keeps that batch first without alphabetizing it. Undated work follows dated work.
   Before leaving a previously published piece undated, check the asset/source history and its release PR. Verify its actual archive position as well as whether its link exists. Austen first appeared in the published newspaper release (PR #220, 2026-11-09), so its date is known.
5. Run `_scripts/piece.py check` with [the category shared at preview](PUBLISHING.md#what-gets-featured) for each new work before staging. This generates the versioned screen WebPs in `assets/paper/cartoon-display/<slug>/` and then builds and checks the pages. A source or encoder-recipe change invalidates the copies, and removing a catalog cartoon also removes its generated copies. Stage the affected derived assets with the source (the Mac cartoon publisher does this automatically). The original remains the native enlargement link and social image. Ordinary prose and Running builds do not encode images. Use `verify-live` to check the full-size link and every published responsive candidate; the Mac app scopes its image check to its newly released cartoon. The generated image URL is `/is/writing/<slug>/`. Do not hand-edit that reader or the generated Writing page.
6. Review the new readers and their Writing links. Save the completed work locally while preview-only. Record routine content changes and verification in the release PR; update this guide only when behavior changes. Publishing requires the release steps below.

### Image presentation and credit

Keep the entire image and its native full-size link on the artwork itself, without a separate “View full size” text link. Standalone cartoon readers have one “All cartoons” link above the artwork and “Back to writing” in the footer, matching the collection's navigation hierarchy. Embedded titles and captions do not need a second visible copy outside the image. Each reader still has an accessible page heading.

Hide external titles on individual readers, slides and the overview by default, including “When you grow up poor”. Ajin will include necessary setup or context in the image. Only an explicit request to display a particular title permits `show_title: true`; naming the piece does not. Its title stays in the browser tab, social/sharing metadata, Writing list and accessible heading, and its URL stays unchanged. Preserve existing separate captions, including Austen’s joke.

The shared credit is **“Words and ideas by Ajin. Illustrations generated with AI.”** Its source is `CREDIT` in [_scripts/image_pieces.py](_scripts/image_pieces.py). It belongs only at the bottom of the All Cartoons overview (/is/writing/cartoons/), as Ajin approved on December 29, 2026. Do not repeat it on any individual reader, slide, viewer, archive, Home or Writing selection. Existing prose illustration credits remain unchanged.

At 375px, check the actual joke, including small lettering. Do you cycle? uses `mobile_panels: 2` to stack its complete left and right halves on phones while keeping the original strip on larger screens. Going to the Market now uses the supplied vertical replacement and has no panel override. Do not infer panel boundaries from aspect ratio alone. Children’s Museum remains one scene; its small age labels benefit from enlargement. Just Checking the Weather and On privilege are already arranged vertically.

Download names come from the public asset names, such as `childrens-museum.webp`, not the original ChatGPT filename. Page credits and external page titles are not embedded in downloaded images. Austen’s caption is also separate HTML, so saving that image alone omits the caption. A separate share/download export has not been implemented.

### Sharing a piece

Use one Share icon per piece with a 44px tap target. When the device cannot share natively the accessible name changes to **Copy link**. Cartoons share the stable `https://ajin.im/browse/<slug>.html` viewer with its own artwork and title, even from Home, an individual image reader, or a slide. Prose shares its permanent reader. Never share preview hosts, tracking parameters, slide paths or the changing Home URL.

Cancelling the native menu does nothing to the visible interface. Clipboard success says “Copied” only after the write succeeds; if copying is blocked, a selected, readonly URL can be copied manually. Without JavaScript the controls stay hidden. Use the control’s permanent, exact-piece URL. An embedded edition or off-site work usually needs its stable ajin.im viewer wrapper so recipients see the intended experience and can continue browsing. The browser share menu does not share image files or add tracking parameters.

Keep Share in normal flow in the existing piece footer, with a destination link when available. Preserve the full opening height and fixed pager. A new same-origin embed may provide a persistent footer element with `data-piece-share-slot` or `data-piece-share-slot="dark"` on a dark surface. The viewer moves its existing control there after load. Without a matching slot the action follows the full-size frame. Use `IN_CONTENT` only when the original already owns the action. Check both the opening and the largest result on a 375 × 620 phone.

Long viewer openings use a 44px row with the destination link and Share. See [VIEWER.md](VIEWER.md). The shared implementation lives in `_scripts/engagement.py`, `assets/paper/engagement.{js,css}`, `assets/paper/share.js` and `assets/browse/piece-share.js`. Keep the same slug in `data-share-id` and the viewer's piece ID so the original and embedded surfaces report the right work.

Do not test the real clipboard or send a share during release verification. Stub native sharing and clipboard in browser tests. For new share targets, check direct arrival, title, description, image where the work has a suitable one, and a usable way to keep browsing. The manual metadata source for special viewer images is `content/browse.json`.

### Private GA4 engagement

The existing gated `analytics.js` emitter collects `piece_view`, `piece_share_request`, `piece_copy_link`, `piece_previous`, `piece_random`, `piece_next` and `piece_continue_reading`. The existing automatic page-view stream is unchanged. `piece_view` is a denominator, once per displayed piece, including an actual slide swap or restored page, not a prefetch or child iframe load. The parent viewer receives actions from its same-origin iframe only for the matching piece. No event is sent in test, preview or owner opt-out sessions. No new user IDs, liked-item lists, clipboard contents or destinations are submitted.

In GA4 Admin, register **event-scoped** custom dimensions for `piece_id`, `piece_format` and `piece_surface` before collecting if possible (reporting is not retroactive). Save a Free-form Exploration: rows Piece ID, columns Event name, values Event count; filter hostname to ajin.im and events to the list above. Use actions per 100 `piece_view` events, or scope to Preview for Continue-reading clicks. Share requests include requests the device may cancel; a successful copy counts only a completed clipboard write. These are events, not unique people, confirmed sends or recipients. Actual referred visits belong to acquisition reports and are often unattributed in private messaging. No new analytics dashboard.
## Where to make changes

| Area | Owning source | Generated output or presentation |
|---|---|---|
| Home viewer and archive | `content/browse.json`, source catalogs, `_scripts/browse_releases.json` | `_scripts/browse_order.py` places new works. `_scripts/build_browse.py` records the placements and rebuilds pages and `browse/turns.json`. `_scripts/build_root.py` reads the same order without changing the publication record. Home’s share image is separate. See [the ten-piece review](VIEWER.md#archive-indicator-review). |
| Writing selection and Browse all | `templates/writing.html`, `_scripts/paper_site.py`, image/comedy catalogs and essay sources | `_scripts/build_sections.py` writes `is/writing/index.html`. |
| Cartoon collection and slides | `content/image-pieces.json`, `_scripts/cartoon_collection.py`, `assets/paper/cartoons.css`, `assets/paper/cartoons.js` | `_scripts/build_sections.py` writes overview and native slide routes. |
| Image readers | `content/image-pieces.json`, `_scripts/image_pieces.py` | `_scripts/build_sections.py` writes `is/writing/<slug>/index.html`; `assets/paper/image-pieces.css` and `writes.css` style it. |
| Building | `content/building.json`, `templates/building.html`, `_scripts/paper_site.py` | `_scripts/build_sections.py` writes `is/building/index.html`; the cabinet has its own styles. |
| Running | `templates/running.html`, `_scripts/build_root.py`; running sync supplies `content/stats.md` | Generated `is/running/index.html` and Home mileage. Trace the sync source before changing stats behavior. |
| Prose readers | `content/comedy.json`, standalone comedy Markdown, `is/writing/essays/_src/`; `_scripts/writes_common.py` | `_scripts/build_comedy.py` and `_scripts/build_essays.py`; shared `writes.css`. See AGENTS.md before importing or changing sources. |
| Reader engagement | `_scripts/engagement.py`, `assets/paper/engagement.{js,css}`, `assets/paper/share.js` | Viewer, prose/image readers, slides, and opted-in bespoke originals use one piece ID and share target. |
| Cartoon publisher | `_scripts/cartoon_publisher.py`, `_scripts/cartoon-publisher.applescript` | Installed `~/Applications/Publish Cartoon.app` calls the canonical script; its own worktrees and logs live under `~/.local/share/cartoon-publisher/`. |
| Automatic prose publisher | `_scripts/writes_publisher/publish_watcher.py`, its plist and release-folder README | Installed runtime `~/.local/bin/writes_publish_watcher.py`, LaunchAgent `com.ajin.writes-publisher`, state/logs under `~/.local/share/writes-publisher/`. Source edits require a held runtime update. |
| Municipal Coo | `_scripts/build_bird_coo.py`, its issue sources and bird-universe registry | Generated newspaper pages and the marked excerpt in avian-district. See AGENTS.md; do not edit generated issues. |
| Sitemap | `_scripts/build_sitemap.py` | `sitemap.xml`; commit dates supply `lastmod`. |

The `/wrote/` and `/writes/` indexes redirect to the unified Writing list. Their individual prose reader URLs and `/writes/feed.xml` remain supported. Moving those URLs is a separate change because the essay publisher and existing links depend on them.

The running writer is `strava_activity/adapters/site.py` in the sibling private repository. It stages only `content/stats.md`, `index.html` and `is/running/index.html`. The GitHub root workflow may subsequently update the sitemap. Keep these writers separate from Writing. Other Building projects retain their own source repositories and visual identities; consult `~/projects.md` before editing a published copy.

Do not treat removal from a catalog as deletion of a public page. The image build creates and updates readers but does not remove old reader directories. Before renaming or retiring an existing URL, trace links and publishing consumers, decide the intended redirect or retained page, and verify the result. Do not delete generated files speculatively.

## Building and checking

For an image addition, from the site worktree:

```sh
python3 _scripts/build_sections.py
python3 _scripts/build_root.py --root-only
python3 _scripts/build_sitemap.py
python3 -m unittest discover -s _scripts -p 'test_*.py'
python3 _scripts/build_sections.py --check
python3 _scripts/build_root.py --check-home
python3 _scripts/check_links.py
node --test _scripts/test_cartoon_swipe.js _scripts/test_cartoon_navigation.js
git diff --check
git status --short
```

For changes spanning prose or the full site, use the complete build sequence in [AGENTS.md](AGENTS.md). The CI checks in [.github/workflows/check-paper.yml](.github/workflows/check-paper.yml) verify generated files and publishing contracts. Normal builds must work without private exports.

For content-only additions using established layouts, visually check phone and desktop readers. Any new layout or stylesheet requires all three widths: 375, 768 and 1280px. Confirm complete artwork, readable captions or a working enlargement path, correct credit and accessible description, and no broken images or overflow. Follow the native links. For cartoon slides, run the Node gesture and async-navigation regressions. Check decoded-image swaps, rapid requests, Back/Forward, native enlargement and the no-JavaScript/error fallbacks. `assets/paper/cartoons.js` reuses the generated HTML without executing its scripts. It caches the displayed slide and its immediate neighbours, skips speculation on data-saving/2G connections and cancels obsolete work or departures. The entry alias shares the first slide cache via the generated `data-first-slide` attribute. The existing GA4 history-change measurement handles real slide views; prefetches execute no analytics, and no manual page-view events are added. The live verifier checks readers, collection scripts/assets, Home and Writing against deployed source. For changes to Home or the viewer, recheck the intended opener, Previous/Random/Next and affected archive links.

For a simple local preview without the optional review controls:

```sh
python3 -m http.server 8745 --bind 127.0.0.1
```

Then open `http://127.0.0.1:8745/is/writing/`. Use an available port and stop the server when that preview is no longer needed.

### Interactive release checks

- Keep the standalone implementation and its assets at one canonical route. For a viewer placement, set the entry's canonical `url` and embed `frame` under `entries` in `content/browse.json` and use the [category workflow](PUBLISHING.md#what-gets-featured). `group` selects the archive filter; `kind` labels the entry. For approved Building placement also add the cabinet entry in `content/building.json`. Use [A Life in Seasons](https://github.com/mobetter20/mobetter20.github.io/pull/273) and [Shelf Life](https://github.com/mobetter20/mobetter20.github.io/pull/274) as source examples, not templates to copy wholesale.
- Run `python3 _scripts/piece.py check` with [the category shared at preview](PUBLISHING.md#what-gets-featured) for each new work on the isolated feature branch. It rebuilds sections, viewer and sitemap and runs tests and link checks; it does not publish. Review generated changes, including any pager links. Check the first visit, a return and the new piece’s category. Keep unrelated curated selections unchanged.
- In a browser, exercise the primary interaction on phone and desktop, both standalone and in the viewer. Check keyboard and touch as applicable, assets and no-JavaScript behavior, and that the outer pager is distinct from controls inside the work. Confirm the intended archive and section links. Don't move or duplicate the masthead to fix an embed; see the [standalone footer and embed example](https://github.com/mobetter20/mobetter20.github.io/pull/281).
- Use the usual PR and Pages verification after approval. Recheck both public entry points and the assets the interaction actually uses. The read-only byte verifier does not follow every iframe or inspect assets loaded by game scripts; list the canonical and viewer routes explicitly and use a browser to catch what the byte check cannot.

#### Quick interactive preview

Before sharing a new or changed interactive preview, run the quick check with its real controls after [installing Playwright](#mobile-performance). Quick mode skips throttled timings. For a draft without a checkout, copy just `_scripts/check_interactive.py` and `_scripts/interactive_qa.py` from the same revision into a temporary `_scripts/` directory. Run from its parent. Registered pieces need the built site. Save optional HTML screenshot reports outside the checkout.

```sh
python3 _scripts/check_interactive.py breakfast-reading --quick --report /tmp/preview.html
python3 _scripts/check_interactive.py --draft /tmp/piece.html --quick --step '#play' '#playing' --motion '#stage'
```

- Use `--draft` with a trusted HTML file before registration. It checks only the standalone work. Use a self-contained file outside the repository or a path inside the checkout for local assets. The checker never edits the source or publishes a preview.
- For a new interaction, give `--step` the control selector and a selector that becomes visible only after the action. Repeat for more steps. Use `--motion` on a fixed region whose pixels should change within two seconds. Replace the sample selectors with the piece's own. Save repeatable steps in `STEPS` in `_scripts/interactive_qa.py` so future checks pick them up. Unscripted interactions are explicitly left for manual review.
- Registered works open in the real viewer and at their canonical URL at 375 × 620, 390 × 844, 768 × 1024 and 1280 × 800. External originals use the local copy only. The checker tests the pager's reachability and opens Next. It uses touch on the smaller screens and a mouse on desktop.
- Inspect failures for overflow, unreachable scripted controls, script errors, failed assets and navigation problems. Vertical story scrolling is allowed. Check clipping warnings against the design. Emulated Chromium checks still need a visual review for timing, composition and device-specific behavior. Start with the short summary. Open screenshots or trace a failing selector only when needed.

### Mobile performance

The standard build and `build_browse.py --check` cover every generated opening and the horizontal viewer catalogue. The batch command runs `check_turns.py --changed` for edited interactives. The release PR runs the full traversal even for a still cartoon or a change of order. The tests use a loopback server and block external traffic. Run the following for a viewer change.

```sh
python3 _scripts/check_turns.py --all
python3 _scripts/check_turns.py --slow
```

The first walks the ring by touch and checks each archive-only viewer. The second exercises a shorter route at 4 Mbps with 120 ms latency and a 2× CPU slowdown. Both test reversals, rapid turns, Share, history, reduced motion and interaction state. Check the [viewer instructions](VIEWER.md#adding-a-piece-to-the-horizontal-viewer) on a phone as well. A complete document can still be waiting for artwork. The preview picker must stay out of the release.

Run the batch check before committing. It measures changed interactive pieces registered in `content/browse.json` in both the 375 × 620 viewer and the standalone page. It detects added or changed frame and canonical paths and changes inside either directory. A change to the checker itself runs Wireless Charging as a replay test if no work changed. A change only to navigation order or generated wrappers doesn’t trigger a run. For shared assets, custom routes or a change already committed, name each affected slug explicitly.

Install Playwright in the Python environment used for publication. Use installed Chrome or Chromium, set `AJIN_CHROME` to a browser executable, or install the matching browser with Playwright. Ordinary cartoon and prose checks need no browser installation.

```sh
python3 -m pip install playwright==1.55.0
python3 -m playwright install chromium
python3 _scripts/check_interactive.py --list
python3 _scripts/check_interactive.py a-long-way-back
```

Pull requests repeat the layout and timing checks for changed works against their merge base. Each timing result is the median of three fresh Chromium contexts with 4 Mbps down, 120 ms latency and 2× CPU slowdown. The preview serves local files with compressed text and blocks outside traffic. It excludes neighbours requested after page load. The content time is the first contentful paint inside the work measured from navigation, so a masthead alone does not count. Load time is the browser load event. Neither guarantees the scene is ready to use.

Review missing paint, paint over 1.5 seconds, load over 2 seconds or more than 800 kB transferred for the opening. These are review targets. A timing outlier alone does not fail a release. Fix failed loads, missing frames and script errors. Inspect the opening and exercise the first action under throttling, including a quick swipe or scroll. Check that captions start with the art, later scenes arrive in time and reduced motion still works. Prefer lossless compression, prioritise the first scene and defer later assets. Keep original artwork, accessible fallbacks and intentional pauses intact. Record the result and any tradeoff in the PR.

## Analytics and test traffic

The shared GA4 loader is `analytics.js`, edited directly. It runs only at the exact production origins `https://ajin.im` and `http://ajin.im`; HTTP currently also serves the real site, and `www.ajin.im` redirects to the HTTPS canonical site. Local previews, file URLs, alternate hosts or ports, automated browsers (`navigator.webdriver`), and browsers whose opt-out storage cannot be read or updated are excluded before the Google script loads. The independent link-retargeting block still runs. The canonical BIC site's separate loader is not changed by this rule.

Ajin can exclude each personal browser by opening `https://ajin.im/?notrack` once. The flag applies to that browser and origin, not to every device or an account. Clearing site data or using a new private session can remove it. `?track` reverses the manual flag only; it never enables analytics in a preview or automated browser. If both query parameters appear, `notrack` wins.

Agent browser checks must install an origin-scoped init script that sets `_notrack=1` before navigation, and intercept Google Analytics and Google Tag Manager requests for the whole browser context. Fail the check if any tracking request is attempted. Cover `google-analytics.com`, `googletagmanager.com`, `analytics.google.com` and their subdomains. This also protects new tabs and checks against an older deployed script. Plain HTTP fetches used by `piece.py verify-live` do not execute JavaScript or create GA4 visits.

For an analytics release, run the Node regression in CI, then verify the deployed script bytes. In a fresh isolated browser context, exercise the live site with webdriver enabled and no opt-out flag: no Google request should be attempted. Also run a normal-visitor positive control with webdriver false, empty storage and Google endpoints blocked before navigation: the existing GA4 loader must be attempted exactly once, without sending any event. Exercise opt-out persistence/reversal, denied storage and independent navigation on an intercepted local fixture. Record this evidence in the release PR; routine CI keeps enforcing the loader's eligibility rules.

The GA4 property combines ajin.im, BIC and historical local previews. Restrict interpretation to the intended hostname. Engagement is evidence of activity, not verified readership; short cartoons can have legitimate short visits. Existing data cannot reliably identify every past owner or agent visit. Do not delete old data or exclude countries to make the numbers look cleaner. Any new report must earn its place beyond the existing GA4 reports and Explorations.

## Publishing and routine maintenance

1. Confirm which concrete preview Ajin approved for publication. Check publication dates and the final diff, run the required builds and visual checks, and commit only the intended work.
2. After publication approval, push the feature branch and open its PR. Follow the repository checks and approved merge workflow. Do not run the essay publisher or `publish.sh` to publish a preview branch.
3. Wait for Pages deployment and inspect the live changed pages, images and links before calling the release live. A pushed commit or green unit test is not deployment proof.
4. Record the verified result in the release PR and clean up only the release worktree when no longer needed. An isolated release does not require editing the canonical checkout. If synchronization is needed, first inspect canonical Git status and coordinate with the publishers; only fast-forward a safe checkout. Do not reset, stash or discard unrelated work to make it clean.

The essay publisher has its own maintenance gate and can publish approved Markdown independently. Read its README before altering it or manually editing its managed sources. Its production `--dry-run` can fetch, fast-forward the canonical checkout, rebase and push; it is not a harmless offline test.

| Path | Owner action and source | Outputs and proof | Recovery / boundary |
|---|---|---|---|
| Cartoons | Select image, title and alt in the app, or use its same publisher command with an approved title; catalog owns metadata | Home viewer, reader, Writing archive, collection/slides, sitemap; checked PR, successful Pages SHA and matching public bytes | Identical retry resumes; different existing content refuses. No Writing curation or canonical working-file writes. |
| Prose releases | Approved top-level Markdown with `publish: true`; managed essay source | Reader, archive and Atom feed; source/reader/archive proven at fetched remote tip | Status means pushed, not live-verified. Same-file edits keep URL; collisions/hand edits refuse. Canonical checkout must stay free of manual work. |
| Legacy comedy and curation | Explicit source edit or named slot swap | Regenerated readers/selection; PR checks and public verification | Preserve withdrawals and other pins. Medium import is explicit, never part of routine builds. |
| Shared deployment and analytics | Reviewed generator, template or loader change | Deterministic builds, link checks, Pages deployment and selected live bytes | Bot-generated root commits can follow a merge. Local/agent traffic stays excluded; no test GA events or extra analytics dashboard. |

`publish.sh` is the older prose watcher's push path. It stages the whole canonical tree, so it is not a general preview-release command. Preflight protects the starting tree; operationally, agents must use review worktrees and hold/drain the watcher before touching its managed canonical sources. The cartoon app uses its own checkout. The two tools deliberately have different completion signals, documented above, rather than pretending a Git push is deployment proof.

When changing publisher verification, install the reviewed runtime under its held/drained maintenance sequence and run its offline self-test before removing the hold. Routine content changes do not require a runtime reinstall. The verifier proves an exact unified-Writing archive link, source and reader; verify the installed copy and reloaded job after a runtime change.

Keep documentation focused: owner instructions in PUBLISHING.md, current rules in AGENTS.md, source ownership and significant changes here, exact diffs in Git. For investigation, use `git log --oneline`, `git show <commit>`, or `git log -- <path>`. Do not create a second exhaustive change log or describe planned work as implemented.

## Change record

### 2026-11-21: publishing and documentation audit

Audited the cartoon app, installed prose watcher, source/generator ownership, manual curation, deployment and analytics boundaries. Corrected stale curation in the release-folder instructions, the agent-only image workflow and Market's old panel description. PUBLISHING.md now covers adding, editing, featuring and withdrawing both prose and cartoons. The release-folder README has a tracked source, so its local copy can be checked rather than drifting independently.

The prose watcher had a check-then-write lock that could admit concurrent runs or steal a slow live run after 900 seconds, and duplicate-slug handling could still publish or adopt the first file. A persistent OS lock now covers the full tick; all members of a collision are excluded before reconciliation and must restart stability after resolution. Lost-state recovery now requires matching source, archive and reader at the fetched remote tip, so an old local copy cannot resurrect a withdrawn release's ownership record. Repeated ownership refusals produce one notification until the problem changes. Notifications/status now describe a pushed release and explicitly leave deployment unverified. The internal state schema, cadence and publishing route are unchanged. Regression, installed-runtime and post-install scheduled-tick evidence belongs in the release PR.

The cartoon publisher's compiled launcher/backend and live retry were checked in PR #251. Visual native-dialog testing remained unavailable because the Mac control tool failed. That limitation is not evidence of a publishing failure, but it must not be relabeled as completed UI verification.

### 2026-11-21: on-demand cartoon publisher

The native Publish Cartoon app collects a finished image, title and accessible description, then invokes `_scripts/cartoon_publisher.py`. Each upload has a content-derived job identity and isolated Git worktree under `~/.local/share/cartoon-publisher/`. An OS file lock prevents concurrent app launches; the persistent lock file is not evidence of a running process. Cancellation before Publish does not run the publisher.

The runner reuses `piece.py` for lossless preparation and checks, rejects unrelated changes, and opens or resumes its own PR. It saves the Seoul publication date before preparation, so a retry after midnight keeps the same release. It requires a successful newspaper validation check at the exact head SHA. If master advances, it merges that base into its own branch, reapplies only its image record, regenerates and checks again. Recoverable conflicts are limited to the catalog, known generated cartoon outputs, and this upload's own artwork and reader. An identical concurrent publication is reused; different pixels or metadata stop. The essay watcher and canonical working files are untouched.

Success requires a successful Pages deployment descending from the merge, generated-output agreement at that deployed commit, and matching public pages/assets. The state records the PR, source/deployed SHAs and verification result. Interrupted or failed releases remain saved; rerun the same image/title/description to resume. The runner restores only its known unfinished outputs before rebuilding from the saved upload, refuses unexpected edits, and clears a preparation lock only after its PID is confirmed dead. Merged releases are only verified again, never recreated. For an error, inspect that job's `state.json` and `publisher.log` before cleanup. Do not reset the canonical checkout, force-push, or discard a pending job. Public retraction stays deliberate and manual.

The launcher is installed in `~/Applications/Publish Cartoon.app` using the command in PUBLISHING.md. It points to the canonical script and needs the existing Python/Pillow, Git and authenticated GitHub CLI. No paid API, background schedule or analytics requests are involved. Git and the release PR carry the implementation and verification history.

### 2026-11-19: cartoon titles hidden by default

Removed the four existing visible-title overrides and applied the same default to individual readers, slides and the overview. Visible external headings now require Ajin’s explicit request. Titles, URLs, accessible names and sharing details remain intact, as do the original artwork and separate captions. The release PR records responsive, navigation and live checks.

### 2026-11-10: hand-picked Writing edition

Removed the growing automatic essay section and replaced Chekhov's Gun with “Dear Seoul,” in the existing brief slot. Chekhov's Gun and Randall Flagg remain in Browse all. Publication now updates the archive without changing the selected edition. Regression checks add a hypothetical newer essay through both the renderer and normal publisher build, verify the selection stays identical, and cover a missing selected source and the valid zero-essay case. Existing newspaper styles and the publisher's archive-link proof are unchanged.

### 2026-11-10: two Writing placements, approved correction

The previous release misread “one featured essay” as a page-wide limit and removed Randall Flagg from the top slot. Its tests reinforced that mistaken interpretation instead of checking the intended placements. Ajin approved the correction preview showing Randall Flagg above Scientist and Dear Seoul in Chekhov's former lower slot. Explicit top/brief pins and regressions now check both positions, retained archive entries and unchanged selection after a newer publication. The release PR records deployment and public-page verification.

### 2026-11-10: analytics collection safeguards

Local previews inherited the shared production loader, and browser review did not check for analytics requests. The browser-local opt-out alone also missed fresh agent contexts. This polluted audience measurement with testing activity; exact historical attribution is unavailable. The production-origin allowlist, automation guard and fail-closed opt-out handling prevent these paths from loading GA4. Node regressions, CI and mandatory browser network checks now cover both exclusion and the normal-visitor positive control. No existing GA4 data is deleted, and no reader-scoring dashboard or additional tracking events are introduced in this fix.

### 2026-11-09: published newspaper release

PR #220 (`bd123db`, followed by generated-root commit `0fed583`) brought Home, Writing, Building and Running into the approved structure. Writing uses a readable newest-first list; At the time, “10 Reasons Why You Shouldn’t Read This List” became unlisted with its reader still available; the later owner-approved withdrawal also retired its reader. Building contains BIC, omits Crossings, and puts omen.ops before Kenbaiki. Running remains accessible through Home’s mileage box rather than a masthead category. Individual prose URLs remain intact.

### 2026-11-09: image-piece preview, not published

- `482ab15`: added the image catalog, individual reader generation, unified Writing entries, full-size links and artwork credits. Replaced the generic footer credit in the preview. Added build checks so future regeneration preserves these pages.
- `8460ed9`: pinned the homepage to Austen after Ajin chose it as the representative piece. New uploads no longer become homepage candidates automatically.
- `ba58b51`: added Going to the Market and an explicit mobile panel option so its two captioned panels remain readable on phones without changing the original download.
- `92b0fdd`: added Children’s Museum and Just Checking the Weather. At this checkpoint, all 33 existing tests passed, 1,083 internal links across 179 pages had no broken links, and the new readers were checked at all three viewport widths. Native full-size links worked; the museum’s small labels need enlargement on a phone. The worktree was clean and the live checkout unchanged.
- Added this maintenance guide and linked it from AGENTS.md so another chat or agent can find the workflow and release boundary without reconstructing the conversation.
- Added When you grow up poor and the provisionally titled A gifted child. Optional visible titles now let words outside an image supply the setup, without repeating headings on the six earlier readers or changing the artwork. The existing readers retain their layout; Austen remains pinned. Verified all eight readers at 375, 768 and 1280px, all 34 tests passed, and 1,103 internal links across 181 pages had no broken links. Still a local preview.

### 2026-11-09: image release approved

Ajin approved publishing the reviewed cartoon batch after the previews, including the two external titles. At that checkpoint Austen remained the homepage lead. The earlier preview-only entries above are historical checkpoints, not a continuing hold on publication. Record the completed build, deployment and live-page checks in the release PR; inspect the actual public pages before reporting the release live.

### 2026-11-09: approved Home C and cartoon collection release

Approved scope: static Austen and caption at Home left, real Kenbaiki machine at right, smaller Running strip below, then email; no essay, comedy or Coo list on Home. The release adds the all-cartoon overview and native slide routes, with touch swipe as an enhancement over native arrows. Verification references are `_scripts/test_cartoon_collection.py`, `_scripts/test_cartoon_swipe.js`, the generated-page checks, sitemap rebuild and post-deploy `piece.py verify-live`. The release PR records the deployment and live checks.

### 2026-11-09: corrected Austen's archive position

The Austen piece was mistakenly left undated, placing it after all dated prose despite being published that day. Link-presence checks passed but did not catch this discovery problem. The asset/source first appeared in `0722caf` and was published through PR #220 on 2026-11-09. Setting that verified publication date places it after the seven newer cartoons and before the older prose. Future additions should verify archive position and release history before treating a date as unknown; Home's pinned selection and the reader URL stay the same.

### 2026-11-09: cycling and privilege cartoons

Added Do you cycle? and On privilege as individual readers and the newest entries in Writing. Both use lossless WebP assets with the original pixels preserved. The cycling comic uses the existing two-panel phone layout; On privilege has a visible external title that frames the joke. Neither is added to the homepage selection. This batch uses the existing catalog fields and reader templates; its release PR records the build, layout and live checks.

### 2026-11-09: repeatable publishing and the desk illustration

Added `_scripts/piece.py` and the short publishing recipe to remove repeated conversion, metadata editing and verification setup. Preparation refuses conflicting content, validates source data before replacement, compares decoded pixels and treats identical retries as no-ops. Checks run once per batch; live verification is read-only and cannot mistake a local build for deployment. Tests cover rollback, duplicates, preservation and stale public responses; CI installs the preparation dependency.

Mug Shot of My Desk now has its numbered-mug illustration before the prose. The optional `illustration` metadata is separate from imported text and preserved by slug during Medium refreshes; the reader adds the image, a short AI credit, native enlargement and social-image metadata. The article keeps its 2023-11-30 date, URL, text and archive position. Publication and live evidence are recorded in this change's release PR.

### 2026-11-10: writing selection and mistaken comment

Replaced the agent-selected Wish Depletion and Anger features with Ajin’s choices: Wife Evolves Into a Scarier Pokemon in the feature slot and Step on Me Please in the sidebar. Both former features remained in Browse all until the later owner-approved withdrawal. Standalone excerpts now come from their Markdown source, with no invented date or subtitle.

“My husband's been married only once…” was a Medium comment mistakenly imported as an article. The importer checked only exact title/body equality, so its truncated title escaped that check; a content-preservation test then incorrectly treated the comment as an expected article. Removed its one catalog record, generated reader and discovery links. Import now excludes its exact Medium ID, with a regression fixture that keeps a legitimate short article with an ellipsis title. The private export is untouched. This is a targeted correction, not a new heuristic for deleting short writing.
