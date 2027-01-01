// Every position is a function of one reversible playhead. A wave traveling
// out from the pond lifts tiny pieces of paint into the accretion disk.
function makeOrbit(canvas, garden) {
  const gl = canvas.getContext('webgl2', { antialias: false, depth: false });
  if (!gl) return null;
  const program = gl.createProgram();
  function shader(type, source) {
    const part = gl.createShader(type);
    gl.shaderSource(part, '#version 300 es\nprecision highp float;\n' + source);
    gl.compileShader(part);
    gl.attachShader(program, part);
    gl.deleteShader(part);
  }

  shader(gl.VERTEX_SHADER, `
    uniform vec2 size, grid, crop;
    uniform float t;
    uniform sampler2D painting;
    out vec2 uv, letter;
    out vec4 pigment;
    out float flight;

    vec3 noise3(vec2 v) {
      vec3 n = fract(vec3(v.xyx)*vec3(.1031,.1030,.0973));
      n += dot(n, n.yxz + 33.33);
      return fract((n.xxy+n.yxx)*n.zyx);
    }

    void main() {
      // A single triangle batch avoids per-instance overhead on software GPUs.
      int id = gl_VertexID / 6;
      vec2 cell = vec2(id % int(grid.x), id / int(grid.x));
      int vertex = gl_VertexID % 6;
      if (vertex >= 3) vertex = 6 - vertex;
      vec2 corner = vec2(vertex & 1, vertex >> 1) - .5;
      vec2 origin = (cell+.5)/grid-.5;
      vec3 seed = noise3(cell);
      vec3 color = textureLod(painting, origin*crop+.5, 1.).rgb;
      vec2 p = origin * 2.;
      float r = length(p);
      float angle = atan(p.y,p.x);
      float ripple = sin(3.*angle-6.*r);
      float start = .195*r + .032*ripple + .069*seed.x;
      float f = clamp((t-start)/(.77-.5*start),0.,1.);
      float loosen = smoothstep(0.,.145,f);
      float whirl = smoothstep(.04,.91,f);
      float land = smoothstep(.47,1.,f);
      float drift = sin(3.14159*f);
      // The outside of the vortex turns more slowly than the core.
      float phase = angle + whirl*(8.7 - 3.9*r + .46*ripple + seed.y*.75);
      float distance = mix(r, .36+.22*seed.x+.19*sin(2.*angle-4.*r), whirl) + drift*(.115*seed.z-.03);
      vec2 pos = .5*size*distance*vec2(cos(phase),sin(phase));
      pos += size.y * drift * vec2(.08*(seed.x-.5), .22*(seed.y-.6));
      pos.y -= .1*pos.x*whirl;

      // Bend the far side around the shadow, matching the idle renderer.
      float radius = min(.326*size.y,.135*size.x);
      float ring = 1.58 + seed.z*2.64;
      float a = phase + land*(seed.x-.5)*3.;
      float s = sin(a);
      vec2 disk = vec2(cos(a),.083*s)*ring;
      disk *= sqrt(1. + (1.-s)*(1.-s)*(.185+.045*ring)/max(.001,dot(disk,disk)));
      disk = mat2(.993,-.119,.119,.993) * disk;
      pos = mix(pos, disk*radius + vec2(0.,.055*size.y), land);
      float edge = 1. - smoothstep(.44,.5,abs(pos.x/size.x));
      edge *= 1. - smoothstep(.55,.695,abs(pos.y/size.y));
      float alpha = mix(1.,edge,loosen) * (1.-smoothstep(.63,1.,f));
      float white = min(color.r,min(color.g,color.b));
      alpha *= 1. - smoothstep(.93,1.,white) * smoothstep(.12,.24,t);
      vec3 gold = mix(vec3(1.,.54,.22),vec3(1.,.97,.8),seed.y);
      vec3 paint = mix(color, min(vec3(1.),color*1.15+.025),smoothstep(.16,.46,t));
      pigment = vec4(mix(paint,gold,smoothstep(.32,.8,f)),alpha);
      vec2 footprint = mix(size/grid,vec2(2.3+seed.z*8.8),loosen);
      pos += corner * footprint;
      gl_Position = vec4(pos/size*vec2(2.,-2./1.4),0.,1.);
      letter = vec2((floor(seed.y*16.)+.5+corner.x)/16.,.5+corner.y);
      uv = (origin+corner/grid)*crop+.5;
      flight = loosen;
    }`);
  shader(gl.FRAGMENT_SHADER, `
    uniform sampler2D painting, letters;
    in vec2 uv, letter;
    in vec4 pigment;
    in float flight;
    out vec4 pixel;
    void main() {
      vec3 color = mix(texture(painting,uv).rgb,pigment.rgb,flight);
      float alpha = pigment.a*mix(1.,texture(letters,letter).a,flight);
      pixel = vec4(color*alpha,alpha);
    }`);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const location = name => gl.getUniformLocation(program, name);
  const time = location('t');
  const glyphs = document.createElement('canvas');
  glyphs.width = 512;
  glyphs.height = 32;
  const ctx = glyphs.getContext('2d');
  ctx.font = 'bold 29px "Courier New", monospace';
  ctx.textAlign = 'center';
  [...'·+*%x=8:;~/#01@.'].forEach((ch, i) => ctx.fillText(ch, 16 + 32*i, 24));

  function texture(unit, name, image) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.uniform1i(location(name), unit);
  }
  texture(0, 'painting', garden);
  texture(1, 'letters', glyphs);
  let count;
  return {
    resize(w,h,dpr) {
      // Keep the temporary particle layer below ~1.15 megapixels.
      dpr = Math.min(dpr, 1560/w);
      canvas.width = Math.round(w*dpr);
      canvas.height = Math.round(h*dpr*1.4);
      gl.viewport(0,0,canvas.width,canvas.height);
      const step = Math.max(2.4, w/324);
      const cols = Math.round(w/step), rows = Math.round(h/step);
      count = cols*rows;
      gl.uniform2f(location('grid'), cols, rows);
      gl.uniform2f(location('size'), w, h);
      gl.uniform2f(location('crop'), Math.min(1,w/h/3),Math.min(1,3*h/w));
    },
    draw(t) {
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(time,t);
      gl.drawArrays(gl.TRIANGLES,0,6*count);
    }
  };
}

