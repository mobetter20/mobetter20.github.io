# The viewer: how pieces sit inside ajin.im

Read this before changing `/browse/` pages, adding an interactive piece, or restyling an embed. [AGENTS.md](AGENTS.md) holds the site-wide design rules, and this file covers only the viewer.

**Status (2026-12-11):** Stage 1 complete. Ajin approved the mix for all 16 pieces. Stage 2 is awaiting live verification. Stage 3 follows that check.

## How to pick this up

1. Read this file, then the Analytics section of AGENTS.md.
2. Check open PRs before editing. On 2026-12-11, #288 touched `content/browse.json` and MAINTENANCE.md, and #302 touched AGENTS.md and MAINTENANCE.md.
3. Work in a worktree from `origin/master`. An untracked file in the canonical checkout stops the essay publisher and the running sync.
4. Start at the first unchecked stage below. Tick it off here in the same PR.
5. If something here no longer matches the code, trust the code and correct this file.

## How it works now

`_scripts/build_browse.py` generates every viewer page. Never edit `browse/*.html` by hand. `browse/original/` is different: those are hand-kept copies, safe to edit.

| Part | Where |
|---|---|
| Page layout: masthead, piece, Previous / Random / Next | `article()` in `_scripts/build_browse.py`; `.steady-reader` in `assets/browse/reader.css` |
| Essay "Continue reading" page | `full_reader()`, written to `/browse/read/<slug>.html` |
| Which pieces appear, and what each one embeds | `content/browse.json` (`frame` is what loads in the viewer, `url` is the permanent home) |
| Links inside an embed that lead to the homepage | `assets/browse/embedded-navigation.js` |
| Like and Share | `_scripts/engagement.py`; rules in MAINTENANCE.md |

A piece can tell it is in the viewer in two ways. Some use a `#browse-view` hash with `id="browse-view"` on `<html>` and `:target` CSS, which applies with no flash. Any same-origin piece can also check `window.frameElement?.hasAttribute('data-browse-embed')`.

## What Ajin has already decided

Don't reopen these without asking.

- **Approved release mix.** Kenbaiki uses an entrance card. Five Seoul Crushing entries open live and link straight to their original websites in a new tab. The ten other long pieces open live with one same-tab link to a full-width local reader. Each destination sits left of Like/Share, above the pager.

- **Play on arrival.** A piece should be felt immediately, in its own style. In the December homepage work, text-and-link previews of interactive pieces were turned down, and so was an extra click before a cartoon.
- **No size jumping.** The frame keeps one size from piece to piece.
- **The masthead and the Previous / Random / Next bar stay as they are.**
- **No second ajin.im inside the viewer.** The outer masthead is the way home.
- **Each piece keeps its own art direction.** Fix how it sits in the frame, not how it looks.
- **The December 2026 audit led to a yes on:** a separate full-page view for the long pieces, plus the three fixes in Stage 1. Entrance cards were part of that yes, but they conflict with "play on arrival", so Stage 1 compares them with a live version before anything ships.

## Which treatment a piece gets

| Type | Test | Treatment |
|---|---|---|
| Native | Cartoon or writing | Drawn directly on the page. No change. |
| Fits | An embed whose main content fits one screen | Live in the frame. No change. |
| Long | An embed that scrolls more than about 400px, or has its own scrolling app layout | Live opening plus a full page (planned) |

Use the same test for new pieces. A few pixels of overflow is not "long". It is usually the Like/Share row.

**Long (16):** `kenbaiki`, `secondnest`, `omen-ops`, `passport-stamp-archive`, `sky-over-seoul`, `seoul-crushing`, `seoul-feed`, `seoul-decode`, `seoul-bakeries`, `seoul-every-few-years`, `nest-court-proceedings`, `nest-court-proceedings-pigeon`, `nest-court-proceedings-starling`, `obm-apparatus-4792`, `obm-apparatus-4795`, `obm-apparatus-4796`

**Fits (23):** every other embed in `content/browse.json`, including the seven Coo clippings.

## What the audit found

Measured 2026-12-11 on all 39 embeds, in headless Chromium against a local copy.

| Problem | Evidence |
|---|---|
| Long pieces scroll inside a window, and the window scrolls too | 15 pieces scroll 424 to 6,283px inside a 652px frame at 1280x800. Seoul Feed scrolls inside its own panels. 37 of 39 viewer pages also scroll 44px outside the frame to reach Like/Share. |
| There is no roomier view | `full_reader()` uses the same 864px column: 864x701, against 864x652 in the viewer. Long pieces don't have one at all. |
| A second ajin.im link | 10 embeds have one. Metro Match shows it on arrival. The others put it further down. |
| The Department Store is clipped | At 1280x800 the ground-floor directory hides the tagline and cuts off the 1F row. |
| Light backgrounds that nearly match the page | Page is `#fffefa`. See the table in Stage 1. |

Phones mostly hold up: the frame is 370x728 on a 390x844 screen. Not tested: touch scrolling in Safari on iPhone.

Re-measure at any time with the server running from the worktree:

```sh
python3 -m http.server 8745 --bind 127.0.0.1
PLAYWRIGHT_CORE=/path/to/node_modules/playwright-core node _scripts/viewer_audit.js http://127.0.0.1:8745
```

The script refuses any address that isn't local, blocks Google, and fails if a tracking request was attempted.

## The plan

### Stage 1: preview

