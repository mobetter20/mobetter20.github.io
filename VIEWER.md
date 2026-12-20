# How pieces open in the ajin.im viewer

The masthead and the Previous / Random / Next rail frame each work. Cartoons and writing appear directly on the page. Embedded works keep their own typography, interaction and scrolling.

Touch readers can swipe left for Next or right for Previous on all viewer openings, including inside same-origin frames and across the paging bar. `assets/browse/random.js` follows the existing paging links and warms adjacent cartoon images after load. Maps, sliders, text entry, horizontal scrolling and other drag surfaces keep their own gestures. Use `data-no-viewer-swipe` on any new custom drag region. Full readers and standalone works keep their own navigation. Swipe events use `piece_swipe_next` and `piece_swipe_previous` through the shared analytics opt-out.

## Swipe follow-up

- **Initial decision (December 14, 2026):** Keep visible Previous / Next buttons. Offer swipes as an optional shortcut for cartoons and prose previews, with no hint and no swipe capture inside interactive pieces. [Release #326](https://github.com/mobetter20/mobetter20.github.io/pull/326)
- **Revision (December 14, 2026).** Ajin found that the same swipe worked on one piece and stopped on the next. Scope the exceptions to controls that use the gesture. Keep the bottom bar swipeable on every viewer opening.
- **December 22 review.** Both swipe and session-aware Random shipped on December 14. Compare December 15–21 with December 7–13 in the GA4 property’s time zone, excluding launch day. For ajin.im mobile viewer sessions, report sample sizes, piece views per session and the share reaching a second distinct work if available. Treat changes in depth as a combined observation. Neither feature’s individual effect can be isolated by this comparison.
- Measure swipe adoption directly against button taps by direction on all viewer openings, separating interactive pieces if possible. There is no pre-launch swipe baseline. If available, compare the share of sessions using Random and check depth separately for sessions with and without a recorded `piece_random` event. These groups are self-selected. Flag small samples, incomplete data, traffic mix changes and exclusion limits.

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

**December 20, 2026 · Browsing order.** Home still opens on the newest cartoon. The first interactive invitation is Unobstructed Views. Keep Skip Silence → About → Pelican, 55 together. The three quieter pieces now open at separate points in the sequence. Previous, Next and swipes share this order. The archive still sorts by date and each unseen work retains equal eligibility for Random.

- In `content/browse.json`, each ordinary cartoon in `sequence` marks a slot. Fill slots newest first, preserving catalog order on ties. The viewer-only `cartoon_swaps` exchanges Of My Own Making and To Be Continued while both are available and neither opens Home. The swap moves with these works on future releases.
- As the catalog grows, `spread_after` preserves the opening mix through Pelican. Add extra cartoon slots between later non-cartoon works, starting where cartoons are sparsest and spacing new slots apart when tied. Keep the last transition back to Home clear. The Better Judgment follow-up is inserted separately after spacing.
- Place new interactive pieces and writing deliberately in `sequence`. Check the nearby phone openings for similar prompts and repeated setups. For example, keep Idle Mode apart from Little Moon because both start with a counter. Archive-only pages get updated navigation without joining the rotation.

- **About (December 20, 2026).** The introduction at `/about/` appears once in the sequence, initially after Skip Silence. Omit it from the masthead on every page. Route Previous, Next, swipes and Random to that same page. Keep the three lines intact and leave About out of the archive.

- **Better Judgment pair (December 15, 2026).** In `content/browse.json`, `cartoon_followups` puts **Without My Better Judgment** after **Against My Better Judgment**, with three intervening works where there is room. The lead moves with normal release order; the follow-up keeps the gap as future cartoons are added. Both are independent pieces in the archives and are equally eligible for Random. Do not add a link, label, or special Random rule between them.

- Keep destination links in the interactive footer in ink with the Archive typeface and a thin underline. Use ↗ for a new tab and → for the local reader. Writing links keep their red treatment.
- To keep a piece accessible through its original viewer and the archive while retiring it from browsing, remove its slug from the sequence and set `archive_viewer: true` on its entry.
- Edit the entry in `content/browse.json`. Its `frame` points to the local experience and its `url` to the original destination. On a long piece set `long: true`. The default is a live opening and local full reader. For an entrance card, supply `entrance_card` with `image`, `phone` and `line`. For an external destination, supply the `website_link` label and an HTTPS `url`. The renderer adds the new-tab arrow.
- `article()` and `long_opening()` in `_scripts/build_browse.py` render the opening. `full_reader()` uses the local `frame` for long pieces, including Bureau pieces whose original URL is on another domain. `build()` writes the local long-piece readers under `/browse/read/`. Essay readers use their existing layout. Edit the generator and catalogs, then rebuild. The copies under `browse/original/` are hand-maintained.
- `assets/browse/reader.css` keeps long openings at one screen height. One 44px row above the rail holds the destination on the left and Share on the right. Share uses the individual viewer URL. The local full reader gives the work the window width below a 44px return bar. The work itself can scroll.
- `assets/browse/embedded-navigation.js` sets `data-browse-opening` on the inner document of the viewer iframe (ID `piece`). It hides duplicate home signatures in that document. The full reader and standalone documents retain their way home. The ten light-ground adjustments apply to openings only. Shelf Life keeps the contrast between its table and answer cards. Felt Time keeps its dark mode. The Department Store keeps its cream artwork and a directory that fits the shared floor slot.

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
