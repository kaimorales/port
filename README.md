# Kai Murakami Morales

Static portfolio hosted on GitHub Pages at [kmurakami.com](https://kmurakami.com). Open `index.html` directly. There is no build step.

The homepage links to [photography](photography/index.html), the [Kansa essay](writing/kansa/index.html), [work](work/index.html), [about](about/index.html), and email. The pages share `styles.css`. The fonts in `fonts/` are served locally with their licenses.

The homepage uses Kai Murakami Morales’s photograph `photography/spray.jpg`, the first of his seven photographs in *In motion*. About features Camille Pissarro’s landscape in `banner.jpg`.

Only the homepage loads `home.js`. It displays Pittsburgh time using the America/New_York time zone and redirects old section links to Work or About. Without JavaScript, the city and all navigation links remain visible.

## Verify

```sh
python3 -B -m unittest discover -s tests -v
```

Check the homepage at desktop and phone widths. Verify the Pittsburgh clock from another time zone, open each page, and follow its return link. On Work, expand Earlier roles. Open a full-size photo and check that the essay table and code diff scroll within their containers on narrow screens.
