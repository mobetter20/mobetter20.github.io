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

## CSS / Layout Changes

Any change to padding, margin, width, max-width, grid, or flexbox layout requires verification at three widths before committing:

1. **Mobile** (375px) — check nothing overflows or misaligns
2. **Tablet** (~768px) — check breakpoint transitions
3. **Desktop** (1280px+) — check content is properly constrained

Before adding padding or margin to any element, check if that selector appears in a `@media` block — mobile overrides will stack with your change and cause double-padding or misalignment.

When changing a container's width or padding, inspect the computed width of the changed element AND the elements visually adjacent to it (above/below) to confirm they still align.
