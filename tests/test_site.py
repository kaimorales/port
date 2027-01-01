"""Check static content, links, assets, and metadata."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit
import re
import unittest

ROOT = Path(__file__).resolve().parents[1]


class Page(HTMLParser):
    def __init__(self, file):
        super().__init__(convert_charrefs=True)
        self.refs, self.ids, self.h1s, self.h2s = [], set(), [], []
        self.meta_names, self.meta_props, self.canonicals = {}, {}, []
        self.images, self.blank_links = [], []
        self.charset = None
        self.main_count = 0
        self.scripts = []
        self.dates, self.favorites = [], []
        self._in_favorite = False
        self.sections = {}
        self.disclosures = []
        self._in_details = False
        self.lang = None
        self._tag = None
        self.feed(file.read_text())

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        self._tag = tag
        for key in ('src', 'href'):
            if attrs.get(key):
                self.refs.append(attrs[key])
        if attrs.get('id'):
            self.ids.add(attrs['id'])
        if tag == 'details':
            self._in_details = True
            self.disclosures.append((attrs, []))
        elif self._in_details and tag == 'a':
            self.disclosures[-1][1].append(attrs['href'])
        if tag == 'html':
            self.lang = attrs.get('lang')
        elif tag == 'meta':
            if attrs.get('charset'):
                self.charset = attrs['charset'].lower()
            if attrs.get('name') and attrs.get('content'):
                self.meta_names[attrs['name']] = attrs['content']
            if attrs.get('property') and attrs.get('content'):
                self.meta_props[attrs['property']] = attrs['content']
        elif tag == 'link' and attrs.get('rel') == 'canonical' and attrs.get('href'):
            self.canonicals.append(attrs['href'])
        elif tag == 'time' and 'datetime' in attrs:
            self.dates.append(attrs['datetime'])
        elif tag == 'li':
            self._in_favorite = 'data-favorite' in attrs
        elif tag == 'img':
            self.images.append(attrs)
            if self._in_favorite:
                self.favorites.append(attrs['src'])
        elif tag == 'a' and attrs.get('target') == '_blank':
            self.blank_links.append(attrs)
        elif tag == 'main':
            self.main_count += 1
        elif tag == 'script':
            self.scripts.append(attrs)
        elif tag == 'section' and attrs.get('id'):
            self.sections[attrs['id']] = attrs

    def handle_endtag(self, tag):
        if tag == 'details':
            self._in_details = False
        if tag == 'li':
            self._in_favorite = False
        if tag == self._tag:
            self._tag = None

    def handle_data(self, data):
        text = data.strip()
        if not text:
            return
        if self._tag == 'h1':
            self.h1s.append(text)
        elif self._tag == 'h2':
            self.h2s.append(text)


class SiteTests(unittest.TestCase):
    def test_page_structure(self):
        pages = {
            'index.html': 'Kai Murakami Morales',
            'about/index.html': 'About',
            'blog/index.html': 'Blog',
            'books/index.html': 'Books',
            'projects/index.html': 'Projects',
            'work/index.html': 'Work',
            'photography/index.html': 'Photos',
            'writing/kansa/index.html': 'What improved my AI code reviewer, and what wasted tokens',
        }
        self.assertEqual({f.relative_to(ROOT).as_posix() for f in ROOT.rglob('*.html')}, set(pages))
        for path, title in pages.items():
            with self.subTest(page=path):
                page = Page(ROOT / path)
                self.assertEqual(page.lang, 'en')
                self.assertEqual(page.main_count, 1)
                self.assertEqual(page.h1s, [title])
                scripts = {
                    'index.html': ['home.js'],
                    'work/index.html': ['../home.js'],
                    'projects/index.html': ['activity.js'],
                    'books/index.html': ['shelf.js'],
                }
                self.assertEqual([urlsplit(item['src']).path for item in page.scripts], scripts.get(path, []))
                for script in page.scripts:
                    self.assertIn('defer', script)
                if path != 'index.html':
                    self.assertIn('../' * path.count('/') + 'index.html', page.refs)

    def test_homepage(self):
        home = Page(ROOT / 'index.html')
        self.assertFalse(home.h2s)
        self.assertNotIn('Pittsburgh, PA', (ROOT / 'index.html').read_text())
        self.assertEqual([link for link in home.refs if link.endswith('/index.html')], [
            'photography/index.html', 'blog/index.html', 'work/index.html',
            'projects/index.html', 'books/index.html', 'about/index.html'
        ])
        self.assertEqual([link['aria-label'] for link in home.blank_links], ['GitHub', 'LinkedIn', 'X'])
        self.assertIn('mailto:kaimorales75@gmail.com', home.refs)
        self.assertEqual([img.get('src') for img in home.images], ['photography/spray.jpg'])
        self.assertEqual((home.images[0]['width'], home.images[0]['height']), ('1600', '666'))

    def test_about(self):
        about = Page(ROOT / 'about/index.html')
        self.assertEqual(
            [(img['src'], img['width'], img['height']) for img in about.images],
            [('kai.jpg', '400', '400'), ('../banner.jpg', '1600', '604')],
        )
        self.assertIn('mailto:kaimorales75@gmail.com', about.refs)
        self.assertIn('<figcaption>Camille Pissarro</figcaption>', (ROOT / 'about/index.html').read_text())

    def test_work_sections(self):
        work = Page(ROOT / 'work/index.html')
        self.assertEqual(work.h2s, ['Research', 'Experience'])
        for heading in work.h2s:
            with self.subTest(section=heading):
                section = work.sections[heading.lower()]
                self.assertNotIn('hidden', section)
                self.assertIn(section.get('aria-labelledby'), work.ids)

    def test_projects_and_blog(self):
        projects = Page(ROOT / 'projects/index.html')
        self.assertIn('https://kansa.sh', projects.refs)
        self.assertIn('calendar', projects.ids)
        self.assertIn('https://github.com/kaimorales', projects.refs)
        self.assertIn('../writing/kansa/index.html', projects.refs)
        self.assertIn('../writing/kansa/index.html', Page(ROOT / 'blog/index.html').refs)
        self.assertIn('../../blog/index.html', Page(ROOT / 'writing/kansa/index.html').refs)

    def test_books(self):
        books = Page(ROOT / 'books/index.html')
        self.assertEqual(len(books.images), 36)
        self.assertEqual(len({img['src'] for img in books.images}), 36)
        self.assertEqual(books.favorites, ['hail-mary.jpg', 'stoner.jpg'])
        self.assertEqual(len(books.dates), 32)
        self.assertEqual(books.dates, sorted(books.dates, reverse=True))
        self.assertEqual(books.dates.count('2024-01'), 3)
        self.assertIn('2020-12', books.dates)
        self.assertIn('https://www.goodreads.com/user/show/176253177-kai', books.refs)
        self.assertEqual(len(books.blank_links), 37)

    def test_earlier_roles_start_collapsed(self):
        work = Page(ROOT / 'work/index.html')
        self.assertEqual(len(work.disclosures), 1)
        attrs, earlier = work.disclosures[0]
        self.assertNotIn('open', attrs)
        self.assertEqual(len(earlier), 4)
        self.assertIn('https://www.pittnews.com', earlier)
        for link in ('https://harlen.ai', 'https://www.tesla.com',
                     'https://www.ppg.com', 'https://www.upmc.com'):
            self.assertIn(link, work.refs)
            self.assertNotIn(link, earlier)

    def test_photography_gallery(self):
        self.assertIn('photography/index.html', Page(ROOT / 'index.html').refs)
        gallery = Page(ROOT / 'photography/index.html')
        self.assertEqual(gallery.h1s, ['Photos'])
        self.assertFalse(gallery.scripts)
        self.assertIn('../index.html', gallery.refs)
        images = {img['src'] for img in gallery.images}
        self.assertEqual(len(images), 7)
        self.assertEqual(gallery.images[0]['src'], 'spray.jpg')
        for src in images:
            self.assertEqual(gallery.refs.count(src), 2, 'Each photo should link to the full image')

    def test_local_fonts(self):
        css = (ROOT / 'styles.css').read_text()
        fonts = re.findall(r'fonts/[\w.-]+\.woff2', css)
        self.assertTrue(fonts)
        for ref in fonts:
            with self.subTest(font=ref):
                self.assertEqual((ROOT / ref).read_bytes()[:4], b'wOF2')

    def test_every_local_link_and_asset_resolves(self):
        for file in sorted(ROOT.rglob('*.html')):
            page = Page(file)
            for ref in page.refs:
                url = urlsplit(ref)
                if url.scheme or url.netloc:
                    continue
                with self.subTest(page=file.relative_to(ROOT).as_posix(), ref=ref):
                    target = (file.parent / unquote(url.path)).resolve() if url.path else file
                    if target.is_dir():
                        target = target / 'index.html'
                    self.assertTrue(target.is_relative_to(ROOT))
                    self.assertTrue(target.is_file(), f'Missing local target: {ref}')
                    self.assertGreater(target.stat().st_size, 0, f'Empty local target: {ref}')
                    if url.fragment:
                        target_page = page if target == file else Page(target)
                        self.assertIn(url.fragment, target_page.ids, f'Missing fragment target: {ref}')

    def test_images_and_external_links_have_required_attributes(self):
        for file in sorted(ROOT.rglob('*.html')):
            page = Page(file)
            for img in page.images:
                with self.subTest(page=file.name, src=img.get('src')):
                    self.assertTrue((img.get('alt') or '').strip())
                    self.assertTrue(img.get('width', '').isdigit())
                    self.assertTrue(img.get('height', '').isdigit())
            for link in page.blank_links:
                with self.subTest(page=file.name, href=link.get('href')):
                    rel_tokens = set((link.get('rel') or '').split())
                    self.assertTrue({'noopener', 'noreferrer'}.issubset(rel_tokens))

    def test_metadata_matches_cname(self):
        domain = (ROOT / 'CNAME').read_text().strip()
        origin = f'https://{domain}/'
        expectations = [
            ('index.html', origin, 'website', 'Kai Murakami Morales'),
            ('about/index.html', f'{origin}about/', 'website', 'About — Kai Murakami Morales'),
            ('blog/index.html', f'{origin}blog/', 'website', 'Blog — Kai Murakami Morales'),
            ('books/index.html', f'{origin}books/', 'website', 'Books — Kai Murakami Morales'),
            ('projects/index.html', f'{origin}projects/', 'website', 'Projects — Kai Murakami Morales'),
            ('work/index.html', f'{origin}work/', 'website', 'Work — Kai Murakami Morales'),
            ('photography/index.html', f'{origin}photography/', 'website', 'Photos — Kai Murakami Morales'),
            ('writing/kansa/index.html', f'{origin}writing/kansa/', 'article', 'What improved my AI code reviewer, and what wasted tokens'),
        ]
        for rel_path, expected_url, expected_type, expected_title in expectations:
            with self.subTest(page=rel_path):
                page = Page(ROOT / rel_path)
                self.assertEqual(page.charset, 'utf-8')
                self.assertIn('viewport', page.meta_names)
                self.assertIn('description', page.meta_names)
                self.assertEqual(page.canonicals, [expected_url])
                self.assertEqual(page.meta_props.get('og:type'), expected_type)
                self.assertEqual(page.meta_props.get('og:title'), expected_title)
                self.assertIn('og:description', page.meta_props)
                self.assertEqual(page.meta_props.get('og:url'), expected_url)
                og_image = page.meta_props.get('og:image', '')
                expected_image = {
                    'index.html': 'photography/spray.jpg',
                    'photography/index.html': 'photography/reflections.jpg',
                }.get(rel_path, 'banner.jpg')
                self.assertEqual(og_image, origin + expected_image)
                image_path = ROOT / unquote(urlsplit(og_image).path).lstrip('/')
                self.assertTrue(image_path.is_file(), f'Missing og:image asset: {image_path}')
                with image_path.open('rb') as image:
                    self.assertEqual(image.read(3), b'\xff\xd8\xff')


if __name__ == '__main__':
    unittest.main()