// A masked sprite sheet also works when file:// prevents reading image
// pixels or the browser has disabled WebGL.
function makeSprites(canvas, garden) {
  const ctx = canvas.getContext('2d');
  const atlas = document.createElement('canvas');
  const brush = atlas.getContext('2d');
  const side = 16;
  let points, w, h;
  return {
    resize(width, height, dpr) {
      w = width;
      h = height;
      canvas.width = w*dpr;
      canvas.height = h*dpr*1.4;
      ctx.setTransform(dpr, 0, 0, dpr, w*dpr/2, h*dpr*.7);
      const cols = Math.min(128, Math.floor(w/5)), rows = Math.round(cols*h/w);
      atlas.width = cols*side;
      atlas.height = rows*side;
      brush.font = 'bold 16px monospace';
      brush.textAlign = 'center';
      points = Array.from({length: cols*rows}, (_, i) => {
        const x = i%cols, y = Math.floor(i/cols);
        const u = (x+.5)/cols-.5, v = (y+.5)/rows-.5;
        brush.fillText('+#*@.;:%'[i%8], x*side+8, y*side+13);
        return {x:x*side, y:y*side, r:Math.hypot(u,v), a:Math.atan2(v,u), z:Math.random()};
      });
      brush.globalCompositeOperation = 'source-in';
      const widthPx = Math.max(cols,rows*3)*side;
      brush.drawImage(garden,(atlas.width-widthPx)/2,0,widthPx,widthPx/3);
    },
    draw(t) {
      ctx.clearRect(-w/2,-h*.7,w,h*1.4);
      for (const {x,y,r,a,z} of points) {
        const f = smooth(.06+.24*r, .86+.12*z,t);
        const phase = a+f*(8-5*r+z);
        const radius = (1-f)*r + f*(.09+.33*z);
        const dx = w*radius*Math.cos(phase);
        const dy = h*radius*Math.sin(phase)*(1-.88*f) - .12*dx*f;
        const d = 4+z*9;
        ctx.globalAlpha = smooth(.02,.27,t)*(1-smooth(.56,.94,t))*(1-smooth(.43,.5,Math.abs(dx/w)));
        ctx.drawImage(atlas,x,y,side,side,dx-d/2,dy-d/2,d,d);
      }
    }
  };
}

function smooth(a,b,t) {
  const x = Math.max(0, Math.min(1,(t-a)/(b-a)));
  return x*x*(3-2*x);
}

