// Scene coordinates are in the image plane, with positive y pointing down.
// Each sampler returns linear intensity. All three share a tile of value noise.
window.bodies = (() => {
  const { abs, atan2, cos, exp, hypot, max, min, PI, sin, sqrt } = Math;
  let seed = 99753;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const tile = Float32Array.from({ length: 65536 }, () => 2 * random() - 1);
  function noise(x, y) {
    const i = Math.floor(x), j = Math.floor(y);
    const u = i & 255, v = (i + 1) & 255;
    const a = (j & 255) << 8, b = ((j + 1) & 255) << 8;
    x -= i;
    y -= j;
    x *= x * (3 - 2 * x);
    y *= y * (3 - 2 * y);
    return (1-y) * (tile[a+u] * (1-x) + tile[a+v] * x) +
      y * (tile[b+u] * (1-x) + tile[b+v] * x);
  }
  function ramp(a, b, x) {
    const q = min(1, max(0, (x-a)/(b-a)));
    return q*q*(3-2*q);
  }

  // Radius of a point in the ring plane. The Cassini division and narrower
  // Encke gap also break up the rings' shadow on the planet.
  function bands(r) {
    if (r < 1.42 || r > 2.98) return 0;
    if (r < 1.76) return .27 * ramp(1.42, 1.56, r);
    if (r < 2.38) return .86 - .28 * ramp(1.76, 2.24, r);
    if (r < 2.49) return .08;
    if (r < 2.75) return .64;
    if (r < 2.8) return .12;
    return .48 * ramp(2.98, 2.93, r);
  }
  function saturn(x, y, t) {
    const u = .9063*x - .4226*y, v = .4226*x + .9063*y;
    if (abs(v) > 1.22) return 0;
    const z2 = 1.44 - u*u - v*v;
    const k = .31, c = .95074;
    const w = v / k;
    if (z2 < 0 || v > 0) {
      const r = sqrt(u*u + w*w);
      const density = bands(r);
      if (density) {
        const angle = atan2(w,u) - t*.36/(r*sqrt(r));
        const grooves = .89 + .25*sin(106*r) + .18*sin(41*r) +
          .19*noise(86*r, 5*cos(angle)) + .22*noise(157*r, sin(angle)*11);
        const along = max(0, .82*u + (.52*k - .24*c)*w);
        const shadow = ramp(1.29, 1.55, r*r - along*along);
        return density*grooves*(.13 + .87*shadow) + .06;
      }
      if (z2 <= 0) return 0;
    }
    const z = sqrt(z2), lat = c*v - k*z;
    const lon = atan2(u, c*z + k*v) - t*(.089 + .014*sin(13*lat));
    const streak = noise(4*cos(lon), 33*lat + 1.6*sin(lon));
    const row = lat + .012*streak;
    const clouds = .76 + .15*sin(13*row) + .13*sin(29*row + .5) +
      .07*sin(106*row) + .09*streak + .08*noise(12*sin(lon), 84*lat);
    // Intersect a ray toward the upper-left light with the same ring plane.
    const d = lat / (.52*c + .24*k);
    const shadow = d > 0 ? bands(hypot(u - .82*d, (v - .52*d)/k)) : 0;
    const light = max(0, -.82*u - .52*v + .24*z);
    return clouds*(.09 + sqrt(light)*(1 - shadow*.92)) + .24*exp(-6*z);
  }

  // Bake the crater relief in spherical coordinates, not screen coordinates.
  // As the moon turns, each rim foreshortens and its shadows change direction.
  const scale = 256/PI;
  const relief = new Float32Array(512*256);
  function impact(x, y, size) {
    const aspect = max(.14, sin(y/scale));
    const depth = size * (.22 + .28*random());
    for (let b = max(0, Math.floor(y-1.4*size)); b < min(256, y+1.4*size); b++) {
      for (let a = Math.floor(x-1.4*size/aspect); a < x+1.4*size/aspect; a++) {
        const r = sqrt(((a-x)*aspect)**2 + (b-y)**2) / size;
        if (r > 1.4) continue;
        const j = b*512 + (a&511);
        const bowl = -.56 + .87*ramp(.35,.94,r) + .24*ramp(.22,0,r);
        relief[j] = relief[j]*ramp(.7,1.1,r) + depth*bowl*ramp(1.37,.93,r);
      }
    }
  }
  for (let i = 0; i < 1800; i++) {
    const u = random()*512, v = 128 + scale*Math.asin(2*random()-1);
    impact(u, v, i < 35 ? 11+random()*12 : 1.2 + 7*random()**4);
  }
  // A chain of younger, sharply raised rims crossing the terminator.
  for (const [u, v, r] of [[187, 133, 16], [173, 111, 10], [204, 170, 12],
      [218, 141, 7], [138, 92, 14], [119, 142, 9], [84, 160, 18]]) {
    impact(u, v, r);
  }
  function height(u, v) {
    const i = Math.floor(u), j = Math.floor(v);
    const a = i & 511, b = (i+1) & 511, row = j*512;
    u -= i;
    v -= j;
    return (1-v)*(relief[row+a]*(1-u)+relief[row+b]*u) +
      v*(relief[row+a+512]*(1-u)+relief[row+b+512]*u);
  }
  function moon(x, y, t) {
    x /= 1.85;
    y /= 1.85;
    const zz = 1 - x*x - y*y;
    if (zz < 0) return 0;
    const z = sqrt(zz), width = sqrt(1-y*y);
    const u = scale*(atan2(x,z)-t*.027) + 175;
    const v = min(253.9, max(1, 128 + scale*Math.asin(y)));
    const east = (height(u+1,v)-height(u-1,v))*.5/max(.2,width);
    const south = (height(u,v+1)-height(u,v-1))*.5;
    const fall = .79*x - .49*y + .37*z;
    const lit = fall - (east*(.79*z-.37*x) - south*y*(.79*x+.37*z))/max(.1,width)
      + .49*width*south;
    const land = noise(u*.016,v*.021) + .55*noise(u*.044,v*.061) + .24*noise(u*.12,v*.22);
    const ejecta = .1*height(u,v);
    const rock = .95 - .53*ramp(.03,.72,land) + .13*noise(.43*u,.44*v) + .09*noise(u,v) +
      max(-.26, min(.35,ejecta));
    return max(0, rock)*(.064 + ramp(-.14,.08,fall)*max(0,lit)**.73) + .2*exp(-7*z);
  }

  function sun(x, y, t) {
    const r = sqrt(x*x+y*y);
    if (r > 2.95) return 0;
    const h = r - 1.49;
    if (h > 0) {
      const angle = atan2(y,x);
      const phase = angle + .039*sin(13*angle+2.6*h + t*.14) - .055*h;
      const wisps = noise(.4*t - 4*h, phase*92) + .72*noise(3*h-t*.29, phase*27);
      const rays = .44 + .28*sin(7*angle) + .22*sin(11*angle+1.2);
      const halo = (.59 + .44*wisps)*exp(-h/(.139 + .33*rays));
      // Curved magnetic loops emerge from paired points on the photosphere.
      const bend = .68*h*sin(5*angle-.18*t) + .16*sin(t*.23);
      const a = .65*sin(4*angle + bend + .46);
      const arc = sqrt(a*a + (h-.16)**2);
      const strands = arc-.35-.065*wisps-.12*sin(9*angle+.11*t);
      const flare = exp(-12*abs(strands))*(.66+.45*wisps);
      return ramp(2.95,2.28,r)*max(0, halo + .48*exp(-18*h) + flare*ramp(.03,.8,sin(3*angle+.14)));
    }
    const z = sqrt(1.49**2 - r*r);
    const u = 1.49*atan2(x,z) - t*.054;
    const v = 1.49*Math.asin(y/1.49);
    const a = noise(u*3 + .11*t, v*3), b = noise(u*3 + 51, v*3 + .12*t);
    const flow = noise(5*u + 1.45*a, 5*v + 1.45*b);
    const filaments = noise(13*u + 1.3*flow, 13*v + 2*a + t*.21);
    const plasma = .38 + .25*flow + .29*a + .14*filaments +
      .47*exp(-6*abs(filaments)) + .42*exp(-8*abs(flow)) + .09*noise(60*u,60*v);
    return max(0, plasma + .34*exp(9*h));
  }
  return { saturn, moon, sun };
})();
