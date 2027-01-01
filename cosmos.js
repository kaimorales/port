// The disk is made of Keplerian orbits. The far side is lifted over the
// shadow, with a compressed second image visible beneath the photon ring.
window.createCosmos = function createCosmos(canvas) {
  const ctx = canvas.getContext("2d", { alpha: false });
  const sky = document.createElement("canvas");
  const atlas = document.createElement("canvas");
  const tau = Math.PI * 2;
  const tilt = -.119, sin = Math.sin(tilt), cos = Math.cos(tilt);
  const glyphs = ".:;=+*ox01#%@";
  const colors = ["#aa754e", "#f8b378", "#ffdaa0", "#ffefd5", "#fffcee"];
  const points = [];
  let width, height, radius, cx, cy, cell, ratio;
  let seed;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  function project(r, theta, secondary) {
    const s = Math.sin(theta);
    const x = Math.cos(theta);
    if (secondary) return [x * (1 + .091 * (r - 1.6)), (1 + .055 * (r - 1.6)) * Math.abs(s)];
    // Project an inclined circle, then magnify it radially. This is a
    // visual approximation, strongest where the far edge meets the shadow.
    const u = x * r, v = .083 * s * r;
    const warp = Math.sqrt(1 + (1 - s) ** 2 * (.185 + .045 * r) / (u * u + v * v));
    return [u * warp, v * warp];
  }

  function glow(c, x, y, w, h, color) {
    c.save();
    c.translate(x, y);
    c.scale(w, h);
    const fill = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    fill.addColorStop(0, color);
    fill.addColorStop(1, "transparent");
    c.fillStyle = fill;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  }

  function background() {
    const c = sky.getContext("2d");
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    c.fillStyle = "#0a0a0a";
    c.fillRect(0, 0, Math.ceil(width), Math.ceil(height));
    c.translate(cx, cy);
    c.rotate(tilt);
    c.scale(radius, radius);
    glow(c, 0, 0, 4.6, 1.85, "#502c1980");
    glow(c, -.4, -.22, 3.8, 1.61, "#ffae442b");
    glow(c, -.4, 0, 4.8, .87, "#ff773244");
    glow(c, -.4, 0, 4.3, .36, "#ffbf787f");

    for (let i = 0; i < width * height / 85; i++) {
      const x = (random() - .5) * width * 1.1 / radius;
      const y = (random() - .5) * height * 1.6 / radius;
      const size = .24 + random() ** 9 * .73;
      c.fillStyle = random() < .4 ? "#ffdaaa" : "#f7faff";
      c.globalAlpha = .16 + random() ** 2 * .8;
      c.beginPath();
      c.arc(x, y, size / radius, 0, tau);
      c.fill();
      if (size > .95) {
        const flare = 5 / radius;
        glow(c, x, y, flare, flare, "#fff5dc71");
        glow(c, x, y, flare * 1.33, flare * .14, "#fff5dcc8");
        glow(c, x, y, flare * .14, flare * 1.33, "#fff5dcc8");
      }
    }
    c.globalAlpha = 1;
    c.fillStyle = "#000";
    c.beginPath();
    c.arc(0, 0, 1, 0, tau);
    c.fill();
    c.globalCompositeOperation = "lighter";
    glow(c, -.3, -1.13, 1.54, .57, "#ff924250");
    glow(c, -1.36, -.12, .9, .73, "#ffaa3a66");
    glow(c, -.36, .18, 2, .26, "#ffbb7899");
    glow(c, -.24, .17, 4.6, .16, "#ffcd9a75");
    // Feather the white-hot rim into the surrounding dust.
    for (let i = 1; i < 39; i++) {
      c.strokeStyle = i < 38 ? "rgba(255,164,76,.007)" : "#ffdb9e";
      c.lineWidth = i === 38 ? .006 : i * i * .00019;
      c.stroke();
    }

    // Keep the disk texture stable when a resize changes the star count.
    seed = 732;
    for (let i = 0; i < 480; i++) {
      const r = 1.55 + random() ** 1.8 * 3.3;
      const angle = random() * tau;
      const [x, y] = project(r, angle, i % 8 === 0);
      const span = .1 + random() * .33;
      c.globalAlpha = (.043 + .043 * random()) * (1 - .18 * r) * (1 - x * .18);
      glow(c, x, y, span, span * .86, "#ffab66");
    }
    // Faint filaments are drawn once. Only the individual glyphs move.
    for (let i = 0; i < 1250; i++) {
      const r = 1.57 + 4.1 * random() ** 1.03;
      const secondary = i % 9 === 0;
      const a = random() * tau;
      const span = .18 + random() * 2.68;
      const alpha = (1 - (r - 1.57) / 4.1) ** 1.5;
      c.lineWidth = (.21 + random() ** 6 * 1.28) / radius;
      c.strokeStyle = random() < .5 ? "#ffeaca" : "#ff9052";
      c.globalAlpha = (.107 + random() ** 6 * .37) * alpha * Math.min(1, radius / 88);
      c.beginPath();
      for (let j = 0; j <= 85; j++) {
        const theta = a + span * j / 85;
        const wobble = .093 * Math.sin(theta * 3 + r * 7) + .017 * Math.sin(theta * 8 + r * 9);
        const [x, y] = project(r + wobble, theta, secondary);
        c.lineTo(x, y);
      }
      c.stroke();
    }

    c.resetTransform();
    c.globalCompositeOperation = "source-over";
    c.globalAlpha = 1;
    // Let the sky disappear into the page on every edge.
    for (const [dx, dy, extent] of [[sky.width, 0, .16], [0, sky.height, .08]]) {
      const fade = c.createLinearGradient(0, 0, dx, dy);
      for (const [t, alpha] of [[0, "ff"], [.25, "da"], [.75, "25"], [1, "00"]]) {
        fade.addColorStop(t * extent, "#0a0a0a" + alpha);
        fade.addColorStop(1 - t * extent, "#0a0a0a" + alpha);
      }
      c.fillStyle = fade;
      c.fillRect(0, 0, sky.width, sky.height);
    }
  }

  function makeAtlas() {
    const c = atlas.getContext("2d");
    cell = Math.ceil(Math.min(11, 5 + radius * .052) * ratio);
    atlas.width = cell * glyphs.length;
    atlas.height = cell * colors.length;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = `500 ${cell * .72}px Menlo, monospace`;
    colors.forEach((color, row) => {
      c.fillStyle = color;
      [...glyphs].forEach((glyph, col) =>
        c.fillText(glyph, (col + .5) * cell, (row + .53) * cell));
    });
  }

  function resize(w, h, dpr = 1) {
    if (!w || !h || (w === width && h === height && dpr === ratio)) return;
    width = w;
    height = h;
    ratio = dpr;
    cx = width * .5;
    cy = height * .555;
    radius = Math.min(height * .326, width * .135);
    canvas.width = sky.width = Math.round(width * ratio);
    canvas.height = sky.height = Math.round(height * ratio);
    seed = 17423;
    background();
    makeAtlas();
    points.length = 0;
    const count = Math.min(3400, Math.max(900, radius * radius * .25));
    for (let i = 0; i < count; i++) {
      const r = 1.57 + 3.88 * random() ** 1.09;
      const hot = 1 - (r - 1.57) / 3.88;
      const intensity = random() ** 1.3;
      const ch = Math.floor((intensity * .77 + hot * .23) * glyphs.length);
      const color = Math.floor((random() * .48 + hot * .52) * colors.length);
      points.push({
        r, phase: random() * tau, speed: .22 * r ** -1.5, secondary: i % 10 === 0,
        alpha: (.39 + .74 * intensity) * hot ** .57, col: cell * ch, row: cell * color
      });
    }
  }

  function draw(time) {
    if (!radius) return;
    ctx.drawImage(sky, 0, 0);
    ctx.globalCompositeOperation = "lighter";
    for (const p of points) {
      // Compensate for the fast apparent motion of lensed glyphs.
      let a = p.phase + time * p.speed;
      if (p.secondary) a %= Math.PI;
      else a -= .5 * Math.cos(a);
      const [x, y] = project(p.r + .071 * Math.sin(a * 3 + p.r * 7), a, p.secondary);
      const u = (cx + radius * (x * cos - y * sin)) * ratio;
      const v = (cy + radius * (x * sin + y * cos)) * ratio;
      if (u < 0 || u > canvas.width) continue;
      const edge = Math.min(1, Math.min(u, canvas.width - u) / (canvas.width * .16));
      const fade = edge * edge * (3 - 2 * edge);
      const brightness = fade * Math.min(1, p.alpha * (1.08 - .29 * Math.cos(a)));
      ctx.globalAlpha = p.secondary ? brightness * Math.min(1, Math.sin(a) * 4) : brightness;
      ctx.drawImage(atlas, p.col, p.row, cell, cell, u - cell / 2, v - cell / 2, cell, cell);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
  }

  return { resize, draw };
};