(() => {
  const root = document.documentElement;
  const button = document.getElementById('theme-toggle');
  const scene = document.querySelector('.scene');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let target = Number(root.dataset.theme === 'dark');
  let progress = target;
  const setLabel = () => {
    button.classList.toggle('show-sun', Boolean(target));
    button.title = target ? 'Switch to light mode' : 'Switch to dark mode';
    button.setAttribute('aria-label', button.title);
  };
  setLabel();
  button.hidden = false;
  button.addEventListener('click', () => {
    root.dataset.toggled = '';
    target = 1-target;
    setLabel();
    try { localStorage.setItem('port-theme',target ? 'dark' : 'light'); } catch {}
    if (!scene) {
      root.dataset.theme = target ? 'dark' : 'light';
      return;
    }
    if (!garden.complete && !reduced.matches) return;
    if (!particles || reduced.matches || !visible) finish();
    else requestFrame();
  });
  if (!scene) return;

  const garden = document.getElementById('garden');
  const space = document.getElementById('cosmos');
  let orbit = document.getElementById('orbit');
  const cosmos = window.createCosmos(space);
  const gardenAlt = garden.alt;
  const spaceAlt = 'An animated black hole with a luminous disk of orbiting ASCII characters';
  let particles, sprites = false;
  let visible = true, frame = 0, previous = 0, lastSpace = 0;
  let w, h, dpr;
  scene.addEventListener('click', () => { if (!button.hidden) button.click(); });

  function paint() {
    const t = progress;
    const moving = t > 0 && t < 1;
    const sweep = smooth(.105,.61,t);
    const sweeping = sweep > 0 && sweep < 1;
    if (sweeping) {
      const center = scene.getBoundingClientRect().top + .555*h;
      const radius = 1.31 * Math.hypot(innerWidth/2, Math.max(center, innerHeight-center));
      document.body.style.setProperty('--center', center+'px');
      document.body.style.setProperty('--horizon-x', Math.max(.1,sweep*radius*1.32)+'px');
      document.body.style.setProperty('--horizon-y', Math.max(.1,sweep*radius)+'px');
    }
    root.classList.toggle('sweeping', sweeping);
    const dark = t >= .345;
    const theme = dark ? 'dark' : 'light';
    if (root.dataset.theme !== theme) root.dataset.theme = theme;
    const alt = dark ? spaceAlt : gardenAlt;
    if (garden.alt !== alt) garden.alt = alt;
    space.style.opacity = smooth(.51,.91,t);
    garden.style.opacity = sprites ? 1-smooth(.03,.34,t) : Number(t === 0);
    orbit.style.opacity = moving ? 1 : 0;
    if (moving) particles.draw(t);
  }

  function requestFrame() {
    if (!frame && visible && !document.hidden && !reduced.matches) {
      frame = requestAnimationFrame(tick);
    }
  }

  function tick(now) {
    frame = 0;
    if (!visible || document.hidden || reduced.matches) return;
    const elapsed = previous ? Math.min(48, now-previous) : 16;
    previous = now;
    if (progress !== target) {
      const delta = Math.min(elapsed/1950, Math.abs(target-progress));
      progress += Math.sign(target-progress)*delta;
      paint();
    }
    if (progress > .51 && now-lastSpace > 1000/32) {
      cosmos.draw(now/1000);
      lastSpace = now;
    }
    if (progress !== target || target) requestFrame();
    else previous = 0;
  }

  function finish() {
    progress = target;
    paint();
    if (target) requestFrame();
  }

  function resize() {
    const bounds = scene.getBoundingClientRect();
    const scale = Math.min(2,devicePixelRatio);
    if (w === bounds.width && h === bounds.height && dpr === scale) return;
    w = bounds.width;
    h = bounds.height;
    dpr = scale;
    cosmos.resize(w,h,dpr);
    cosmos.draw(performance.now()/1000);
    particles?.resize(w,h,dpr);
    finish();
  }

  function prepare() {
    if (particles || !garden.naturalWidth || reduced.matches) return;
    if (!garden.src.startsWith('file:') && !sprites) {
      try { particles = makeOrbit(orbit,garden); } catch { /* Use 2D below. */ }
    }
    if (!particles) {
      const fallback = orbit.cloneNode();
      orbit.replaceWith(fallback);
      orbit = fallback;
      particles = makeSprites(orbit,garden);
      sprites = true;
    } else {
      orbit.addEventListener('webglcontextlost', () => {
        particles = null;
        sprites = true;
        finish();
        prepare();
      });
    }
    particles.resize(w,h,dpr);
    particles.draw(progress);
  }

  resize();
  new ResizeObserver(resize).observe(scene);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (!visible) finish();
    else if (target) requestFrame();
  }).observe(scene);
  document.addEventListener('visibilitychange', finish);
  reduced.addEventListener('change', () => {
    finish();
    prepare();
  });
  // Leave space usable if the painting cannot load.
  function unavailable() {
    target = 1;
    button.hidden = true;
    finish();
  }
  garden.addEventListener('error', unavailable, { once:true });
  if (garden.complete && !garden.naturalWidth) unavailable();
  else if (garden.complete) prepare();
  else garden.addEventListener('load', () => {
    prepare();
    if (progress !== target) requestFrame();
  }, { once:true });
})();
