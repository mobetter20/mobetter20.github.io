import contextlib
import io
import unittest
import check_interactive as perf


def catalog(path='/is/writing/story/'):
    return {'sequence': ['story', 'still'], 'entries': {
        'story': {'frame': path}, 'still': {'kind': 'Cartoon'}}}


class MobileChecks(unittest.TestCase):
    def test_standalone_draft_needs_only_the_checker_files(self):
        from pathlib import Path
        import shutil
        import subprocess
        import sys
        from tempfile import TemporaryDirectory

        with TemporaryDirectory() as tmp:
            root = Path(tmp)
            scripts = root / '_scripts'
            scripts.mkdir()
            for name in ('check_interactive.py', 'interactive_qa.py'):
                shutil.copyfile(Path(__file__).with_name(name), scripts / name)
            draft = root / 'new piece.html'
            draft.write_text('<button>Start</button>')
            selected = subprocess.check_output(
                [sys.executable, '_scripts/check_interactive.py', '--quick',
                 '--draft', draft.name, '--list'], cwd=root, text=True)
            self.assertEqual(selected.strip(), 'draft')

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

    def test_checker_only_changes_exercise_a_real_replay(self):
        data = catalog()
        data['sequence'].append('wireless-charging')
        data['entries']['wireless-charging'] = {'frame': '/is/writing/wireless-charging/'}
        runner = '_scripts/interactive_qa.py'
        self.assertEqual(perf.targets(data, data, [runner]), ['wireless-charging'])
        self.assertEqual(perf.targets(data, data, [runner, 'is/writing/story/art.webp']), ['story'])
        self.assertEqual(perf.targets(data, data, ['PUBLISHING.md']), [])

    def test_standalone_uses_canonical_route_and_detects_changes(self):
        data = catalog('/browse/original/story/#browse-view')
        work = data['entries']['story']
        work['url'] = '/is/writing/story/'
        self.assertEqual(perf.qa.standalone(work), ('standalone', '/is/writing/story/'))
        self.assertEqual(list(perf.selected(data, data, ['is/writing/story/img.webp'])), ['story'])
        self.assertEqual(list(perf.selected(data, catalog(work['frame']), [])), ['story'])

    def test_external_original_only_checks_local_copy(self):
        for source in ('https://other.example/story/', '//other.example/story/'):
            work = {'url': source, 'frame': '/browse/original/story/'}
            self.assertEqual(perf.qa.standalone(work), ('local copy', work['frame']))

    def test_summary_separates_manual_review_from_failures(self):
        row = perf.qa.Result('Story', 'viewer', (375, 620), notes=['possible clipping'],
                             action='Manual interaction check needed')
        out = io.StringIO()
        with contextlib.redirect_stdout(out):
            self.assertTrue(perf.qa.summarize('story', [row]))
            row.issues.append('missing artwork')
            self.assertFalse(perf.qa.summarize('story', [row]))
        for expected in ('REVIEW', 'Manual interaction check needed', 'FAIL', 'viewer 375'):
            self.assertIn(expected, out.getvalue())

    def test_html_escapes_draft_text_and_inlines_images(self):
        from tempfile import TemporaryDirectory
        from pathlib import Path
        row = perf.qa.Result('A & B', 'draft', (390, 844), issues=['<script>error</script>'],
                             shots=[('Opening', 'abcd')])
        with TemporaryDirectory() as tmp:
            path = Path(tmp) / 'out.html'
            perf.qa.write_report(path, [row], ['FAIL <example>'])
            markup = path.read_text()
        self.assertNotIn('<script>', markup)
        self.assertIn('A &amp; B', markup)
        self.assertIn('&lt;example&gt;', markup)
        self.assertIn('data:image/jpeg;base64,abcd', markup)
        self.assertIn('0 of 1 layout checks passed', markup)

    def test_already_visible_outcome_cannot_pass_a_step(self):
        from unittest.mock import Mock
        frame = Mock()
        frame.locator.return_value.is_visible.return_value = True
        with self.assertRaisesRegex(ValueError, 'already visible'):
            perf.qa.exercise(frame, 'draft', [('#play', '#done')], True, None, None)
        frame.locator.return_value.tap.assert_not_called()

    def test_frozen_artwork_fails_even_if_controls_change(self):
        from unittest.mock import Mock
        frame = Mock()
        image = frame.locator.return_value.screenshot
        image.return_value = b'unmoving'
        with self.assertRaisesRegex(ValueError, 'no visible motion'):
            perf.qa.check_motion(frame, '#scene')
        image.side_effect = [b'start', b'start', b'advanced']
        perf.qa.check_motion(frame, '#scene')
