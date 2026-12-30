# Kai Morales

Static site hosted on GitHub Pages at [kmurakami.com](https://kmurakami.com). Pure HTML and CSS, zero JavaScript, zero build step.

## Preview locally

```sh
python3 -m http.server 8765 --bind 127.0.0.1
```

Open http://127.0.0.1:8765/.

## Files

- `index.html`: homepage
- `writing/kansa/index.html`: Kansa engineering write-up
- `styles.css`: minimal stylesheet
- `banner.jpg`: header painting
- `CNAME`: custom domain for GitHub Pages
- `tests/test_site.py`: structure, metadata, accessibility, and link checks

## Verify

```sh
python3 -B -m unittest discover -s tests -p 'test_*.py' -v
```
