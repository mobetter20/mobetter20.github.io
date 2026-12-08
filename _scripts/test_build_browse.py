"""Public viewer ordering and entry-point behavior."""
import json
import unittest
from unittest.mock import patch

import build_browse as browse


class ViewingSequenceTest(unittest.TestCase):
    def test_missing_cartoons_are_newest_first_without_reordering_curated_items(self):
        curated = ['opener', 'essay', 'pinned-comic', 'game']
        art = {slug: {'published_date': stamp} for slug, stamp in (
            ('older', '2026-12-07'), ('newer', '2026-12-08'),
            ('same-day', '2026-12-08'), ('undated', None),
            ('opener', '2026-11-28'), ('pinned-comic', '2026-11-30'),
        )}
        entries = dict.fromkeys([*curated, *art, 'archive-only-essay'])
        self.assertEqual(browse.viewing_sequence(curated, entries, art),
                         ['opener', 'newer', 'same-day', 'older', 'undated',
                          'essay', 'pinned-comic', 'game'])
        self.assertEqual(curated, ['opener', 'essay', 'pinned-comic', 'game'])

    def test_home_uses_the_same_catalog_sequence_as_the_viewer(self):
        curated = json.loads((browse.ROOT / 'content/browse.json').read_text())['sequence']
        sequence, entries = browse.catalogue()
        self.assertEqual(sequence[0], curated[0])
        self.assertEqual([slug for slug in sequence if slug in curated],
                         [slug for slug in curated if slug in entries])
        self.assertEqual(set(sequence) & {s for s, e in entries.items() if e.get('art')},
                         {s for s, e in entries.items() if e.get('art')})
        self.assertEqual(len(sequence), len(set(sequence)))
        with patch.object(browse, 'article', return_value='Opening piece') as article:
            self.assertEqual(browse.home(), 'Opening piece')
        article.assert_called_once_with(sequence[0], entries[sequence[0]], sequence, entries,
                                        home=True)
        pager = browse.pager(sequence[0], sequence, entries)
        self.assertIn(f'href="{browse.route(sequence[1])}" target="_self" rel="next"', pager)
        self.assertIn(f'data-random="{",".join(sequence[1:])}"', pager)
        self.assertIn(f'rel="prev" aria-label="Previous, {browse.h(entries[sequence[-1]]["title"])}"', pager)

    def test_synthetic_future_cartoon_is_reachable_without_editing_curated_source(self):
        sequence, entries = browse.catalogue()
        art = {s: e['art'] for s, e in entries.items() if e.get('art')}
        curated = json.loads((browse.ROOT / 'content/browse.json').read_text())['sequence']
        future = 'unpublished-test-fixture'
        art[future] = {'published_date': '2099-01-01'}
        entries[future] = {'title': 'Fixture'}
        added = browse.viewing_sequence(curated, entries, art)
        self.assertEqual(added, [sequence[0], future, *sequence[1:]])
        self.assertIn(f'href="{browse.route(future)}"', browse.pager(added[0], added, entries))
        self.assertIn(f'rel="next" aria-label="Next, {browse.h(entries[added[2]]["title"])}"',
                      browse.pager(future, added, entries))
