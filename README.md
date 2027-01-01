# Kai Murakami Morales

Static portfolio hosted on GitHub Pages at [kmurakami.com](https://kmurakami.com). Open `index.html` directly. All pages work without JavaScript, a server, or a build step.

The homepage, [In motion](photography/index.html), and [Kansa essay](writing/kansa/index.html) share `styles.css`. Section links such as `#writing` and `#projects` work directly. Inter and Geist Mono (for code) are served locally with their licenses in `fonts/`.

The homepage uses the original Camille Pissarro landscape in `banner.jpg` (1600 × 604). It also appears in social previews of the homepage and essay. The photography page uses its opening photograph.

## Verify

```sh
python3 -B -m unittest discover -s tests -v
```

At desktop and phone widths, check the painting crop, expand Earlier roles, follow the essay link, and open a full-size photo. The gallery pairs two portraits side by side on larger screens. On narrow screens the benchmark table and code diff scroll horizontally within the article.
