# Publishing and managing ajin.im

**Agents, start with placement.** When showing the publication preview or suggesting titles for each new work, [recommend a viewer category](#what-gets-featured) and explain where the piece would go. Ask about both choices in the same message.

Start here for routine additions and edits. [MAINTENANCE.md](MAINTENANCE.md) maps the source files, checks and recovery procedures; [AGENTS.md](AGENTS.md) records the site's design and editorial rules. Exact changes and release evidence live in Git and release PRs.

| What you want to do | Simplest route | What changes |
|---|---|---|
| Publish an essay or comedy prose | Put an approved Markdown release in `~/Documents/Ajin-Publishing/` | Its reader, Browse all and the prose feed |
| Publish a cartoon | Open `~/Applications/Publish Cartoon.app` | Its reader, Home viewer, Browse all and cartoon collection/slides |
| Publish an interactive cartoon, game or tool | Preview the standalone and viewer versions using the [interactive release path](#interactive-pieces) | Its own URL and approved placements; no change to the automatic publishers |
| Change the Writing selection | Name the piece and the slot to replace | Only the requested curated placement |
| Edit or withdraw existing work | Use the source/retraction guidance below | The existing piece; keep its URL for normal edits |

## Publish writing without an agent

Keep drafts in your private writing folder. Save only the approved release as a top-level `.md` file in `~/Documents/Ajin-Publishing/`, with this opening block followed by the text:

```markdown
---
title: Your piece title
publish: true
date: 2026-11-21
slug: your-piece-title
excerpt: A complete introductory sentence.
---

Your writing starts here.
```

Use the actual publication date. The date is metadata, not a scheduled release; putting the file in the folder can publish it even if the date is in the future. `title` and `publish: true` are required; `slug`, `date` and `excerpt` are optional, but keeping an explicit `slug` avoids changing the URL if you later retitle the piece. This is simple `key: value` metadata: do not add YAML quotes around values. The publisher assigns the internal ordering number.

Leave the Mac awake and connected. After the file stops changing, the watcher waits for stability, usually 5 to 10 minutes, then builds and pushes. **Its notice confirms a Git push, not a live page.** GitHub Pages deploys afterward. Visit the given URL to read the result; if it remains missing, see the troubleshooting table below. The cartoon app separately waits for and verifies its live result.

The writing folder does not upload local attachments. Use ordinary Markdown links to public URLs; `[[wikilinks]]` are rejected. Ask the agent when adding an illustration to prose. Both essays and comedy prose can use this release path; older Medium imports and the existing standalone comedy source remain in their current locations.

## Publish cartoons without an agent

Open **Publish Cartoon** in your Mac's Applications folder. Choose the finished image, confirm its title, write a short description of the scene and its words for screen readers, then click **Publish**. The title remains hidden above the artwork. Leave the app running until it gives you the checked live URL. It uses no AI and has no background watcher.

The app runs the existing image preparation, checks and GitHub release in its own worktree. It never edits the essay publisher or the canonical checkout. It waits for a successful deployment and checks public pages and artwork before saying the cartoon is live. If interrupted, repeat the same image, title and description to resume; an identical already-published cartoon is verified without another post. A different image or description under an existing title requires an explicit edit, not another upload.

Maintainer installation, after the source is committed on canonical `master`:

```sh
python3 _scripts/cartoon_publisher.py --install-app "$HOME/Applications"
```

The app launcher points to that checkout's script, so ordinary source updates take effect without rebuilding the launcher. The app derives its URL from the title. A title with no usable Latin characters needs a separate URL slug, which the image preparation command or an agent can supply. For [assisted releases](#publishing-with-an-agent), use `python3 _scripts/cartoon_publisher.py --image '/path/to/image.png' --title 'A title' --alt 'Scene and words.' --category-shared regular`. Do not use the launcher for previews: clicking Publish authorizes the public release. Cancelling before Publish makes no publishing changes.

## What gets featured

Everyone sees the same sequence. Keep the four editorial categories across formats. The Writing selection and Home share card stay independent. Archive keeps publication order.

| Category | Placement |
|---|---|
| Opener (`opener`) | A new Opener becomes Home for everyone. The previous opener follows it. |
| Regular (`regular`) | Join the main sequence at a chosen gap. The automatic placement is after six stops. |
| Deep discovery (`deep`) | Give work that needs more time a later gap, after at least ten stops. The default is after fourteen. |
| Archive only (`archive`) | Publicly available through the archive and its own links. Excluded from Previous, Next, swipes and Random. |

**Assisted releases of any format** follow the same editorial step.

1. With the preview or title options, name one category, explain why and give its effect on Home, the current neighbours or archive visibility. Check the latest order and protected groups before quoting a position. For example, “I’d put this in Regular at #7 after Wireless Charging because the chart rewards a second look. Which title would you like, and does that placement work?”
2. Use Ajin’s choice. A title letter alone selects only the title. If Ajin authorizes publication after seeing the recommendation and gives no different placement, carry it through. If placement never came up, ask before release, even for an already titled piece. Avoid asking again on edits or retries.
3. Pass the category actually discussed to the check below. Record the category in the release PR and include the checked position for manual releases. Confirm the live placement with the link. If the order changed, recheck any specific neighbour Ajin requested before merging.

- **Direct uploads** through the standalone Mac app and automatic prose folder keep Regular without a new prompt. The prose builder uses the published excerpt or opening paragraph when no custom introduction exists. Check the opening and Continue reading link.
- **Other placements** use the manual release path below. After adding the source on the feature branch, run `python3 _scripts/piece.py category SLUG opener` (or `regular`, `deep`, `archive`), then the usual batch check. This command changes only the editorial source. To use an exception from day one, prepare it before publication instead of triggering the automatic uploader first.
- **New interactive work** needs a viewer entry in `content/browse.json`. Leave the reviewed `sequence` alone.
- **Choose a gap** for an assisted Regular or Deep release by looking at its neighbours. Before building, you can add a mapping such as `"new-piece": "wireless-charging"` to `place_after` in `content/browse.json`. Automatic placement skips to the end of a protected group. Once a work joins, its position is recorded. Future builds keep earlier pieces in order.
- **Manual check** from a branch based on current `origin/master` runs as `python3 _scripts/piece.py check --category-shared SLUG=ROLE`. Repeat the flag for each new work. The flag verifies the choice against the viewer, including the default Regular slot. It does not set the category. Omit it for edits with no new works. If a preview already recorded the wrong placement, discard only the unpublished record changes and rebuild. Include the changes to `_scripts/browse_releases.json` with Home, the viewer pages and `browse/turns.json`. The cartoon and prose publishers handle this automatically. Check Home, the new piece’s neighbours and a return visit on a phone. Confirm that removing the additions from the new order restores the previous order exactly.
- **After the tenth publication**, flag the [Archive indicator review](VIEWER.md#archive-indicator-review) to Ajin. The count includes new Archive-only works. It excludes edits, rebuilds and reclassifications. Leave the interface unchanged pending that conversation.
- **Retiring from rotation** keeps the archive and published reader. For full withdrawal remove the work and its category, preserving historical placement IDs for other works that follow them. Check that the public entry, reader and links are gone.

[Viewer ordering and tests](VIEWER.md#source-and-navigation) explain publication order, protected groups and browser checks.

Writing has two independent essay slots: the top slot above Scientist currently shows **An Open Letter to Jensen Huang From His Leather Jacket**; the lower brief shows **A good time to be Randall Flagg.** The selected comedy features include **Wife Evolves Into a Scarier Pokemon** and **Step on Me Please**. The editorial baseline in `content/browse.json` stays fixed during routine releases.

A plain request such as “Replace the top essay with Dear Seoul; keep Randall Flagg below” is enough. No code instructions are needed. [The source map](MAINTENANCE.md#where-to-make-changes) identifies the exact controls for another session.

## Editing and removing work

- **Writing published from the release folder:** edit the same release file, keeping its `slug` and publication date. It republishes after the stability wait. Editing only a private draft does not update the site. If no explicit `slug` is present, add the current URL slug before changing its title.
- **Older writing or a hand-edited site source:** ask for the exact correction. The agent identifies its owning source; the automatic publisher deliberately refuses to overwrite independent edits.
- **Cartoon changes:** request the replacement image, title or description for the existing piece. The app is for new cartoons and identical retries; it refuses to overwrite different published content under the same title. For an artwork-only revision, keep the existing title, URL, publication date and surrounding metadata. Use a new asset filename and regenerate its displays and readers; see the [Domestic Archeology revision](https://github.com/mobetter20/mobetter20.github.io/pull/280).
- **Removal:** say whether to remove only the listing or also retire the direct URL. Deleting a local release file or setting `publish: false` does not remove an existing public page. Retraction includes stopping its automatic source from republishing it and checking links, feed and sitemap. Never delete only generated HTML.

## If publishing gets stuck

| Symptom | Meaning and next step |
|---|---|
| Cartoon app reports an interruption | Retry the same image, title and description. The saved release is reused. |
| Cartoon title already exists with different content | Request an edit to that piece; do not make a duplicate URL to work around the refusal. |
| Writing reports conflicting release files | Keep one release export per URL. Every file in that collision is held until it is resolved. |
| Writing has no notice after about 15 minutes | Check the Mac is awake, the file is top-level and has `publish: true`; ask the agent to inspect read-only status and existing logs. |
| Writing was pushed but the URL is missing or stale | Check the latest GitHub Pages deployment and public page. The push notice alone does not prove deployment. |
| Writing reports a hand edit or repository changes | Ask the agent to reconcile the source safely. Do not delete publisher state or force a retry. |

Neither workflow uses AI or needs Codex tokens when run directly. An agent remains useful for editorial decisions, illustrations, retractions and unusual failures.

## Publishing with an agent

Ajin can attach a finished cartoon and ask to publish. Use her chosen title or get her approval once before publishing; provide the accessible description and use the supplied image unchanged. For a single cartoon in the default Regular slot, after sharing that placement, use the **same publisher as the Mac app**, from the current checkout on the Mac with its installed Python:

```sh
python3 _scripts/cartoon_publisher.py --image '/path/to/approved.png' \
  --title 'Approved title' --alt 'Describe the scene and its relevant words.' --category-shared regular
```

Share the canonical live link only when the command confirms the deployment and the public image. If it fails, check whether the PR has already merged and inspect saved progress; resume with exactly the same approved inputs, rather than starting a second release. This command publishes: do not run it for a preview. Social posting is separate and never automatic.

## Viewer transitions

Publish through the existing catalogue. Rebuilding the viewer also writes `browse/turns.json`. Include this file whenever it changes. The cartoon publisher stages it and checks it against the deployed site. Release checks walk every stop and verify the archive-only exits.

For a new or edited piece, test the opening from both neighbours, a short cancelled swipe, a quick return and the bottom rail. At 375 × 620, use the piece through its largest essential state and check the control to continue or return. Let intentional reading scroll. Follow the [viewer guide](VIEWER.md#adding-a-piece-to-the-horizontal-viewer) for drag regions and safe loading. Timers, sound and saved progress must wait for the reader.

## Interactive pieces

Choose the permanent home by what the reader does, not by whether the page contains code. An interactive cartoon whose main job is to tell a joke or story belongs in **Writing** ([A Life in Seasons](https://github.com/mobetter20/mobetter20.github.io/pull/273)). A game or tool whose main job is to be played or used belongs in **Building** ([Shelf Life](https://github.com/mobetter20/mobetter20.github.io/pull/274)). Archive filters describe the work; they are not a second home. Confirm placement if it isn't clear. A URL under Writing does not by itself add a piece to the Writing section index or the still-cartoon collection.

Preview the canonical page and any requested viewer placement together. For a viewer placement, add its entry under `entries` in `content/browse.json`; don't add interactive work to the still-image catalog just to make it show up. The viewer supplies the masthead and navigation, so hide duplicate site branding inside the embed while retaining the standalone page's own discreet way home. Prefer a still fallback when a cartoon needs interaction to reveal its full artwork.

Run the [category check](#what-gets-featured) before committing. It automatically [checks interactive pieces](MAINTENANCE.md#interactive-release-checks) in four sizes and measures cold phone openings. For a draft, use `python3 _scripts/check_interactive.py --quick --draft /tmp/piece.html --report /tmp/review.html` before registering it. For a registered work, replace `--draft /tmp/piece.html` with its slug. Review the first drawing and first interaction in the phone viewer. Record the mobile results and explain any slow opening in the release PR.

Use the [maintainer checks for interactive work](MAINTENANCE.md#interactive-release-checks) and the [manual release steps](#manual-exception-path) after approval. Do not run the cartoon app or drop anything into the prose release folder to test this path.

For Sillok, use the [shared reader release](VIEWER.md#sillok). The one-day opening updates with the standalone Sillok Pages build. Keep a single catalogue entry and leave the manuscript and reader assets in the Sillok project.

## Fixed defaults for images

- New cartoons get their own reader and a newest-first Writing entry. Date defaults to today in Asia/Seoul; confirm it if a preview spans days. Future publication dates are rejected.
- New cartoons enter the archive. The viewer defaults to Regular unless another placement is set before the first build. Same-date releases use catalog order (new additions first); undated cartoons come after dated work within the cartoon ordering.
- Every catalog cartoon is surfaced through Writing, the overview and native slides. The viewer swaps prepared slides in place and warms only neighbouring artwork. Swipe is an optional touch enhancement; native arrows must remain sufficient without JavaScript or when enhanced loading fails.
- Preserve the complete image in lossless WebP with a clean filename, actual dimensions and pixel verification. The same batch check generates smaller screen copies automatically. Opening the art full size still uses the lossless original. Publish the intended artwork as supplied; the workflow does not add a byline to an unsigned image.
- Hide external titles on readers, slides and the cartoon overview by default, even when a title adds context. Use `--show-title` only when Ajin explicitly requests a visible heading. Supplying a title alone does not opt in. Keep titles in Writing, URLs, sharing metadata and accessible headings; preserve separate captions. Never infer panel divisions from aspect ratio.
- An illustration belongs to its existing article. Keep that article's title, text, publication date, URL and archive position.
- The still-cartoon credit appears only in the All Cartoons overview footer; do not add it again to individual pieces, slides, the viewer or archive. Existing reader styles and prose illustration credits apply. Routine additions do not require new design options or a review of the whole site.

## Manual exception path

Use this for local previews, custom presentation, batch releases, edits, or an investigated publisher limitation. For previews stop before committing, pushing, or publishing.

1. Check Git status. Reuse the review worktree on a fresh feature branch from current `origin/master`; leave the canonical checkout available for the essay publisher. Inspect the supplied art, use Ajin’s approved title for publication, and prepare its accessible description and any explicit presentation options.
2. For an image addition, run `add` or `illustrate` below for each image. Identical retries do nothing; conflicts stop without overwriting published content. Batch additions before checking.
3. Run `check` **once per batch** with [one category declaration per new work](#what-gets-featured), then `node --test _scripts/test_cartoon_swipe.js _scripts/test_cartoon_navigation.js` when cartoon navigation changes. The batch check rebuilds pages and sitemap, runs the test suite, checks generated output and internal links, and prints a short result. Inspect each changed reader on a phone and desktop. Use 375, 768 and 1280px for any new layout or stylesheet change. Confirm the joke is readable and complete; use the native enlargement link for fine detail.
4. Commit only this batch, push and create its PR. Run the existing PR checks. When publication is authorized, merge with the checked head SHA and wait for the latest Pages deployment, including any generated-root commit. Do not treat green tests or a pushed commit as a live release.
5. Update the review checkout to deployed `origin/master`, run `verify-live` for the changed readers, and inspect the public result. Record the release and checks in the PR. Clean up the release worktree and give Ajin the live links. Leave the canonical checkout alone during an isolated release. If it needs synchronization, follow the separate [maintenance procedure](MAINTENANCE.md#publishing-and-routine-maintenance).

For every agent browser review, install the origin-scoped `_notrack` init script and block Google Analytics / Google Tag Manager requests at the context level before the first live navigation. Verify zero attempted analytics requests; new tabs must inherit the guard. Local previews and webdriver browsers are also excluded by `analytics.js`. See [MAINTENANCE.md](MAINTENANCE.md#analytics-and-test-traffic) for the positive and negative controls required when changing that loader. The HTTP-only live verifier does not execute tracking code.

This path is not an exception to approval or Git safety. Changes to the schema, layout, publishing behavior or homepage selection need the usual broader review. Publication authorization persists within the agreed task; do not repeatedly ask for the same approval.

## Commands

Run from the site worktree. The preparation commands use Pillow, already installed on the current Mac. For a new environment: `python3 -m pip install -r _scripts/publishing-requirements.txt`.

```sh
python3 _scripts/piece.py add '/path/to/image.png' \
  --title 'A title' --alt 'Describe the scene and its relevant words.'

# Optional, only after inspecting the artwork:
# --slug stable-url --mobile-panels 2 --caption 'Separate caption'
# --date 2026-11-09
# --show-title only when Ajin explicitly asks to show the title above the art

python3 _scripts/piece.py illustrate '/path/to/image.png' \
  --slug mug-shot-of-my-desk --alt 'Describe the illustration.'

python3 _scripts/piece.py check --category-shared a-title=regular
node --test _scripts/test_cartoon_swipe.js _scripts/test_cartoon_navigation.js

# After deployment, using the checkout at the deployed commit:
python3 _scripts/piece.py verify-live /wrote/mug-shot-of-my-desk/ --wait 120
```

`add` and `illustrate` prepare assets and source data only. `check` regenerates local outputs. None commits, pushes, merges or deploys. `verify-live` only reads public pages: it compares reader, original and responsive image candidates, stylesheet, collection scripts/assets, Home and Writing bytes with the checkout using normal URLs. Include changed overview and slide routes in the command for a cartoon release. A stale response or mismatch fails; optional `--wait` bounds CDN-propagation retries. Browser review remains necessary for actual legibility.

If preparation reports a lock, check the PID in `content/.piece.lock`. Wait for an active preparation; remove a stale lock only after confirming its process ended. An identical complete asset left by an interrupted run is reused on retry, without overwriting it. A conflicting title, image or existing illustration requires a deliberate replacement, not another add command.

For source ownership, import behavior and unusual changes, see [MAINTENANCE.md](MAINTENANCE.md). Routine content additions are recorded by their catalog entries and release PRs; update the maintenance guide when the workflow or behavior changes.
