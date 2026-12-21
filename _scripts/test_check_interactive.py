import contextlib
import io
import unittest
import check_interactive as perf


def catalog(path='/is/writing/story/'):
    return {'sequence': ['story', 'still'], 'entries': {
        'story': {'frame': path}, 'still': {'kind': 'Cartoon'}}}


class MobileChecks(unittest.TestCase):
    def test_new_or_replaced_embeds(self):
        old = {'entries': {}, 'sequence': []}
        self.assertEqual(list(perf.selected(catalog(), old, [])), ['story'])
        self.assertEqual(list(perf.selected(catalog('/new/'), catalog(), [])), ['story'])

    def test_new_frames_outside_baseline_are_measured(self):
        old = catalog()
        new = catalog()
        new['categories'] = {'extra':'deep'}
        new['entries']['extra'] = {'frame':'/is/building/extra/'}
        self.assertEqual(list(perf.selected(new, old, [])), ['extra'])

    def test_asset_only_change_with_fragment(self):
        data = catalog('/is/writing/story/#browse-view')
        self.assertEqual(list(perf.selected(data, data, ['is/writing/story/art/one.webp'])), ['story'])

    def test_skip_unrelated_and_reordered(self):
        data = catalog()
        data['sequence'].reverse()
        self.assertEqual(list(perf.selected(data, catalog(), [
            'browse/story.html', 'is/writing/story-two/one.png', 'content/browse.json'])), [])

    def test_review_uses_medians_and_flags_missing_content(self):
        def result(samples):
            out = io.StringIO()
            with contextlib.redirect_stdout(out):
                perf.report('story', samples)
            return out.getvalue().startswith(('REVIEW:', '::warning::'))
        good = (400, 1100, 420, 'image')
        slow = (410, 3100, 420, 'image')
        self.assertFalse(result([good, slow, good]))
        self.assertTrue(result([slow, good, slow]))
        self.assertTrue(result([(None, 980, 300, 'image')]))
        self.assertTrue(result([(330, 1500, 940, 'image')]))
