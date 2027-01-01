# Kai Murakami Morales

Static portfolio hosted on GitHub Pages at [kmurakami.com](https://kmurakami.com). No build step, third-party scripts, or runtime network dependencies.

## Preview locally

```sh
python3 -m http.server 8765 --bind 127.0.0.1
```

Open http://127.0.0.1:8765/. Click the artwork or the sun and moon button to change themes. Click again during the transition to reverse it. The site opens in dark mode and remembers an explicit selection across both pages.

## Rendering

- `theme.js` reads the saved preference before first paint.
- `cosmos.js` draws a stylized black hole using projected orbits, cached light and a moving ASCII character atlas. The lensing is an artistic approximation.
- `transition.js` moves fragments of `garden.webp` into the disk with WebGL 2. Opening the files directly or using a browser without WebGL selects a simpler Canvas 2D particle effect.
- Reduced motion keeps the artwork still and changes themes immediately. Without JavaScript the garden and all portfolio content are available.
- `styles.css` serves local Inter and Geist Mono fonts. The font licenses are in `fonts/`.

## Verify

```sh
python3 -B -m unittest discover -s tests -p 'test_*.py' -v
```

Check both `index.html` and `writing/kansa/index.html` at phone and desktop widths. Exercise the toggle with the keyboard, reverse it mid-flight, reload, and check that reduced motion skips the animation.
