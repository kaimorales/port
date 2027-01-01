"""Check static content, theme controls, links, assets, and metadata."""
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
        self.scripts, self.buttons = [], {}
        self.sections = {}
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
        elif tag == 'img':
            self.images.append(attrs)
        elif tag == 'a' and attrs.get('target') == '_blank':
            self.blank_links.append(attrs)
        elif tag == 'main':
            self.main_count += 1
        elif tag == 'script':
            self.scripts.append(attrs)
        elif tag == 'button':
            self.buttons[attrs.get('id')] = attrs
        elif tag == 'section' and attrs.get('id'):
            self.sections[attrs['id']] = attrs

    def handle_endtag(self, tag):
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
    def test_static_pages_with_expected_sections(self):
        html_files = sorted(f.relative_to(ROOT).as_posix() for f in ROOT.rglob('*.html'))
        self.assertEqual(html_files, ['index.html', 'writing/kansa/index.html'])

        home = Page(ROOT / 'index.html')
        self.assertEqual(home.lang, 'en')
        self.assertEqual(home.main_count, 1)
        self.assertEqual(home.h1s, ['Kai Murakami Morales'])
        self.assertEqual(home.h2s, ['Experience', 'Projects', 'Writing', 'Research', 'Awards', 'About'])
        for heading in home.h2s:
            section_id = heading.lower()
            with self.subTest(section=section_id):
                self.assertIn(f'#{section_id}', home.refs)
                self.assertIn(section_id, home.sections)
                self.assertNotIn('hidden', home.sections[section_id], 'Panels must be readable without JS')
                self.assertIn(home.sections[section_id].get('aria-labelledby'), home.ids)
        self.assertIn('https://kansa.sh', home.refs)
        self.assertIn('writing/kansa/', home.refs)

        article = Page(ROOT / 'writing/kansa/index.html')
        self.assertEqual(article.lang, 'en')
        self.assertEqual(article.main_count, 1)
        self.assertEqual(article.h1s, ['What improved my AI code reviewer, and what wasted tokens'])
        self.assertIn('../../', article.refs)

    def test_theme_controls_and_local_scripts(self):
        expected_scripts = {
            'index.html': ['theme.js', 'space.js', 'bodies.js', 'cosmos.js', 'transition.js'],
            'writing/kansa/index.html': ['theme.js', 'transition.js'],
        }
        for rel_path, expected in expected_scripts.items():
            with self.subTest(page=rel_path):
                page = Page(ROOT / rel_path)
                controls = ['theme-toggle', 'motion'] if rel_path == 'index.html' else ['theme-toggle']
                for control in controls:
                    self.assertIn(control, page.buttons)
                    toggle = page.buttons[control]
                    self.assertTrue((toggle.get('aria-label') or '').strip())
                    self.assertIn('hidden', toggle, 'Hide the toggle until JavaScript is ready')

                # Read the saved theme before painting, then load deferred scripts in order.
                paths = []
                for script in page.scripts:
                    src = urlsplit(script.get('src', ''))
                    self.assertFalse(src.scheme or src.netloc, f'Expected local script: {src.geturl()}')
                    self.assertNotIn('async', script)
                    paths.append(Path(src.path).name)
                self.assertEqual(paths, expected)
                self.assertNotIn('defer', page.scripts[0])
                for script in page.scripts[1:]:
                    self.assertIn('defer', script)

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
                self.assertEqual(og_image, f'{origin}space.png')
                image_path = ROOT / unquote(urlsplit(og_image).path).lstrip('/')
                self.assertTrue(image_path.is_file(), f'Missing og:image asset: {image_path}')
                with image_path.open('rb') as image:
                    self.assertEqual(image.read(8), b'\x89PNG\r\n\x1a\n')


if __name__ == '__main__':
    unittest.main()
