# Kai Murakami Morales

Static portfolio hosted on GitHub Pages at [kmurakami.com](https://kmurakami.com). Open `index.html` directly, or serve this directory with any static file server. There is no build step.

## Navigation

Choose a section or use the arrow keys to move between sections. Escape returns to the index. Every section has a shareable fragment URL, such as `#projects`. The desktop layout keeps the artwork on the right. Small screens put it above the text.

Dark mode is the default. The theme button inverts the palette and remembers your choice across pages when browser storage is available. A separate control pauses the artwork. Reduced motion starts the scene paused and skips transitions. Without JavaScript, the page shows all sections as a single document.

## Rendering

- `space.js` models the black hole, including projected accretion bands and an approximation of gravitational lensing.
- `bodies.js` generates Saturn, the sun, and a cratered moon.
- `cosmos.js` adds the galaxy, comet, and pulsar. It samples each scene on a grid, converts brightness to printable ASCII, and draws the characters from a local glyph atlas. When a section changes, it pairs characters by angle and radius and moves them into their new positions.
- `transition.js` manages navigation, focus, history, and playback. `theme.js` restores the saved palette before first paint.
- `space.png` is a static social preview. The live scenes are generated in the browser. Inter and Geist Mono are served from `fonts/` with their licenses.

## Verify

```sh
python3 -B -m unittest discover -s tests -p 'test_*.py' -v
```

Check the homepage and Kansa article at desktop and mobile widths. Navigate during an unfinished transition, reload a section link, exercise Back and Forward, invert the palette, and check reduced motion.
