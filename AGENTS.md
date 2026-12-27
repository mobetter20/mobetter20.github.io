# mobetter20.github.io

Static site hosted on GitHub Pages. Ajin's writing, cartoons, worlds and builds.

**North-Star:** A distinctive front door into Writing and Building, with Running as an occasional personal discovery in the viewer. Keep Writing's newspaper reading experience and complete artwork, Building's cabinet, and Running's journey as distinct worlds rather than flattening them into one house style.

## With the preview or title options

Before sharing a new or revised interactive HTML preview, run the [quick check](MAINTENANCE.md#quick-interactive-preview) and exercise the main action. Report any untested behavior.

For **each new ajin.im viewer piece**, recommend **Opener, Regular, Deep discovery or Archive only** to Ajin with the first publication preview or title suggestions. Give one reason and say where it would go in the current sequence. Ask about title and placement together. If the title is settled and placement was missed, raise it before publishing. Carry forward Ajin’s choice across retries. Never silently assume Regular. Follow the [category check](PUBLISHING.md#what-gets-featured) on every assisted release, including manual GitHub releases.

## Maintenance documentation

Start with [PUBLISHING.md](PUBLISHING.md) for adding writing or cartoons, editing existing pieces, changing curation and requesting withdrawals. Routine image preparation uses `_scripts/piece.py` and one batch check. Read [MAINTENANCE.md](MAINTENANCE.md) for source ownership, unusual changes or publishing behavior. Read [VIEWER.md](VIEWER.md) before changing how a piece sits in the `/browse/` viewer; it also holds any unfinished viewer work. Keep the guides current when behavior changes; routine content batches belong in the catalog and release PR, without rewriting a running inventory in the guide. Git records exact changes. Distinguish a local preview, a pushed branch and a verified live release. The cartoon app verifies public bytes; the automatic prose watcher reports a pushed release and does not verify Pages deployment. `CLAUDE.md` imports this file, so the same entry point applies across agents.

For a single cartoon in the default Regular slot, agents and the on-demand **Publish Cartoon** Mac app both use `_scripts/cartoon_publisher.py` around the same helper. It owns a separate worktree and release PR, preserves canonical and essay-publisher state, and confirms the deployed bytes before reporting success. State and resumable logs live under `~/.local/share/cartoon-publisher/`. Use Ajin’s chosen or approved title, and do not invoke the publishing command for a preview. See PUBLISHING.md for use and MAINTENANCE.md for recovery. There is no new watcher or AI service.

## Shared safeguards

- **Home (`/`)** uses one published order for every visitor. Follow [the category workflow](PUBLISHING.md#what-gets-featured) before building. A new Opener leads Home. Insert Regular and Deep works once, leaving earlier pieces in the same relative order. Keep Archive-only work out of the sequence. Preserve Ajin’s category choices and the separate Home share image. Stage `_scripts/browse_releases.json` with the generated pages. Check [the deferred Archive decision](VIEWER.md#archive-indicator-review) after ten new publications and flag it to Ajin in the release report when due. No indicator is approved. Test fresh and returning visits, direct links, Previous, Random, Next and Archive.

Use a separate worktree for development. Keep the canonical checkout on clean, fully pushed master for the essay publisher and running sync. Edit source data, templates and generators. Preserve existing artwork, reader URLs and custom designs. Keep the masthead and navigation unchanged unless the task calls for a change. Check layout changes at 375, 768 and 1280px.

Before any agent-controlled visit to the live site, set `_notrack=1` in an origin-scoped browser-context init script and block Google Analytics / Google Tag Manager requests at the browser-context level. Install these before the first navigation, including for new tabs. Assert that no tracking request was attempted. Some agent browsers report `navigator.webdriver=false`, so the webdriver guard is a second line of defence, not a substitute for isolating test traffic. For a normal-visitor positive control, use a fresh isolated context with every Google endpoint blocked; never send a real analytics event as a test. Keep navigation checks enabled even when analytics is off.

## Specific instructions by task

The files below carry the project rules for their subjects. Read each applicable guide before working on that part of the site. Paths inside the guides are relative to the repository root.

- [Design and typography](_scripts/agent-notes/design.md) for layout, CSS, branding, embeds, favicons or a new page design.
- [Sections and navigation](_scripts/agent-notes/sections.md) for changes to a section, archive, viewer, curation, sharing or reader behavior.
- [Generators and validation](_scripts/agent-notes/build.md) before manual builds, commits or releases and for changes to generators, sync or CI. The existing cartoon publisher handles routine Regular releases.
- [Images and titles](_scripts/agent-notes/images.md) for cartoons, panel layout or title visibility. Keep external titles hidden unless Ajin opts in. Never infer panel boundaries.
- [Essays and comedy](_scripts/agent-notes/prose.md) before editing essay sources, importing Medium, adding illustrations or working on the prose publisher.
- [Links and analytics](_scripts/agent-notes/links.md) for link, tab, tracking or browser testing work.
- [Coo, Avian Municipal District and Metro Cards](_scripts/agent-notes/projects.md) before touching those worlds or their tools.