- [x] Built and reviewed the phone comparison and three fixes.

**Fix 1. Hide the second ajin.im link.** In `embedded-navigation.js`, when the frame is the viewer's (`frame.id === "piece"`), hide links that lead to the site's homepage, using the test already in that file. Hide any leftover text around the link, such as "Made by". Leave `/browse/read/` pages and standalone pages alone: they still need a way home. Don't edit the pieces. Metro Match is generated, and Bird to Bird is pinned by checksum.

**Fix 2. The Department Store.** Edit the `#browse-view:target` CSS in `is/writing/the-department-store/index.html`. The tagline and all six floor rows must show at 1280x800, 1440x900 and 390x844. Check every floor, since they share the same slot. The Like/Share row below the buttons is meant to be there.

**Fix 3. Backgrounds.** Match the page colour inside the viewer only. If matching erases a piece's own panels or depth, leave that piece and note it here.

| Piece | Now | How |
|---|---|---|
| Shelf Life, Felt Time, Idle Mode, Living in the Future Tense | `#f6f4ef`, `#f8f7f4`, `#f7f6f1`, `#fcfaf5` | `#browse-view:target` already works |
| A Life in Seasons | `#ffffff` | Add the `browse-view` id and hash. Wait for #288, which edits the same entry. |
| who's asking, label | `#f6f3ed`, `#fdfaf6` | Edit `browse/original/bus/*/opening.html` |
| Four Seoul pieces | `#fafafa` | Edit the copies in `browse/original/seoul/` |

Leave The Department Store (its cream is part of the drawing), Bird to Bird (pinned) and the Coo's newsprint grey.

**Samples.** Build both versions for Kenbaiki (a machine to play), SecondNest (a long read) and Every Few Years (an essay with charts), so Ajin can compare them:

```
A. Live opening (recommended)        B. Entrance card
+------------------------------+     +------------------------------+
| ajin.im              Archive |     | ajin.im              Archive |
|------------------------------|     |------------------------------|
|                              |     |                              |
|   the real piece, playable   |     |     still of the piece       |
|   right away, as today       |     |                              |
|                              |     |     Title, one line          |
|------------------------------|     |     Enter ->                 |
| Open full page ->    (like)  |     |                      (like)  |
|------------------------------|     |------------------------------|
| <- Prev     Random    Next ->|     | <- Prev     Random    Next ->|
+------------------------------+     +------------------------------+

Both lead to the same full page:
+----------------------------------------------------+
| <- Back to browsing                                |
|----------------------------------------------------|
|        the piece, edge to edge, its own scroll     |
+----------------------------------------------------+
```

| | Live opening | Entrance card |
|---|---|---|
| For | Keeps play on arrival. No stills to make. Like/Share becomes visible. Removes the outer scroll. | One clean screen with no inner scroll. |
| Against | The frame is about 44px shorter on these 16 pieces. The piece can still scroll inside the frame. | An extra click. 16 stills to keep current. Close to a design Ajin turned down. |

The 44px row is a deliberate exception to the "take no permanent space from the iframe" rule in MAINTENANCE.md. It applies to long pieces only. If Ajin picks A, record the exception there.

### Stage 2: roll out

- [ ] Verify the approved release on ajin.im. Kenbaiki gets the entrance card. The five Seoul Crushing openings each get one direct website link. The remaining ten long pieces open live and offer a local full-page reader.

1. `content/browse.json`: add `"long": true` to the 16 entries.
2. `article()`: for long pieces, put the new row below the iframe and drop `interactive-with-footer`, so the outer page stops scrolling. Keep Like/Share and the `/browse/<slug>.html` share link. Use the `preview` surface name.
3. The "Open full page" link uses `target="_self"` and the existing `piece_continue_reading` event. Adding an event would also mean changing `analytics.js` and GA4.
4. `full_reader()`: for the 11 pieces with local readers, embed `item["frame"]`, **not** `item["url"]`. For eight of them `url` is another website (seoulcrushing.com or propagandaformyself.xyz), and embedding it would break Back to browsing and the same-origin scripts.
5. The long-piece full page needs its own body class: full width (`--sheet: 100%`), a 44px top bar, no rim. Don't change the essay reader.
6. `build()`: write `/browse/read/<slug>.html` for the ten live-local pieces and Kenbaiki.
7. Don't disable scrolling inside a piece. Several reveal content further down.
8. Add tests to `_scripts/test_build_browse.py` for items 2, 4 and 6.

### Stage 3: document

- [ ] Rewrite "How it works now" to match what shipped, move anything still useful out of the plan, and delete the plan. Git keeps the history. Update MAINTENANCE.md if a rule changed.

## Done means

- On long pieces, the destination link is visible on arrival at 390x844, 768x1024 and 1280x800, and `.surface` doesn't scroll.
- Each of the 11 local full pages is as wide as the window. "Back to browsing" and the browser's Back button both return to the same piece.
- The other 24 embeds (including The Shape of Us, added since the audit), the masthead and the bottom bar measure the same before and after. Run `viewer_audit.js` both times.
- No viewer embed shows an ajin.im link. The standalone pages still do.
- Tried on a real iPhone or the iOS Simulator: scrolling, the machine in Kenbaiki, the maps.
- The validation list in AGENTS.md passes, and the audit script reports zero tracking requests.
- After publishing, the live pages were opened and checked. A merged PR is not proof.
