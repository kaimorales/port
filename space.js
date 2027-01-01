// An edge-on accretion disk, evaluated once at the center of each character.
// One unit is the shadow radius. All the light is drawn by the text renderer.
window.blackHole = (() => {
  const noise = new Float32Array(256 * 256);
  let seed = 1879;
  for (let i = 0; i < noise.length; i++) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    noise[i] = seed / 4294967296;
  }
  function grain(x, y) {
    const i = Math.floor(x), j = Math.floor(y);
    const u = x - i, v = y - j;
    const a = (j & 255) << 8, b = ((j + 1) & 255) << 8;
    const l = i & 255, r = (i + 1) & 255;
    return (1-v) * ((1-u) * noise[a+l] + u * noise[a+r])
         + v * ((1-u) * noise[b+l] + u * noise[b+r]);
  }

  // A Lorentzian profile keeps narrow rings visible on a coarse grid.
  const line = d => 1 / (1 + d*d);
  // Stretch the noise along each streamline and advect the finer threads
  // faster near the center. Time is absolute so the scene can be paused.
  function flow(r, a, time) {
    const phase = a - time * .72 / (1 + r*Math.sqrt(r));
    const cloud = grain(phase*2, r*5);
    const wave = r + .13*cloud;
    const thread = grain(phase*6, wave*21);
    const spray = grain(phase*29, wave*51);
    return .17 + 1.84 * thread*thread + cloud*cloud + spray*.37;
  }
  return function blackHole(x, y, time) {
    if (Math.abs(y) > 2.77) return 0;
    const rr = x*x + y*y;
    const b = Math.sqrt(rr);
    // The left side of the disk is rotating toward the viewer.
    const approaching = 1 - .39*x / (1 + b*.68);
    const rim = b - 1;
    let light = 0;
    // The lensed direct image is a stack of narrow orbit streaks.
    if (y > -.12 && y < 1.04) {
      const u = (y - .149) / (1 + x*x*.025);
      const r = Math.sqrt(x*x + 94*y*y);
      const lines = flow(r, x/(r+.2), -time);
      const shear = grain(x*2+time*.48, y*36);
      const beam = line(u*25);
      const film = line((u-.071)*11);
      const tail = line((u-.17)*23) + .58*line((u-.26)*37) + .31*line((u-.38)*42);
      const dust = grain(11*x+time*.84, y*94);
      light += (beam*1.54 + .18*film + .24*line((u-.102)*37)) *
        (.42 + .68*lines)*line(x*.395) * Math.min(1, .18 + r*.5);
      light += tail*.22*line((b-2.23)*1.01)*lines;
      light += .14*(.1+dust*dust*1.3+shear)*line((u-.04)*6.5)*line((b-1.6)*1.7);
      const streak = line((u-.057)*61) + .43*line((u+.047)*68);
      light += .22 * streak * line(.33*x) * (shear + .4);
      // Only the foreground ribbon can occult the otherwise black shadow.
      const ribbon = Math.min(11*y, 4*(.5 - y));
      const visibility = Math.max((b - .72) * 4, ribbon);
      light *= Math.min(1, Math.max(0, visibility));
    }
    // The photon ring is stationary. The orbiting material moves behind it.
    if (b > .86) {
      const spin = x/b;
      const optical = 1.75*line(rim*43) + .104*line(rim*11) + .287*line((rim-.08)*39);
      light += optical * Math.min(1, (rim+.14)*15);
      if (rim > 0) {
        // Invert the projected lens to recover a radius in the disk.
        // Its top image fans into an arch, the second folds under the rim.
        const s = Math.abs(y/b);
        const upper = y < 0;
        const lens = upper ? .68 : .168;
        const v = (rr - (upper ? .52 : .96)) / (b + lens*s*10);
        const r = v * Math.sqrt(1 + 99*s*s);
        if (r > .9 && r < 7.8) {
          const bands = .97*line((r-1.43)*6.5) + .34*line((r-1.86)*12)
                      + .225*line((r-2.27)*11) + .125*line((r-1.8)*.88);
          light += bands * flow(r, spin, time) * (upper ? .81 : .68);
        }
        light += .097*line((b-1.37)*2.3)*grain(5*y+time*.17,7*x);
        light += .12*line(y*3.9)*line((b-1.48)*1.04);
        // Two more distant streams become nearly parallel to the direct
        // image towards the edges of the frame.
        const remote = line((y+.314-.73/(x*x+.92))*18);
        light += .219 * remote * line((b-2.3)*.93) * flow(r,spin,-time);
        const lane = y + .125 - .48/(x*x+1.05);
        light += .36*line((b-2.7)*.7)*line(lane*29)*(.3 + grain(x*3-.21*time, y*48));
      }
    }
    // The low-density outer disk continues past the brightest ridge.
    if (b>1.65) {
      const lane = y-.149;
      light += .29*line(44*lane)*line((b-2.7)*.75);
    }
    return light * approaching * Math.min(1, (2.77 - Math.abs(y))*1.4);
  };
})();
