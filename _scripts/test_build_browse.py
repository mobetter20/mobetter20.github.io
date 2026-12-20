"""Public viewer ordering and entry-point behavior."""
import json
import unittest
from unittest.mock import patch

import build_browse as browse


class ViewingSequenceTest(unittest.TestCase):
    def test_cartoons_use_dates_and_catalog_ties_instead_of_curated_rank(self):
        curated = ['opener', 'essay', 'pinned-comic', 'game']
        art = {slug: {'published_date': stamp} for slug, stamp in (
            ('older', '2026-12-07'), ('newer', '2026-12-08'),
            ('same-day', '2026-12-08'), ('undated', None),
            ('opener', '2026-11-28'), ('pinned-comic', '2026-11-30'),
        )}
        entries = dict.fromkeys([*curated, *art, 'archive-only-essay'])
        self.assertEqual(browse.viewing_sequence(curated, entries, art),
                         ['newer', 'essay', 'same-day', 'game', 'older', 'pinned-comic', 'opener', 'undated'])
        self.assertEqual(curated, ['opener', 'essay', 'pinned-comic', 'game'])

    def test_home_uses_the_same_catalog_sequence_as_the_viewer(self):
        saved = json.loads((browse.ROOT / 'content/browse.json').read_text())
        curated = saved['sequence']
        sequence, entries = browse.catalogue()
        self.assertEqual([slug for slug in sequence if not entries[slug].get('art')],
                         [slug for slug in curated if slug in entries and not entries[slug].get('art')])
        ordinary = [slug for slug in sequence if entries[slug].get('art')
                    and slug not in saved.get('cartoon_followups', {})]
        for left, right in saved.get('cartoon_swaps', []):
            if left in ordinary[1:] and right in ordinary[1:]:
                i, j = ordinary.index(left), ordinary.index(right)
                ordinary[i], ordinary[j] = ordinary[j], ordinary[i]
        ordinary_dates = [entries[slug]['day'] or "" for slug in ordinary]
        self.assertEqual(ordinary_dates, sorted(ordinary_dates, reverse=True))
        self.assertEqual(set(sequence) & {s for s, e in entries.items() if e.get('art')},
                         {s for s, e in entries.items() if e.get('art')})
        self.assertEqual(len(sequence), len(set(sequence)))
        with patch.object(browse, 'article', return_value='Opening piece') as article:
            self.assertEqual(browse.home(), 'Opening piece')
        article.assert_called_once_with(sequence[0], entries[sequence[0]], sequence, entries,
                                        home=True, share_image=entries["the-other-bird"]["art"]["image"])
        pager = browse.pager(sequence[0], sequence, entries)
        self.assertIn(f'href="{browse.route(sequence[1])}" target="_self" rel="next"', pager)
        self.assertIn(f'data-random="{",".join(sequence[1:])}"', pager)
        self.assertIn(f'rel="prev" data-piece-action="piece_previous" aria-label="Previous, {browse.h(entries[sequence[-1]]["title"])}"', pager)

    def test_synthetic_future_cartoon_is_reachable_without_editing_curated_source(self):
        sequence, entries = browse.catalogue()
        art = {s: e['art'] for s, e in entries.items() if e.get('art')}
        saved = json.loads((browse.ROOT / 'content/browse.json').read_text())
        curated = saved['sequence']
        future = 'unpublished-test-fixture'
        art[future] = {'published_date': '2099-01-01'}
        entries[future] = {'title': 'Fixture'}
        added = browse.viewing_sequence(curated, entries, art, saved.get("cartoon_followups"),
                                        cartoon_swaps=saved['cartoon_swaps'], spread_after=saved['spread_after'])
        self.assertEqual(added[0], future)
        self.assertEqual(set(added), set(sequence) | {future})
        self.assertEqual([slug for slug in added if slug in art][:2], [future, sequence[0]])
        self.assertEqual([slug for slug in added if slug not in art],
                         [slug for slug in sequence if slug not in art])
        for index, slug in enumerate(added):
            pager = browse.pager(slug, added, entries)
            prev_slug, next_slug = added[index - 1], added[(index + 1) % len(added)]
            self.assertIn(f'href="{browse.route(prev_slug)}" target="_self" rel="prev"', pager)
            self.assertIn(f'href="{browse.route(next_slug)}" target="_self" rel="next"', pager)

    def test_better_judgment_gap_survives_future_cartoons(self):
        saved = json.loads((browse.ROOT / 'content/browse.json').read_text())
        original, entries = browse.catalogue()
        art = {slug: entry['art'] for slug, entry in entries.items() if entry.get('art')}
        lead, follower = 'against-my-better-judgment', 'without-my-better-judgment'
        options = dict(cartoon_swaps=saved['cartoon_swaps'], spread_after=saved['spread_after'])
        for added in (0, 1, 5, 10, 18):
            with self.subTest(added=added):
                extra = {f'future-{i}': {'published_date': '2099-01-01'} for i in range(added)}
                complete_art = {**extra, **art}
                complete_entries = entries | {slug: {'title': slug} for slug in extra}
                seq = browse.viewing_sequence(saved['sequence'], complete_entries, complete_art,
                                               saved['cartoon_followups'], **options)
                ordinary = browse.viewing_sequence(saved['sequence'], complete_entries,
                                                    {k: v for k, v in complete_art.items() if k != follower}, **options)
                self.assertEqual([slug for slug in seq if slug != follower], ordinary)
                self.assertEqual(seq.index(follower) - seq.index(lead), 4)
                self.assertEqual(set(seq), set(original) | set(extra))
                self.assertIn(follower, browse.pager(lead, seq, complete_entries).split('data-random="')[1].split('"')[0].split(','))
        for removed, surviving in ((lead, follower), (follower, lead)):
            self.assertIn(surviving, browse.viewing_sequence(
                saved['sequence'], entries, {k: v for k, v in art.items() if k != removed},
                saved['cartoon_followups']))

    def test_spread_preserves_opening_and_places_extras_between_other_work(self):
        slots = ['a', 'story', 'b', 'about', 'bird', 'game', 'essay', 'c', 'end']
        art = {s: {'published_date': None} for s in 'abcde'}
        entries = dict.fromkeys([*slots, *art])
        order = browse.viewing_sequence(slots, entries, art, spread_after='bird',
                                        cartoon_swaps=[('b', 'c')])
        self.assertEqual(order, ['a', 'story', 'c', 'about', 'bird', 'b', 'game', 'd', 'essay', 'e', 'end'])
        # Missing or withdrawn swap partners must never hide a cartoon or replace Home.
        plain = browse.viewing_sequence(slots, entries, art, spread_after='bird')
        for pair in [('b', 'withdrawn'), ('a', 'b')]:
            self.assertEqual(browse.viewing_sequence(slots, entries, art, spread_after='bird',
                                                      cartoon_swaps=[pair]), plain)

    def test_withdrawn_former_opener_and_empty_art_catalog(self):
        self.assertEqual(browse.viewing_sequence(['removed', 'essay'], {'essay': {}}, {}), ['essay'])
        self.assertEqual(browse.viewing_sequence(['removed', 'essay'], {'essay': {}, 'new': {}},
                                                {'new': {'published_date': None}}), ['new', 'essay'])

    def test_about_appears_once_in_viewer_and_stays_out_of_masthead(self):
        sequence, entries = browse.catalogue()
        self.assertEqual(sequence.count('about'), 1)
        i = sequence.index('about')
        before, after = sequence[i-1], sequence[i+1]
        self.assertEqual(browse.route('about'), '/about/')
        self.assertIn('href="/about/" target="_self" rel="next"', browse.pager(before, sequence, entries))
        self.assertIn('href="/about/" target="_self" rel="prev"', browse.pager(after, sequence, entries))
        self.assertNotIn('id="item-about"', browse.archive(sequence, entries, "All"))
        page = browse.about_page(sequence, entries)
        for view in (browse.home(), page):
            header = view.split('<header', 1)[1].split('</header>', 1)[0]
            self.assertNotIn('href="/about/"', header)
            self.assertIn('href="/browse/archive.html"', header)
        self.assertIn('href="https://ajin.im/about/"', page)
        self.assertNotIn('utm_source', page)
        self.assertIn('rel="noreferrer">birds</a>', page)
        self.assertIn('data-piece-id="about"', page)
        self.assertIn(f'href="{browse.route(before)}" target="_self" rel="prev"', page)
        self.assertIn(f'href="{browse.route(after)}" target="_self" rel="next"', page)
        self.assertIn(f'data-random="{",".join(s for s in sequence if s != "about")}"', page)


