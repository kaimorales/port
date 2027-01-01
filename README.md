# Kai Murakami Morales

Static portfolio hosted on GitHub Pages at [kmurakami.com](https://kmurakami.com). Open `index.html` directly. Both pages work without JavaScript, a server, or a build step.

The homepage and [Kansa essay](writing/kansa/index.html) share `styles.css`. Section links such as `#writing` and `#projects` work directly. Inter and Geist Mono (for section headings and code) are served locally with their licenses in `fonts/`.

The homepage uses the original Camille Pissarro landscape in `banner.jpg` (1600 × 604). It also appears in social previews of both pages.

## Verify

```sh
python3 -B -m unittest discover -s tests -v
```

Check the painting crop, experience dates, and essay links at desktop and phone widths. On narrow screens the benchmark table and code diff scroll horizontally within the article.
