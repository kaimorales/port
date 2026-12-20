"""Check the structure, links, assets, and zero-JS constraint of the single-page site."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit
import unittest

ROOT = Path(__file__).resolve().parents[1]


class Page(HTMLParser):
    def __init__(self, file):
        super().__init__(convert_charrefs=True)
        self.refs, self.ids, self.h1s, self.h2s = [], set(), [], []
        self.meta_names, self.meta_props, self.canonicals = {}, {}, []
        self.images, self.blank_links = [], []
        self.charset = None
        self.main_count, self.script_count = 0, 0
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
            self.script_count += 1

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
    def test_single_zero_js_page_with_expected_sections(self):
        html_files = list(ROOT.rglob('*.html'))
        self.assertEqual([f.name for f in html_files], ['index.html'])
        page = Page(ROOT / 'index.html')
        self.assertEqual(page.lang, 'en')
        self.assertEqual(page.main_count, 1)
        self.assertEqual(page.script_count, 0)
        self.assertEqual(page.h1s, ['Kai Murakami Morales'])
        self.assertEqual(page.h2s, ['Experience', 'Projects', 'Research', 'Awards', 'About'])

    def test_every_local_link_and_asset_resolves(self):
        file = ROOT / 'index.html'
        page = Page(file)
        for ref in page.refs:
            url = urlsplit(ref)
            if url.scheme or url.netloc:
                continue
            with self.subTest(ref=ref):
                target = (file.parent / unquote(url.path)).resolve() if url.path else file
                self.assertTrue(target.is_relative_to(ROOT))
                self.assertTrue(target.is_file(), f'Missing local target: {ref}')
                if url.fragment:
                    self.assertIn(url.fragment, page.ids, f'Missing fragment target: {ref}')

    def test_images_and_external_links_have_required_attributes(self):
        page = Page(ROOT / 'index.html')
        for img in page.images:
            with self.subTest(src=img.get('src')):
                self.assertTrue((img.get('alt') or '').strip())
                self.assertTrue(img.get('width', '').isdigit())
                self.assertTrue(img.get('height', '').isdigit())
        for link in page.blank_links:
            with self.subTest(href=link.get('href')):
                rel_tokens = set((link.get('rel') or '').split())
                self.assertTrue({'noopener', 'noreferrer'}.issubset(rel_tokens))

    def test_metadata_matches_cname(self):
        domain = (ROOT / 'CNAME').read_text().strip()
        expected_url = f'https://{domain}/'
        page = Page(ROOT / 'index.html')
        self.assertEqual(page.charset, 'utf-8')
        self.assertIn('viewport', page.meta_names)
        self.assertIn('description', page.meta_names)
        self.assertEqual(page.canonicals, [expected_url])
        self.assertEqual(page.meta_props.get('og:type'), 'website')
        self.assertEqual(page.meta_props.get('og:title'), 'Kai Murakami Morales')
        self.assertIn('og:description', page.meta_props)
        self.assertEqual(page.meta_props.get('og:url'), expected_url)
        og_image = page.meta_props.get('og:image', '')
        self.assertTrue(og_image.startswith(expected_url), f'Unexpected og:image URL: {og_image}')
        image_path = ROOT / unquote(urlsplit(og_image).path).lstrip('/')
        self.assertTrue(image_path.is_file(), f'Missing og:image asset: {image_path}')


if __name__ == '__main__':
    unittest.main()
