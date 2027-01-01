# Kai Murakami Morales

Static portfolio hosted on GitHub Pages at [kmurakami.com](https://kmurakami.com). Open `index.html` directly. Both pages work without JavaScript, a server, or a build step.

The homepage and [Kansa essay](writing/kansa/index.html) share `styles.css`. Section links such as `#writing` and `#projects` work directly. Inter and Geist Mono (for code) are served locally with their licenses in `fonts/`.

The banner is a detail of Claude Monet’s [*Flowered Riverbank, Argenteuil*](https://www.polamuseum.or.jp/en/collection/006-0467/) (1877), in the Pola Museum of Art collection. The [public domain reproduction](https://commons.wikimedia.org/wiki/File:Claude_Monet_-_Flowered_Riverbank,_Argenteuil.jpg) was resized and cropped for the web.

## Verify

```sh
python3 -B -m unittest discover -s tests -v
```

Check the painting crop, experience dates, and essay links at desktop and phone widths. On narrow screens the benchmark table and code diff scroll horizontally within the article.
