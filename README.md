# Kai Murakami Morales

Static portfolio hosted on GitHub Pages at [kmurakami.com](https://kmurakami.com). Open `index.html` directly. There is no build step.

The homepage links to [photos](photography/index.html), [blog](blog/index.html), [work](work/index.html), [projects](projects/index.html), and [books](books/index.html). All pages share `styles.css`. The fonts in `fonts/` are served locally with their licenses.

## Data and assets

- The homepage uses Kai Murakami Morales’s photograph `photography/spray.jpg`, the first of his seven photographs in *Photos*. Several pages use Camille Pissarro’s landscape in `banner.jpg` for link previews.
- [Books](books/index.html) is a static snapshot of [Kai’s Goodreads shelf](https://www.goodreads.com/user/show/176253177-kai). Add new reads in descending finish order, keep undated books last, mark favorites with `data-favorite`, and update the two counts. The local jacket thumbnails come from New York Review Books, Penguin Random House, Amazon and Apple Books.
- GitHub, LinkedIn and X marks come from [Simple Icons v12](https://github.com/simple-icons/simple-icons/tree/12.4.0).
- `home.js` shows Eastern time (EST or EDT) using America/New_York and redirects old section bookmarks on the homepage and Work.
- On the homepage, `activity.js` loads the contribution calendar for [@kaimorales](https://github.com/kaimorales) through the [GitHub Contributions API](https://github.com/grubersjoe/github-contributions-api). The graph shows January through December of the current year and counts contributions through today in Eastern time. The browser requests it on page load, when returning to the tab, and every 15 minutes while visible. The upstream data may be cached. No API key is needed. If a refresh fails, the profile link and any previously loaded graph remain available.

## Verify

```sh
python3 -B -m unittest discover -s tests -v
```

Check the homepage at desktop and phone widths. Verify the clock from another time zone and follow each link. Check the calendar with a pointer and the arrow keys. On Work, expand Earlier roles. With JavaScript disabled, navigation, contact links, and the GitHub profile link should still work.
