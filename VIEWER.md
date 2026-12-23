# How pieces open in the ajin.im viewer

The masthead and the Previous / Random / Next rail frame each work. Cartoons and writing appear directly on the page. Embedded works keep their own typography, interaction and scrolling.

Swipe left for Next or right for Previous. The masthead and rail stay in place. A short drag returns to the same piece. The bottom rail works on every opening. Use ordinary links for full readers and standalone destinations. Horizontal controls, maps, text entry, zoomed content and text selection keep their gestures. Put `data-no-viewer-swipe` on any custom region that needs a drag. An illustration drawn on canvas can still be swiped.

## Adding a piece to the horizontal viewer

The normal build generates `browse/turns.json` from the exact openings and order used for the static viewer pages. Never edit the file by hand. The source for a piece, its share address and its archive status stay the same. The viewer keeps up to three openings mounted. An immediate reversal to the previous neighbour should preserve progress and scroll position. A longer trip or Random may release the document. Keep permanent saves in the piece itself.

- Ordinary artwork and writing prepare beside the visible page. Interactive pieces open on arrival by default. Timed works and games with automatic starts should keep that default. Loading a nearby document must never count as a visit, play sound, change a save or advance a reveal.
- Keep loading transitions free of titles. If a turn is still waiting after 600 ms on the active page, pulse the three dots in sequence. Keep the dots still with reduced motion. Reveal the piece immediately when ready. A failed image or embedded page shows “This piece couldn’t load.” above **Try again**. Retry in place without another view or history entry. Preserve the screen reader announcements. Release checks hold requests open to inspect these states.
- Show Ajin a preview and wait for approval before publishing any new visible viewer element, including loading and recovery controls.
- After checking a local interactive in the actual viewer, set `"warm": true` on its `content/browse.json` entry only when it is safe to load before arrival. Check `window.frameElement?.closest('[inert]')` at startup and listen for `ajin:active` on the embedded document. Its Boolean detail reports arrival or departure. Suspend expensive work when hidden. Leave animation and input usable when opened standalone.
- Test in both directions at 375 × 620, including the actual artwork and the bottom rail. Use the largest essential result, check the way back or onward and verify intentional vertical scrolling. Confirm that a partial drag leaves progress intact. Inspect the first frame on a slow connection and try a fast reversal. The private preview's numbered picker is for review only.
- `assets/browse/turns.js` updates the current URL and the rail on a committed turn. Random uses the same session history as static visits. Share uses the active piece's permanent address. Only committed turns emit `piece_view`. Swipe actions use `piece_swipe_next` and `piece_swipe_previous` through the shared analytics opt-out. Native paging remains usable when the catalogue is missing or stale.

## Swipe follow-up

