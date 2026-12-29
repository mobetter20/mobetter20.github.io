"""Public viewer ordering and entry-point behavior."""
import json
import unittest
from unittest.mock import patch

import build_browse as browse


class ViewingSequenceTest(unittest.TestCase):
    def test_turns_match_every_standalone_opening(self):
        sequence, entries = browse.catalogue()
        manifest = json.loads((browse.ROOT / 'browse/turns.json').read_text())
        self.assertEqual(sequence, manifest['sequence'])
        self.assertEqual(set(manifest['pieces']), set(sequence) |
                         {s for s, e in entries.items() if e.get('archive_viewer')})
        for slug, piece in manifest['pieces'].items():
            with self.subTest(slug=slug):
                path = browse.ROOT / piece['url'].lstrip('/')
                wrapper = (path / 'index.html' if path.is_dir() else path).read_text()
                self.assertIn(piece['html'], wrapper)
                self.assertIn('assets/browse/turns.js?', wrapper)
                self.assertEqual(piece['url'], browse.route(slug))
                self.assertNotIn('<script', piece['html'])
                if piece['warm']:
                    self.assertIn('data-browse-embed', piece['html'])
                    self.assertNotIn(slug, ('idle-mode', 'little-moon'))

    def test_sillok_day_has_one_canonical_reader(self):
        sequence, entries = browse.catalogue()
        item = entries["sillok"]
        self.assertEqual(item["url"], "https://sillok.ajin.im/")
        self.assertEqual(item["frame"], "/browse/original/sillok/")
        page = browse.article("sillok", item, sequence, entries)
        self.assertNotIn("opening-actions", page)
        self.assertNotIn("interactive-with-footer", page)
        self.assertNotIn("piece-share piece-engagement", page)
        source = browse.ROOT / item["frame"].lstrip("/")
        bridge = (source / "index.html").read_text()
        self.assertIn("https://sillok.ajin.im", bridge)
        self.assertIn("/day.html", bridge)
        self.assertFalse(list(source.glob("edition.*")))
        self.assertFalse(list(source.glob("records-*")))

    def test_reviewed_membership_and_permalinks(self):
        seq, entries = browse.catalogue()
        saved = json.loads((browse.ROOT / 'content/browse.json').read_text())
        self.assertEqual(set(saved['categories']) - set(entries), set(), "Unknown category ID")
        self.assertEqual(set(seq), {s for s, p in entries.items() if p.get('category') != 'archive'})
        self.assertEqual(len(seq), len(set(seq)))
        self.assertEqual(entries[seq[0]]['category'], 'opener')
        self.assertNotIn('about', saved['categories'])
        self.assertNotIn('data-home-visit', browse.home())
        self.assertIn('data-piece-id="' + seq[0] + '"', browse.home())
        for slug in seq:
            page = browse.pager(slug, seq, entries)
            self.assertIn('rel="prev"', page)
            self.assertIn(f'href="{browse.route(seq[(seq.index(slug)+1) % len(seq)])}" target="_self" rel="next"', page)
            self.assertIn('data-random="' + ','.join(s for s in seq if s != slug) + '"', page)
        for slug in ('the-open-house', 'farewell-to-the-fork',
                     'new-finding-on-animal-intelligence-politician-can-t-perceive-time-beyond-term-limit'):
            self.assertTrue(entries[slug]['archive_viewer'])
            self.assertIn(f'href="{browse.route(slug)}"', browse.archive(seq, entries, 'All'))
        for slug in ('who-is-mom-s-friend-s-son', 'book-a-romantic-trip-out-of-my-hair'):
            self.assertNotIn(slug, seq)

    def test_new_cartoon_and_prose_join_without_moving_the_first_four(self):
        original, _ = browse.catalogue()
        catalog = browse.image_pieces.load_catalog()
        cartoon = dict(catalog['pieces'][0], slug='fresh-cartoon', published_date='2099-02-01')
        article = dict(slug='fresh-article', title='A </script> test', date='2099-01-01',
                       excerpt='Read <this> & that.', order=10000)
        records = browse.build_writes.collect_items()
        with patch.object(browse.image_pieces, 'load_catalog', return_value=dict(
                catalog, pieces=[cartoon, *catalog['pieces']])), patch.object(
                browse.build_writes, 'collect_items', return_value=[article, *records]):
            seq, entries = browse.catalogue()
            self.assertEqual(seq[:4], original[:4])
            self.assertEqual([s for s in seq if s in original], original)
            self.assertLess(seq.index('fresh-cartoon'), seq.index('fresh-article'))
            self.assertEqual(set(seq), set(original) | {'fresh-cartoon', 'fresh-article'})
            self.assertEqual(entries['fresh-cartoon']['category'], 'regular')
            self.assertNotIn('A </script> test', browse.home())
            page = browse.article('fresh-article', entries['fresh-article'], seq, entries)
            self.assertIn('Read &lt;this&gt; &amp; that.', page)
            self.assertIn('href="/browse/read/fresh-article.html"', page)

    def test_many_releases_and_withdrawals(self):
        import browse_order as policy
        current, items = browse.catalogue()
        saved = {'sequence': current}
        for n in (0, 1, 5, 10, 18, 55, 160):
            extra = {f'future-{i}': dict(category=('regular','opener','deep','archive')[i%4],
                                        day='2099-01-01', release_order=i) for i in range(n)}
            record = self.record(current, items)
            seq = policy.shared_order(saved, items | extra, record)
            self.assertEqual([s for s in seq if s in current], current)
            openers = [s for s in extra if extra[s]['category'] == 'opener']
            self.assertEqual([s for s in seq if s in openers], openers[::-1])
            self.assertEqual(seq[0], openers[-1] if openers else current[0])
            self.assertEqual(seq.index(policy.PAIR[1])-seq.index(policy.PAIR[0]), 4)
            i = seq.index(policy.INTRO[0])
            self.assertEqual(tuple(seq[i:i+3]), policy.INTRO)
            expected = {s for s in extra if extra[s]['category'] != 'archive'}
            self.assertEqual(set(seq), set(current) | expected)
            self.assertEqual(len(seq), len(set(seq)))
            self.assertFalse(any(s in extra and extra[s]['category']=='deep' for s in seq[:10]))
            self.assertEqual(set(record['published']), set(extra))
            self.assertEqual(policy.shared_order(saved, items | extra, record), seq)
        record = self.record(current, items)
        del items[current[0]]
        seq = policy.shared_order(saved, items, record)
        self.assertNotIn(current[0], seq)
        self.assertEqual(items[seq[0]]['category'], 'opener')

    @staticmethod
    def record(sequence, entries):
        return dict(prior_archive=sorted(set(entries)-set(sequence)), published={}, insertions={})

    def test_named_placements_and_retired_neighbours(self):
        from browse_order import INTRO, shared_order
        seq, entries = browse.catalogue()
        record = self.record(seq, entries)
        saved = dict(sequence=seq, place_after={'first-new':seq[5], 'next-new':'first-new'})
        entries['first-new'] = dict(category='regular')
        one = shared_order(saved, entries, record)
        self.assertEqual(one[6], 'first-new')
        entries['next-new'] = dict(category='regular')
        two = shared_order(saved, entries, record)
        self.assertEqual(two[7], 'next-new')
        entries['first-new']['category'] = 'archive'
        self.assertEqual(shared_order(saved, entries, record), [s for s in two if s != 'first-new'])
        del entries['first-new']
        self.assertEqual(shared_order(saved, entries, record)[6], 'next-new')
        self.assertEqual(len(record['published']), 2)
        for anchor in ('missing', INTRO[0]):
            saved['place_after']['bad'] = anchor
            with self.assertRaisesRegex(ValueError, 'placement'):
                shared_order(saved, entries | {'bad':dict(category='regular')}, json.loads(json.dumps(record)))

    def test_publication_record_includes_all_sources(self):
        record = json.loads((browse.ROOT / browse.RECORD).read_text())
        previous = json.dumps(record)
        browse.catalogue(record)
        self.assertEqual(json.dumps(record), previous, 'Build and commit the publication record')

    def test_invalid_roles_and_unviewable_additions_are_rejected(self):
        import browse_order as policy
        with self.assertRaisesRegex(ValueError, 'category'):
            policy.assign({'categories':{'x':'openner'}}, {'x':{}}, {})
        with self.assertRaisesRegex(ValueError, 'opening'):
            policy.assign({'categories':{}}, {'x':{}}, {})

    def test_ten_mixed_releases_from_the_publishing_catalogue(self):
        import browse_order as policy
        sequence, entries = browse.catalogue()
        saved = json.loads((browse.ROOT / "content/browse.json").read_text())
        # Test a new publishing run against the current catalogue as its starting point.
        saved["sequence"] = sequence
        record = self.record(sequence, entries)
        order = sequence
        batch = ["regular", "regular", "deep", "opener", "archive",
                 "deep", "regular", "regular", "opener", "regular"]
        records = {}
        for n, role in enumerate(batch, 1):
            slug = f"example-{n}"
            if role != "regular":
                saved["categories"][slug] = role
            item = dict(title=slug, day=f'2099-01-{n:02d}', url=f'/example/{slug}/')
            if n in (1, 4, 9):
                item["art"] = {"slug": slug}
            elif n in (5, 7):
                records[slug] = "Words"
            else:
                item["frame"] = item["url"]
            entries[slug] = item
            policy.assign(saved, entries, records)
            before = order
            order = policy.shared_order(saved, entries, record)
            self.assertEqual([s for s in order if s != slug], before)
            self.assertEqual(order[0], slug if role == 'opener' else before[0])
            self.assertEqual(len(record["published"]), n)
            self.assertEqual("REVIEW DUE" in policy.review_status(record), n == 10)
            # A fresh build with the recorded placements and a date edit must agree.
            record = json.loads(json.dumps(record))
            entries[slug]["day"] = "1999-01-01"
            self.assertEqual(policy.shared_order(saved, entries, record), order)
        self.assertEqual(order[:2], ["example-9", "example-4"])
        self.assertEqual(len(order), len(sequence)+9)
        self.assertNotIn("example-5", order)
        self.assertEqual(entries["example-5"]["category"], "archive")
        self.assertIn("Continue reading", entries["example-7"]["opening"])
        self.assertIn("example-6", order[10:])
        self.assertIn("example-3", order[10:])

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
        pages = [("when-you-grow-up-poor", browse.article("when-you-grow-up-poor", entries["when-you-grow-up-poor"], sequence, entries))]
        if entries[sequence[0]].get("art"):
            pages.append((sequence[0], browse.home()))
        for slug, page in pages:
            with self.subTest(slug=slug):
                self.assertIn(f'data-piece-id="{slug}"', page)
                self.assertIn(f'data-share-url="https://ajin.im/browse/{slug}.html"', page)
                self.assertLess(page.index('</article>'), page.index('piece-share piece-engagement'))
                self.assertLess(page.index('row-piece art-tail'), page.index('piece-share piece-engagement'))
                self.assertNotIn('Words and ideas by Ajin. Illustrations generated with AI.', page)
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