class ArchiveNavigationTest(unittest.TestCase):
    def test_archived_store_keeps_its_viewer_outside_the_rotation(self):
        sequence, entries = browse.catalogue()
        slug = 'the-department-store'
        self.assertNotIn(slug, sequence)
        for view in ('All', 'Cartoons'):
            self.assertIn(f'href="{browse.route(slug)}"', browse.archive(sequence, entries, view))
        page = browse.article(slug, entries[slug], sequence, entries)
        self.assertIn('src="/is/writing/the-department-store/#browse-view"', page)
        self.assertIn(f'data-random="{",".join(sequence)}"', page)
        for current in sequence:
            self.assertNotIn(slug, browse.pager(current, sequence, entries))

    def test_bird_archive_and_individual_secondnest_entries(self):
        sequence, entries = browse.catalogue()
        archived = {slug for slug, item in entries.items()
                    if item.get("clipping") or slug.startswith("nest-court-proceedings")}
        self.assertEqual(len(archived), 10)
        self.assertTrue(archived.isdisjoint(sequence))
        archive = browse.archive(sequence, entries, "All")
        for slug in archived:
            self.assertTrue(entries[slug].get("archive_viewer"), slug)
            self.assertIn(f'href="{browse.route(slug)}"', archive)
        self.assertIn('perch-chat', sequence)
        self.assertIn('secondnest', sequence)
        for bird in ("pelican-55", "dove-52", "woodpecker-39", "egret-49"):
            slug = "secondnest-" + bird
            self.assertIn(slug, sequence)
            page = browse.article(slug, entries[slug], sequence, entries)
            self.assertIn(f'src="/is/writing/secondnest/?profile={bird}"', page)
            self.assertIn('href="/browse/secondnest.html" target="_self" class="full-link"', page)
            self.assertEqual(page.count('class="piece-share piece-engagement"'), 1)

    def test_full_archive_uses_a_current_label_and_accessible_heading(self):
        html = browse.archive(*browse.catalogue(), "All")
        self.assertIn('<span class="archive-current" aria-current="page">Archive</span>', html)
        self.assertIn('<main id="main" class="index archive-all" tabindex="-1"><h1 class="sr">Archive</h1>', html)
        self.assertIn('href="/browse/archive.html" target="_self" aria-current="page">All</a>', html)

    def test_archive_is_a_same_tab_link_from_formats_and_home(self):
        sequence, entries = browse.catalogue()
        archive_link = 'href="/browse/archive.html" target="_self">Archive</a>'
        for view in ("Cartoons", "Writing", "Interactive"):
            with self.subTest(view=view):
                html = browse.archive(sequence, entries, view)
                self.assertIn(archive_link, html)
                self.assertIn(f'<h1>{view}</h1>', html)
                self.assertIn(f'aria-current="page">{view}</a>', html)
                self.assertNotIn('class="archive-current"', html)
        self.assertIn(archive_link, browse.home())