- **Initial decision (December 14, 2026):** Keep visible Previous / Next buttons. Offer swipes as an optional shortcut for cartoons and prose previews, with no hint and no swipe capture inside interactive pieces. [Release #326](https://github.com/mobetter20/mobetter20.github.io/pull/326)
- **Revision (December 14, 2026).** Ajin found that the same swipe worked on one piece and stopped on the next. Scope the exceptions to controls that use the gesture. Keep the bottom bar swipeable on every viewer opening.
- **December 22 review.** Both swipe and session-aware Random shipped on December 14. Compare December 15–21 with December 7–13 in the GA4 property’s time zone, excluding launch day. For ajin.im mobile viewer sessions, report sample sizes, piece views per session and the share reaching a second distinct work if available. Treat changes in depth as a combined observation. Neither feature’s individual effect can be isolated by this comparison.
- Measure swipe adoption directly against button taps by direction on all viewer openings, separating interactive pieces if possible. There is no pre-launch swipe baseline. If available, compare the share of sessions using Random and check depth separately for sessions with and without a recorded `piece_random` event. These groups are self-selected. Flag small samples, incomplete data, traffic mix changes and exclusion limits.

### Vertical swipes with no scroll

From the December 22, 2026 tracking release, `piece_swipe_up_no_scroll` and `piece_swipe_down_no_scroll` describe the **finger direction**. Up starts and ends at the bottom of every relevant scroller. Down starts and ends at the top. A work that fits on screen qualifies in either direction. The gesture must start on the active work, move at least 60 CSS pixels within 700 ms and travel at least twice as far vertically as horizontally. A scroll during the gesture disqualifies it, including inside a viewer frame or its outer sheet. Test both directions when adding custom controls. Mark gesture owners with `data-no-viewer-swipe`.

Each qualifying gesture produces one event using only the usual piece fields and analytics exclusions. Repeated gestures count separately. No coordinates or touch paths are sent. Ordinary scrolling, reserved gestures, controls and the navigation rail are excluded. Browser cancellations and controls covering the artwork can reduce coverage.

For the January 19 review, count first-time mobile viewer sessions with at least one upward event on the first piece before moving on. Compare the share reaching a second distinct piece and distinguish repeated attempts when event order is available. Keep downward swipes separate because pull-to-refresh is plausible. These events can also reflect checking for more content inside a piece. They do not establish intent or a preference for vertical navigation.

## Random during a visit

**[Issue and decision #329](https://github.com/mobetter20/mobetter20.github.io/issues/329) · December 14, 2026.** Random could return to a piece the reader had just seen. Give every unseen work an equal chance. Keep Likes independent and leave out topic matching and format quotas. A match can miss the reason someone enjoyed a piece, and new work should have the same chance without extra editorial steps. Revisit the mix if one format comes to dominate.

`assets/browse/random.js` uses the current rail and stores only seen piece IDs and the last activity time in this tab’s session storage. Visible Home, viewer and full-reader displays count once per ID, however reached. Standalone originals, embedded documents and preloads do not count. After 30 minutes without a display or Random draw, start fresh. After exhaustion, start another cycle excluding the current work. Without storage, draw uniformly from the rail. Native fallback links and manual revisits remain available.

**[Release #331](https://github.com/mobetter20/mobetter20.github.io/pull/331) · December 14, 2026.** We lifted the planned hold until December 22 so readers could avoid repeats immediately. The swipe review above accounts for both changes.

Run `node --test _scripts/test_browse_random.js` for changes to this behavior.

## Opening treatments

New interactive pieces play live in the viewer by default. If an entrance card would work better, propose it to Ajin and wait for her approval before using it.

| Treatment | What a reader sees | Where the link goes |
|---|---|---|
| Fits the frame | The original piece, immediately usable | The piece provides its own controls. |
| Live with a local full page | A live opening with **Open full page →** below it | A full-width reader in the same tab. **Back to browsing** returns to this piece. |
| Entrance card | A responsive still, title, one line and **Enter →** | The same full-width reader. The machine starts on entry. |
| Live with a website link | A live opening with one named external link below it | The original website or the particular piece, in a new tab. The viewer stays open. |

Ajin approved these placements on December 11, 2026.

- **Entrance card (1).** Kenbaiki.
- **Direct website link (5).** Seoul Crushing links to its homepage. The indicator feed, Decode the Korean web, Paris Baguettes in Seoul and Every Few Years each link to their own page on Seoul Crushing.
- **Local full page (10).** SecondNest, omen.ops, Passport Stamp Archive, the sky over Seoul, Dove v. Dove, District v. Pigeon, Starling v. Starling, and the Bureau apparatus pieces “How different are a romantic and a cynic?” (4792), “Why doesn't an apology undo it?” (4795) and “Why do small things from them hit so hard?” (4796).
- **Immediate play.** The other 24 embedded entries at release keep their existing openings, including the four Instrument Bus pieces, the seven Municipal Coo clippings and The Shape of Us.

**December 14 update.** “Why doesn’t an apology undo it?” (4795) now plays directly. Both outcomes and Repeat test fit the short phone viewer. Only the optional Test method needs more space when opened.

**December 14 update.** “Why do the same words carry different weight?” (4796) plays directly. The earlier full reader redirects to its viewer.

For a new embed, try the piece in the viewer. If its main content fits one screen, use the ordinary live frame. About 400px of inner scrolling, or an application with its own scrolling panels, is a reason to review it for a roomier view. Check what a reader can actually do on arrival before choosing a card.

## Source and navigation

**23 December 2026 · Shared order (B).** A returning reader may want to revisit an older piece in familiar company. The 22 December return planner prioritised unseen work and could move familiar pieces to the end. Ajin chose one sequence for everyone. The starting order preserves all 120 stops, including Floaters and Sillok, with Winter Flowers on Home.

- **Placement.** Preserve the baseline `sequence` and reviewed `categories` in `content/browse.json`. Use the [category workflow](PUBLISHING.md#what-gets-featured) before the first build. A newly published Opener goes first. Regular and Deep works get one named neighbour, selected by the editor or recorded by the builder. Archive-only works keep their own links. Dates and optional numeric `release_order` resolve the order of additions within a batch, higher first. Source order breaks ties.
- **Continuity.** Static pages, Home and `browse/turns.json` use the same order. A reader's previous visits never change Home, links or swipes. The old reading and route keys are ignored. Direct links, the browser history and session-aware Random keep their separate functions. Avoid reintroducing automatic redirects or recording reading history for navigation.
- **Publishing.** The builder records each new ID and its initial category in `_scripts/browse_releases.json`. It replays `insertions` in file order before filtering withdrawn and archived works. A null neighbour denotes a new lead. Never sort or discard the recorded insertions. A later role edit leaves placement intact unless it changes eligibility or the current lead needs replacing. Reconcile simultaneous releases by starting with the latest published record and rebuilding the additions. When abandoning a draft, discard only its unpublished record changes. Run `python3 _scripts/piece.py check` with [the category shared at preview](PUBLISHING.md#what-gets-featured) for each new work and verify the shared order after a fresh visit and with an old personalised route in storage.
- **Protected placements.** Keep Skip Silence → About → Pelican, 55 together. About appears once, including in Random, and stays out of the masthead and archive. Keep three works between Against My Better Judgment and Without My Better Judgment. Keep both follow-up works individually available through the archive and Random.

- Keep destination links in the interactive footer in ink with the Archive typeface and a thin underline. Use ↗ for a new tab and → for the local reader. Writing links keep their red treatment.
- Use the archive category to leave rotation. Keep `archive_viewer: true` for a dedicated opening outside the sequence.
- Edit the entry in `content/browse.json`. Its `frame` points to the local experience and its `url` to the original destination. On a long piece set `long: true`. The default is a live opening and local full reader. For an entrance card, supply `entrance_card` with `image`, `phone` and `line`. For an external destination, supply the `website_link` label and an HTTPS `url`. The renderer adds the new-tab arrow.
- `article()` and `long_opening()` in `_scripts/build_browse.py` render the opening. `full_reader()` uses the local `frame` for long pieces, including Bureau pieces whose original URL is on another domain. `build()` writes the local long-piece readers under `/browse/read/`. Essay readers use their existing layout. Edit the generator and catalogs, then rebuild. The copies under `browse/original/` are hand-maintained.
- `assets/browse/reader.css` keeps long openings at one screen height. One 44px row above the rail holds the destination on the left and Share on the right. Share uses the individual viewer URL. The local full reader gives the work the window width below a 44px return bar. The work itself can scroll.
- `assets/browse/embedded-navigation.js` sets `data-browse-opening` on the inner document of the viewer iframe (ID `piece`). It hides duplicate home signatures in that document. The full reader and standalone documents retain their way home. The ten light-ground adjustments apply to openings only. Shelf Life keeps the contrast between its table and answer cards. Felt Time keeps its dark mode. The Department Store keeps its cream artwork and a directory that fits the shared floor slot.

### Archive indicator review

**23 December 2026 · Option C deferred.** After ten new pieces have actually gone live under B, discuss whether a discreet indication of new work on Archive would help returning readers. No badge, additional navigation or personalisation is approved.

Start at zero with 239 previously published works. The 120-stop baseline includes About, which is excluded from the count. The remaining 120 previously archived works are recorded in `prior_archive`. Count each new ID in `published` once, including Archive-only publications. Changes to titles, dates, artwork, roles and navigation do not count. The build reports progress and flags the review from ten onwards. A branch shows a projected count. Confirm the tenth piece is live before reporting the milestone.

Review how often Home changed across those publications, how many consecutive additions were invisible on Home, and what the available ajin.im traffic data shows about returning visits and exposure to the new work. Report sample sizes and limits. Keep B alone if there is no convincing reason to add an indicator. Record Ajin’s decision here and set `reviewed` in the release record to the review date.

### Sillok

The [viewer piece](https://ajin.im/browse/sillok.html) embeds [the day view](https://sillok.ajin.im/day.html). The private Sillok Pages build makes this view and the standalone feed together. They load the same edition files and reader and use the same origin for Saved. Change stories, dates, labels, presentation and reader behaviour in that build. Keep the generated day.html in every release to mobetter20/sillok. No second export into this repository is needed.

The ajin.im frame at `/browse/original/sillok/` handles the viewer connection. Only the embedded Sillok window on its exact origin may announce readiness, relay horizontal gestures or report the three permitted actions. Vertical scrolling, dates, source panels and bookmarks belong to Sillok. The end of the reading day contains Continue and Share. An empty date keeps its notice and shows the preceding populated date under its own heading. Continue opens the following unread date in feed order.

For a release check, compare the versioned assets on the Sillok homepage and day.html. Test a first visit, opening a source, the link after the last story, and a date with no selection. Verify a cancelled drag and a turn in both directions inside the reader. Local PR tests block external requests, so their size and timing measurements cover only the viewer shell. Check the hosted reader separately.

## Checking a change

Run the publication checks in [AGENTS.md](AGENTS.md). The renderer tests cover route membership, destinations, reader sources and malformed catalog data. The maintenance guide describes [browser analytics isolation](MAINTENANCE.md#analytics-and-test-traffic).

Run the visual audit against a local server with separate terminals:

```sh
python3 -m http.server 8745 --bind 127.0.0.1
```

```sh
PLAYWRIGHT_CORE=/path/to/playwright-core node _scripts/viewer_audit.js http://127.0.0.1:8745
```

Set `CHROME` if Playwright needs a browser executable. The audit accepts loopback only. It measures each opening at phone, tablet and desktop widths, checks the entrance image and counts tracking attempts. Also exercise the destination links, both return paths, the ticket machine and the maps. For the Department Store, try the directory and every floor at 390×844, 1280×800 and 1440×900.

**Release verification, December 11, 2026.** On ajin.im, Chromium checked all 16 openings, all 11 local readers and both return paths at 390×844, 768×1024 and 1280×800. Each of the five external links opened a new tab and its destination returned HTTP 200. The other 24 embeds retained their frame dimensions. Phone-emulated taps bought and collected a Kenbaiki ticket, zoomed both maps and opened a passport stamp. The run recorded zero tracking attempts. Physical iPhone Safari and its native touch scrolling were untested. [Release PR](https://github.com/mobetter20/mobetter20.github.io/pull/308)

## Avian pieces · 18 December 2026

SecondNest and The Perch stay in rotation. The four single profiles use a local frame with a profile query and a collection link back to SecondNest. Keep each viewer’s own Share target. SecondNest picks a fresh opening from five profiles, preserves shared links and restores the reading order on a full-page round trip. The Perch starts with “Who left the bread?”. Karen Hawk remains a linked standalone page.

The three court records and seven Coo clippings retain archive viewers outside the sequence. Keep their direct links and historical readers working. The former Clerk page, Nest Court and calendar, Municipal Coo issues and Bird Docket stay available as archives. The Coo generator maintains the historical pages only.
