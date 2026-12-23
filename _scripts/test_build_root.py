"""Source mutation checks for the generated homepage and publisher proof."""
import importlib.util
import json
import re
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

import build_root
import build_essays
import build_writes
import home_catalog
import build_browse
import paper_site
import build_sections


class HomeBuildTest(unittest.TestCase):
    def test_essay_add_remove_and_rejections(self):
        original = build_essays.load_posts()
        baseline = build_root.expected_root()
        fixture = SimpleNamespace(slug="fixture-essay", title="A <new> essay", body_md="some words",
                                  order=100, date="2026-12-08", excerpt="A thought.")
        with patch.object(build_essays, "load_posts", return_value=original + [fixture]):
            added = build_root.expected_root()
        self.assertIn('fixture-essay', added)
        self.assertNotIn('fixture-essay', baseline)
        self.assertNotIn('A <new> essay', added)
        with patch.object(build_essays, "load_posts", return_value=[]):
            without_essays = build_root.expected_root()
        def home_art(doc):
            return doc.split('<body', 1)[1].split('<div class="reader-rail">')[0]
        self.assertEqual(home_art(without_essays), home_art(baseline))
        self.assertEqual(home_art(added), home_art(baseline))
        self.assertIn('dear-seoul', baseline)
        self.assertNotIn('dear-seoul', without_essays)
        self.assertEqual(home_catalog.essay_choices([]), [])   # essays may all be retracted
        for invalid in [[fixture, fixture], [SimpleNamespace(slug="bad/slug", title="bad")]]:
            with self.assertRaises(home_catalog.CatalogError):
                home_catalog.essay_choices(invalid)

    def test_building_add_remove_and_malformed(self):
        source = json.loads(paper_site.BUILDING_SOURCE.read_text())
        fixture = dict(title="Fixture", href="/fixture/", status="live", description="A new project.", collection=False, night=True)
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "building.json"
            path.write_text(json.dumps(dict(source, projects=source['projects'] + [fixture])))
            with patch.object(paper_site, "BUILDING_SOURCE", path):
                added = paper_site.render_building()
                self.assertIn('href="/fixture/"', added)
                self.assertIn('data-room="night"', added)
                path.write_text(json.dumps(source))
                self.assertNotIn('href="/fixture/"', paper_site.render_building())
                for bad in [dict(source, projects=[]), dict(source, projects=source['projects'] + [fixture,fixture]),
                            dict(source, projects=[dict(fixture, description='')]), dict(source, projects=[dict(fixture, night='dark')])]:
                    path.write_text(json.dumps(bad))
                    with self.assertRaises(ValueError):
                        paper_site.render_building()

    def test_stats_and_stale_home(self):
        with tempfile.TemporaryDirectory() as directory:
            stats = Path(directory) / "stats.md"
            stats.write_text(re.sub(r"^total_km:.*$", "total_km: 80000", build_root.STATS_PATH.read_text(), flags=re.M))
            output = Path(directory) / "index.html"
            with patch.object(build_root, "STATS_PATH", stats), patch.object(build_root, "INDEX_PATH", output):
                build_root.build(root_only=True)
                self.assertNotIn("80,000", output.read_text())
                self.assertEqual(output.read_text(), build_root.expected_root())
                build_root.check_home()
                output.write_text(output.read_text() + "stale")
                with self.assertRaises(build_root.StatsError):
                    build_root.check_home()

    def test_home_opens_with_an_approved_opener(self):
        output = build_root.expected_root()
        self.assertIn('class="steady-reader"', output)
        sequence, entries = build_browse.catalogue()
        self.assertIn(f'data-slug="{sequence[0]}"', output)
        self.assertEqual(entries[sequence[0]]["category"], "opener")
        self.assertIn('href="/browse/archive.html" target="_self"', output)
        self.assertIn(f'href="{build_browse.route(sequence[1])}" target="_self" rel="next"', output)
        if entries[sequence[0]].get('art'):
            self.assertIn('Illustrations generated with AI.', output)
        self.assertNotIn('/is/running/', output)
        self.assertNotIn('content="noindex', output)

    def test_daily_build_does_not_rewrite_sections(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            sections = root / 'is/writing/index.html'
            sections.parent.mkdir(parents=True)
            sections.write_text('untouched section')
            changes = {name:root / relative for name,relative in [
                ('INDEX_PATH','index.html'), ('RUNNING_INDEX_PATH','is/running/index.html'),
                ('READING_INDEX_PATH','is/reading/index.html'), ('LEARNING_INDEX_PATH','is/learning/index.html')]}
            with patch.multiple(build_root, **changes), patch.object(build_sections,'OUTPUT_ROOT',root):
                build_root.build()
            self.assertEqual(sections.read_text(), 'untouched section')
            self.assertEqual({str(p.relative_to(root)) for p in root.rglob('index.html')},
                {'index.html','is/running/index.html','is/reading/index.html','is/learning/index.html','is/writing/index.html'})

    def test_unified_archive_tracks_essay_registry(self):
        baseline = build_sections.expected_sections()['is/writing/index.html']
        image_count = len(paper_site.image_pieces.load_catalog()['pieces'])
        comedy_count = len(paper_site.comedy_items())
        self.assertEqual(baseline.count('<li data-kind='), comedy_count + image_count + len(build_writes.collect_items()))
        original = build_essays.load_posts()
        fixture = SimpleNamespace(slug='new-essay', title='New essay', body_md='Words', date='2099-01-01', excerpt='A thought.', order=max(post.order for post in original) + 1)
        with patch.object(build_essays, 'load_posts', return_value=original + [fixture]):
            added = build_sections.expected_sections()['is/writing/index.html']
            home = build_root.expected_root()
        self.assertEqual(added.count('<li data-kind='), baseline.count('<li data-kind=') + 1)
        selection = baseline.split('<section id="selection"')[1].split('<section id="all"')[0]
        added_selection = added.split('<section id="selection"')[1].split('<section id="all"')[0]
        archive = added.split('<ol id="writing-list"')[1].split('</ol>')[0]
        self.assertEqual(selection, added_selection)
        self.assertIn('href="/writes/new-essay/"', archive)
        self.assertLess(archive.index('/writes/new-essay/'), archive.index('/writes/dear-seoul/'))
        top = re.search(r'<section class="recent-essays".*?</section>', selection, re.S).group(0)
        self.assertEqual(top.count('<article '), 1)
        self.assertIn('href="/writes/an-open-letter-to-jensen-huang-from-his-leather-jacket/" target="_blank" rel="noopener"', top)
        self.assertNotIn('/writes/the-dislike-button-and-the-rise-of-bad-engagement/', top)
        self.assertNotIn('/writes/dear-seoul/', top)
        self.assertLess(selection.index('class="recent-essays"'), selection.index('class="edition-story edition-lead"'))
        brief = re.search(r'<article class="edition-story edition-brief">(.*?)</article>', selection, re.S).group(1)
        self.assertIn('href="/writes/the-dislike-button-and-the-rise-of-bad-engagement/"', brief)
        self.assertLess(selection.index('class="edition-pair"'), selection.index('class="edition-bottom"'))
        self.assertNotIn('/writes/dear-seoul/', selection)
        self.assertEqual(selection.count('>An Open Letter to Jensen Huang From His Leather Jacket</a>'), 1)
        self.assertEqual(selection.count('>A good time to be Randall Flagg.</a>'), 1)
        self.assertEqual(archive.count('href="/writes/dear-seoul/"'), 1)
        self.assertEqual(archive.count('href="/writes/an-open-letter-to-jensen-huang-from-his-leather-jacket/"'), 1)
        self.assertEqual(archive.count('href="/writes/the-dislike-button-and-the-rise-of-bad-engagement/"'), 1)
        self.assertNotIn('/wrote/i-am-chekhov-s-gun-and-i-have-free-will/', selection)
        self.assertEqual(archive.count('href="/wrote/i-am-chekhov-s-gun-and-i-have-free-will/"'), 1)
        self.assertNotIn('/writes/new-essay/', home)
        self.assertNotIn('/writes/new-essay/', baseline)
        self.assertEqual(baseline.count('Browse all writing'),1)
        self.assertLess(baseline.index('Browse all writing'),baseline.index('class="edition-main"'))

    def test_missing_selected_essay_never_selects_a_replacement(self):
        for slot, slug in [('top', paper_site.WRITING_TOP_ESSAY_SLUG),
                           ('brief', paper_site.WRITING_BRIEF_ESSAY_SLUG)]:
            with self.subTest(slot=slot):
                essays = [item for item in build_writes.collect_items() if item['slug'] != slug]
                with self.assertRaisesRegex(ValueError, f'Writing {slot} selection refers to missing essay: {slug}'):
                    paper_site.render_writing(essays)
        selection = paper_site.render_writing([]).split('<section id="selection"')[1].split('<section id="all"')[0]
        self.assertNotIn('recent-essays', selection)
        self.assertNotIn('edition-bottom', selection)
        self.assertNotIn('/writes/', selection)
        self.assertIn('wife-evolves-into-a-scarier-pokemon', selection)

    def test_archive_uses_full_publication_dates_and_editorial_exclusions(self):
        output = paper_site.render_writing([])
        archive = output.split('<ol id="writing-list"')[1].split('</ol>')[0]
        slugs = re.findall(r'href="/wrote/([^/]+)/"', archive)
        medium, standalone = paper_site.build_comedy.load_posts()
        expected = [post.slug for post in sorted(medium, key=lambda post: post.date, reverse=True)]
        self.assertEqual(slugs, expected + [post.slug for post in standalone])
        self.assertNotIn('10-reasons-why-you-shouldn-t-read-this-list', archive)
        self.assertFalse((build_root.ROOT / 'wrote/10-reasons-why-you-shouldn-t-read-this-list/index.html').exists())
        self.assertNotIn('celebrating-men-in-marriage', archive)
        self.assertFalse((build_root.ROOT / 'wrote/celebrating-men-in-marriage/index.html').exists())
        self.assertLess(archive.index('/is/writing/austen-at-work/'), archive.index('/wrote/'))
        self.assertLess(archive.index('/is/writing/cest-la-vie/'), archive.index('/wrote/'))
        self.assertLess(archive.index('/is/writing/thought-time-insight/'), archive.index('/wrote/'))
        catalog = paper_site.image_pieces.load_catalog()
        austen = next(piece for piece in catalog['pieces'] if piece['slug'] == 'austen-at-work')
        undated = {**austen, 'slug': 'undated-fixture', 'published_date': '',
                   'href': '/is/writing/undated-fixture/', 'featured': False}
        with patch.object(paper_site.image_pieces, 'load_catalog', return_value={
                **catalog, 'pieces': [*catalog['pieces'], undated]}):
            fixture_archive = paper_site.render_writing([]).split('<ol id="writing-list"')[1].split('</ol>')[0]
        self.assertEqual(re.findall(r'href="([^"]+)"', fixture_archive)[-1], undated['href'])
        essays = build_writes.collect_items() + [dict(slug='older',title='A older',date='2024-02-10'),
                  dict(slug='year-only',title='B year',date='2024'),
                  dict(slug='newer',title='Z newer',date='2024-02-20')]
        with_essays = paper_site.render_writing(essays).split('<ol id="writing-list"')[1].split('</ol>')[0]
        self.assertLess(with_essays.index('/writes/newer/'),with_essays.index('/writes/older/'))
        self.assertLess(with_essays.index('/writes/older/'),with_essays.index('/writes/year-only/'))
        self.assertLess(with_essays.index('/writes/year-only/'),with_essays.index('/wrote/'))

    def test_building_curation_preserves_unlisted_route(self):
        output = paper_site.render_building()
        titles = [c.title for c in paper_site.load_building()]
        self.assertEqual(len(titles),12)
        self.assertIn('href="/is/building/shelf-life/"', output)
        self.assertEqual(titles[:5],['Bureau of Interior Conditions','Seoul Crushing','Instrument Bus','Bird to Bird','omen.ops'])
        self.assertLess(output.index('omen.ops/'),output.index('kenbaiki'))
        self.assertNotIn('/crossings/',output)
        self.assertTrue((build_root.ROOT / 'is/building/crossings/index.html').is_file())
        self.assertNotIn('machine-routes',output)
        footer = output.split('<footer')[1]
        self.assertNotIn('href="/"',footer)

    def test_felt_time_uses_building_and_interactive_viewer(self):
        seq, entries = build_browse.catalogue()
        piece = entries['felt-time']
        self.assertEqual(piece['group'], 'Interactive')
        self.assertNotIn('art', piece)
        self.assertEqual(piece['frame'], '/is/building/felt-time/#browse-view')
        cabinet = [c.title for c in paper_site.load_building()]
        self.assertEqual(cabinet[cabinet.index('Shelf Life') + 1], 'Felt Time')
        # Cabinet neighbors stay together there, but the viewer spaces these activities out.
        self.assertEqual(seq.count('felt-time'), 1)
        self.assertGreater(seq.index('felt-time'), seq.index('shelf-life') + 1)
        self.assertIn('id="item-felt-time"', build_browse.archive(seq, entries, 'Interactive'))
        self.assertNotIn('id="item-felt-time"', build_browse.archive(seq, entries, 'Cartoons'))

    def test_writing_publisher_refreshes_root(self):
        essays = build_writes.collect_items()
        fixture = dict(slug='new-essay', title='New essay', date='2099-01-01', excerpt='A thought.', order=max(item['order'] for item in essays) + 1)
        baseline = paper_site.render_writing(essays).split('<section id="selection"')[1].split('<section id="all"')[0]
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            with patch.object(build_writes, "WRITES_ROOT", root / "writes"), patch.object(build_root, "INDEX_PATH", root / "index.html"), patch.object(build_sections, "OUTPUT_ROOT", root), patch.object(build_writes, 'collect_items', return_value=[fixture, *essays]), patch.object(build_browse, 'build') as browse_build:
                build_writes.main()
                build_root.check_home()
                browse_build.assert_called_once_with()
            writing = (root / 'is/writing/index.html').read_text()
            self.assertEqual(writing.split('<section id="selection"')[1].split('<section id="all"')[0], baseline)
            self.assertIn('href="/writes/new-essay/"', writing.split('<ol id="writing-list"')[1])

    def test_native_navigation_and_resolved_template(self):
        output = build_root.expected_root()
        self.assertNotIn("{{", output)
        self.assertIn('target="_self"', output)
        self.assertNotIn("localhost", output)
        preview = re.search(r'property="og:image" content="https://ajin.im([^"]+)"', output)
        self.assertIsNotNone(preview)
        self.assertTrue((build_root.ROOT / preview.group(1).lstrip('/')).is_file())

    def test_publisher_requires_pushed_archive_source_and_reader(self):
        spec = importlib.util.spec_from_file_location("watcher", Path(__file__).parent / "writes_publisher/publish_watcher.py")
        watcher = importlib.util.module_from_spec(spec)
        sys.modules[spec.name] = watcher
        spec.loader.exec_module(watcher)
        remote_revision = "a" * 40
        def git(*args, **kwargs):
            value = "source" if args[:1] == ("show",) else ""
            if args == ("rev-parse", "origin/master"):
                value = remote_revision
            if args == ("show", f"{remote_revision}:is/writing/index.html"):
                value = self.writing
            return subprocess.CompletedProcess(args, 1 if args == self.failure else 0, value, "")
        with patch.object(watcher, "git", git):
            self.failure = None
            teaser = '<a href="/writes/fixture/">Fixture</a>'
            self.writing = teaser
            self.assertIn("Writing archive entry", watcher.verify_published({"fixture": "source"}))
            self.writing = teaser + '<ol id="writing-list"><li>' + teaser + '</li></ol>'
            self.assertIsNone(watcher.verify_published({"fixture": "source"}))
            self.assertIn('source is not', watcher.verify_published({"fixture": "edited source"}))
            self.failure = ('cat-file', '-e', f'{remote_revision}:writes/fixture/index.html')
            self.assertIn('reader is not', watcher.verify_published({"fixture": "source"}))
            self.failure = ('merge-base', '--is-ancestor', 'HEAD', remote_revision)
            self.assertIn('not contained in origin/master', watcher.verify_published({"fixture": "source"}))


if __name__ == "__main__":
    unittest.main()