class EngagementPlacementTest(unittest.TestCase):
    def test_home_and_tall_cartoon_share_the_stable_viewer(self):
        sequence, entries = browse.catalogue()
        for slug, page in ((sequence[0], browse.home()),
                           ("when-you-grow-up-poor", browse.article("when-you-grow-up-poor", entries["when-you-grow-up-poor"], sequence, entries))):
            with self.subTest(slug=slug):
                self.assertIn(f'data-piece-id="{slug}"', page)
                self.assertIn(f'data-share-url="https://ajin.im/browse/{slug}.html"', page)
                self.assertLess(page.index('</article>'), page.index('piece-share piece-engagement'))
                self.assertLess(page.index('frame foot'), page.index('piece-share piece-engagement'))
                self.assertLess(page.index('src="/analytics.js"'), page.index('src="/assets/paper/engagement.js?'))
                self.assertNotIn('data-share-url="https://ajin.im/"', page)

    def test_each_cartoon_shares_its_own_viewer_and_artwork(self):
        sequence, entries = browse.catalogue()
        for slug, item in entries.items():
            if not item.get("art"):
                continue
            with self.subTest(slug=slug):
                page = browse.article(slug, item, sequence, entries)
                url = f"https://ajin.im/browse/{slug}.html"
                image = item["art"]["image"]
                self.assertIn(f'property="og:url" content="{url}"', page)
                self.assertIn(f'property="og:image" content="https://ajin.im{image}"', page)
                self.assertEqual(page.count(f'data-share-url="{url}"'), 1)
                self.assertIn(f'data-share-id="{slug}"', page)
                self.assertIn('class="row-piece art-tail"', page)
                self.assertNotIn('data-like', page)

    def test_text_share_stays_next_to_the_reading_link(self):
        sequence, entries = browse.catalogue()
        slug = "farewell-to-the-fork"
        page = browse.article(slug, entries[slug], sequence, entries)
        row = page.split('class="row-piece text-tail">')[1].split('</div>')[0]
        self.assertIn('class="continue"', row)
        self.assertIn(f'data-share-id="{slug}"', row)
        self.assertEqual(page.count('data-share-url='), 1)

    def test_interactive_share_uses_stable_wrapper_and_the_existing_frame(self):
        sequence, entries = browse.catalogue()
        for slug in browse.IN_CONTENT:
            with self.subTest(slug=slug):
                page = browse.article(slug, entries[slug], sequence, entries)
                self.assertIn('data-browse-embed', page)
                self.assertIn('allow="web-share; clipboard-write"', page)
                self.assertNotIn('piece-share piece-engagement', page)
                self.assertIn(f'content="https://ajin.im/browse/{slug}.html"', page)
                self.assertIn(f'content="https://ajin.im/assets/paper/share-cards/{slug}.png"', page)


class LongOpeningTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.sequence, cls.entries = browse.catalogue()

    def test_same_words_is_directly_playable(self):
        slug = "obm-apparatus-4796"
        page = browse.article(slug, self.entries[slug], self.sequence, self.entries)
        self.assertIn('src="/browse/original/world/bureau/obm/apparatus-4796.html"', page)
        self.assertIn('interactive-with-footer', page)
        self.assertNotIn('Open full page', page)
        self.assertNotIn('piece_continue_reading', page)

    def test_apology_is_directly_playable(self):
        slug = "obm-apparatus-4795"
        page = browse.article(slug, self.entries[slug], self.sequence, self.entries)
        self.assertIn('src="/browse/original/world/bureau/obm/apparatus-4795.html"', page)
        self.assertIn('interactive-with-footer', page)
        self.assertNotIn('Open full page', page)
        self.assertNotIn('piece_continue_reading', page)

    def test_every_long_opening_has_one_destination_and_one_response_row(self):
        long = {s: item for s, item in self.entries.items()
                if item.get("long") and (s in self.sequence or item.get("archive_viewer"))}
        self.assertEqual(set(long), {
            "kenbaiki", "secondnest", "omen-ops", "passport-stamp-archive", "sky-over-seoul",
            "seoul-crushing", "seoul-every-few-years", "seoul-feed", "seoul-decode", "seoul-bakeries",
            "nest-court-proceedings", "nest-court-proceedings-pigeon", "nest-court-proceedings-starling",
            "obm-apparatus-4792",
        })
        self.assertEqual({s for s, item in long.items() if item.get("entrance_card")}, {"kenbaiki"})
        self.assertEqual({s for s, item in long.items() if item.get("website_link")},
                         {"seoul-crushing", "seoul-every-few-years", "seoul-feed", "seoul-decode", "seoul-bakeries"})
        for slug, item in long.items():
            with self.subTest(slug=slug):
                page = browse.article(slug, item, self.sequence, self.entries)
                self.assertNotIn("interactive-with-footer", page)
                self.assertIn('data-piece-surface="preview"', page)
                self.assertEqual(page.count('data-piece-action="piece_continue_reading"'), 1)
                self.assertIn(f'data-share-url="https://ajin.im/browse/{slug}.html"', page)
                self.assertEqual(page.count('class="piece-share piece-engagement"'), 1)
                label = item.get("website_link") or ("Enter" if item.get("entrance_card") else "Open full page")
                self.assertIn(f'<span>{browse.h(label)}</span><svg aria-hidden="true"', page)
                if item.get("website_link"):
                    self.assertIn(f'href="{item["url"]}" target="_blank" rel="noopener noreferrer"', page)
                    self.assertNotIn(f'/browse/read/{slug}.html', page)
                else:
                    self.assertIn(f'href="/browse/read/{slug}.html" target="_self"', page)
                if item.get("entrance_card"):
                    self.assertNotIn("<iframe", page)
                    self.assertIn('href="#main"', page)
                    for key in ("image", "phone"):
                        self.assertIn(item["entrance_card"][key], page)
                else:
                    self.assertIn(f'src="{browse.h(item["frame"])}"', page)

    def test_invalid_long_piece_sources_fail_the_build(self):
        slug = "kenbaiki"
        original = self.entries[slug]
        for frame in (None, "//another.example/", "https://another.example/", "relative"):
            with self.subTest(frame=frame), self.assertRaisesRegex(ValueError, "local frame"):
                browse.article(slug, dict(original, frame=frame), self.sequence, self.entries)
        with self.assertRaisesRegex(ValueError, "HTTPS destination"):
            browse.article(slug, dict(original, website_link="Visit"), self.sequence, self.entries)
        card = dict(original["entrance_card"], phone="/assets/missing.webp")
        with self.assertRaisesRegex(ValueError, "missing entrance card"):
            browse.article(slug, dict(original, entrance_card=card), self.sequence, self.entries)

    def test_build_writes_local_long_readers_and_preserves_essay_readers(self):
        from pathlib import Path
        from tempfile import TemporaryDirectory

        with TemporaryDirectory() as directory:
            root = Path(directory)
            browse.build(output_root=root)
            for slug in self.sequence:
                item = self.entries[slug]
                reader = root / "browse" / "read" / f"{slug}.html"
                if item.get("long") and not item.get("website_link"):
                    with self.subTest(slug=slug):
                        page = reader.read_text()
                        self.assertIn('class="steady-reader long-reader"', page)
                        self.assertIn(f'src="{browse.h(item["frame"])}"', page)
                        self.assertIn(f'href="/browse/{slug}.html" target="_self"', page)
                elif "Continue reading" in item.get("opening", ""):
                    page = reader.read_text()
                    self.assertNotIn("long-reader", page)
                    self.assertIn(f'src="{browse.h(item["url"])}"', page)
                else:
                    self.assertFalse(reader.exists(), slug)
