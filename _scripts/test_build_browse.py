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
        curated = json.loads((browse.ROOT / 'content/browse.json').read_text())['sequence']
        sequence, entries = browse.catalogue()
        self.assertEqual([slug for slug in sequence if not entries[slug].get('art')],
                         [slug for slug in curated if slug in entries and not entries[slug].get('art')])
        self.assertEqual([entries[slug]['day'] or "" for slug in sequence if entries[slug].get('art')],
                         sorted((e['day'] or "" for e in entries.values() if e.get('art')), reverse=True))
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
        curated = json.loads((browse.ROOT / 'content/browse.json').read_text())['sequence']
        future = 'unpublished-test-fixture'
        art[future] = {'published_date': '2099-01-01'}
        entries[future] = {'title': 'Fixture'}
        added = browse.viewing_sequence(curated, entries, art)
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

    def test_withdrawn_former_opener_and_empty_art_catalog(self):
        self.assertEqual(browse.viewing_sequence(['removed', 'essay'], {'essay': {}}, {}), ['essay'])
        self.assertEqual(browse.viewing_sequence(['removed', 'essay'], {'essay': {}, 'new': {}},
                                                {'new': {'published_date': None}}), ['new', 'essay'])

    def test_about_is_linked_from_home_without_joining_the_work_sequence(self):
        sequence, entries = browse.catalogue()
        self.assertIn('href="/about/" target="_self">About</a>', browse.home())
        self.assertNotIn('about', sequence)
        page = browse.about_page(sequence, entries)
        self.assertIn('href="https://ajin.im/about/"', page)
        self.assertNotIn('utm_source', page)
        self.assertIn('rel="noreferrer">birds</a>', page)
        self.assertIn(f'href="{browse.route(sequence[-1])}" target="_self" rel="prev"', page)
        self.assertIn('href="/" target="_self" rel="next"', page)
        self.assertIn(f'data-random="{",".join(sequence)}"', page)


class ArchiveNavigationTest(unittest.TestCase):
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
    def test_home_and_tall_cartoon_footer_keep_the_canonical_piece(self):
        sequence, entries = browse.catalogue()
        for slug, page in ((sequence[0], browse.home()),
                           ("when-you-grow-up-poor", browse.article("when-you-grow-up-poor", entries["when-you-grow-up-poor"], sequence, entries))):
            with self.subTest(slug=slug):
                self.assertIn(f'data-piece-id="{slug}"', page)
                self.assertIn(f'data-share-url="https://ajin.im/is/writing/{slug}/"', page)
                self.assertLess(page.index('</article>'), page.index('piece-share piece-engagement'))
                self.assertLess(page.index('piece-share piece-engagement'), page.index('frame foot'))
                self.assertLess(page.index('src="/analytics.js"'), page.index('src="/assets/paper/engagement.js?'))
                self.assertNotIn('data-share-url="https://ajin.im/"', page)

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
