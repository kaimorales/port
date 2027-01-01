// Light is represented exclusively by printable ASCII on a fixed-pitch grid.
// The only mark drawn on the visible canvas is a stamp from the glyph atlas.
window.createCosmos = function createCosmos(canvas, paused, initial) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const atlas = document.createElement('canvas');
  const glyphs = ".,'.:;,:^-~==/|!*iv+rxz$Yo0JtZCB8XK&QMO%@$W#N8@MW";
  const duration = 1.4;
  const { min, max, sqrt, sin, cos, abs, atan2, exp, log, PI, floor, round } = Math;
  const tau = 2*PI;
  function smooth(v) {
    v = min(1,max(0,v));
    return v*v*(3-2*v);
  }
  const line = d => 1/(1+d*d);
  let seed = 731;
  const random = () => ((seed = (Math.imul(seed,1664525)+1013904223) >>> 0)/4294967296);

  // Dust lanes in a tilted two-armed logarithmic spiral.
  function galaxy(x,y,t,n) {
    const a = .89*x-.456*y, b = (.456*x+.89*y)*1.44;
    const r = sqrt(a*a+b*b);
    if (r > 3.2) return 0;
    const angle = atan2(b,a) - .058*t;
    const phi = 2*angle+5*log(r+.26)+.16*sin(3*angle+r*4);
    const cloud = .6+.23*sin(14*a+3*sin(6*b))+.16*cos(15*b+phi);
    const arms = 1.21*line(4*sin(.5*phi))+.29*line(6*sin(phi+.8));
    const dust = (.08+arms)*(cloud+1.9*n*n*n)*smooth((3.2-r)/2.05);
    return 2.7*line(5*r)+dust;
  }

  // Comet with a straight ion tail and a separate curved dust fan.
  function comet(x,y,t,n) {
    const u = .81*x-.586*y+1.03, v = .586*x+.81*y;
    const r = sqrt(u*u+v*v);
    const core = 2.95*line(r*6.1)+.3*line(r*2.65);
    if (u < 0) return core;
    const flow = .75+.26*sin(9*u-3.2*t+2*cos(17*v));
    const dust = (v-.053*u*u)/(.19+.17*u);
    const ion = (v+.08*u+.04*sin(u*4-t))/(.05+.04*u);
    const strands = .56 + .3*sin(dust*11+.61*sin(2*u-t))+.12*cos(dust*27-t*.61);
    return core + (line(dust)*strands + 2.3*line(ion)*flow)
      * (.53+1.7*n*n) * smooth((5.3-u)/4.25);
  }

  // Pulsar. Opposed jets escape through the magnetic field lines.
  function pulsar(x,y,t,n) {
    const u = abs(.908*x-.419*y), v = abs(.419*x+.908*y);
    const r = sqrt(u*u+v*v);
    const jet = line(u/(.032+v*.058))*(1.3+.52*sin(14*v-4*t))*smooth((3.25-v)/2.4);
    const field = r*r*r/(u*u+.001);
    const loops = field < 2.7 ? line(5*sin(6*field+.7*sin(t)))
      * smooth((2.7-field)*1.45) * (.58+.35*sin(5*atan2(y,x)+t*1.7)) : 0;
    const plane = line((sqrt(u*u+v*v*19)-1.4)*7) + .33*line(v*18);
    return 2.6*line(r*4.4)+(jet+loops+.66*plane*line(u*.55))*(.35+1.42*n);
  }

  const scenes = {
    home: [window.blackHole, 1.035, -.277],
    experience: [window.bodies.saturn, .67, 0],
    projects: [galaxy, .77, 0],
    writing: [comet, .79, .06],
    research: [pulsar, .75, 0],
    awards: [window.bodies.sun, .78, 0],
    about: [window.bodies.moon, .78, 0]
  };
  let w, h, density, cx, cy, radius, dx, dy, tile, mobile;
  let grid = [], stars = [], scene = initial, transition;
  let time = 0, last = 0, request = 0;
  let margin, shadow, visible = true;
  const lens = { x:0, y:0, targetX:0, targetY:0, strength:0, active:false };
  function track(event) {
    if (mobile || event.pointerType !== 'mouse') return;
    lens.targetX = event.clientX;
    lens.targetY = event.clientY;
    lens.active = lens.targetX > w*.45;
    if (lens.strength < .001) {
      lens.x = lens.targetX;
      lens.y = lens.targetY;
    }
  }
  addEventListener('pointermove', track, {passive:true});
  document.documentElement.addEventListener('pointerleave', () => lens.active = false);

  function framing(id) {
    // The disk extends farther into the empty space beside the short index.
    return { margin: id==='home' ? .245 : .439,
      shadow: { home:1.035, about:1.44, experience:.81, awards:1.16 }[id] || 0 };
  }

  function size() {
    const rect = canvas.getBoundingClientRect();
    w = rect.width;
    h = rect.height;
    if (!w || !h) return;
    mobile = matchMedia('(max-width: 760px)').matches;
    density = min(2.5,devicePixelRatio || 1);
    canvas.width = round(w*density);
    canvas.height = round(h*density);
    cx = mobile ? w*.505 : w*.728;
    cy = h*(mobile ? .52 : .49);
    radius = mobile ? min(w*.176,h*.243) : min(w*.126,h*.212);
    dx = mobile ? max(3.35,w/137) : max(4.15,w/280,h/205);
    dy = dx*1.55;
    tile = Math.ceil(dy*density*1.36);

    atlas.width = tile*glyphs.length;
    atlas.height = tile;
    const type = atlas.getContext('2d');
    type.font = '600 '+(dx*1.68*density)+'px "Courier New",monospace';
    type.fillStyle = '#fff';
    type.textAlign = 'center';
    type.textBaseline = 'middle';
    for (let i=0;i<glyphs.length;i++) {
      const x = (i+.5)*tile;
      type.fillText(glyphs[i],x,tile*.53);
      if (i >= glyphs.length-6) {
        type.lineWidth = .36*density;
        type.strokeStyle = '#fff';
        type.strokeText(glyphs[i],x,tile*.53);
      }
    }

    seed = 731;
    grid = [];
    stars = [];
    const start = mobile ? 0 : w*.249;
    for (let y=dy/2; y<h; y+=dy) {
      for (let x=dx/2; x<w; x+=dx) {
        const u = (x-cx)/radius, v = (y-cy)/radius;
        const fade = mobile ? smooth((h-y)/(.12*h))*smooth(y/(.11*h)) : smooth((x-start)/(.235*w));
        const noise = random();
        if (fade && abs(v)<3.6) grid.push({x,y,u,v,fade,noise});
        if (noise < .059 && fade) {
          const l = random();
          stars.push({x,y,u,v,fade,phase:random()*tau,
            alpha:.2+.74*l*l, char:l>.975 ? 19 : l>.935 ? 16 : l>.84 ? 4 : 0});
        }
      }
    }
    transition = null;
    render();
  }

  function stamp(x,y,index,alpha) {
    if (!mobile && x < w*(margin+.095)) alpha *= smooth((x/w-margin)/.095);
    if (lens.strength > .001) {
      const rx = x-lens.x, ry = y-lens.y;
      const d = (rx*rx+ry*ry)/(radius*radius*.047);
      const warp = lens.strength/(1+d*d);
      x += (.54*rx-.31*ry)*warp;
      y += (.54*ry+.31*rx)*warp;
      alpha *= 1+.48*warp;
    }
    if (alpha < .04) return;
    ctx.globalAlpha = min(alpha,1);
    ctx.drawImage(atlas, index*tile, 0, tile, tile,
      round(x*density-tile/2),round(y*density-tile/2),tile,tile);
  }

  function sample(id, collect, clock=time) {
    const [field,scale,baseTilt] = scenes[id];
    const tilt = baseTilt + (id==='home' ? .034*sin(clock*.27) : 0);
    const c = cos(tilt)/scale, s = sin(tilt)/scale;
    for (const cell of grid) {
      const {x,y,u,v,fade,noise} = cell;
      const raw = field(u*c+v*s,v*c-u*s,clock,noise);
      if (raw < .027) continue;
      const l = raw*fade*(.85+.30*noise);
      if (l < .025) continue;
      const value = min(1,1.32*l/(l+.64));
      const char = floor((glyphs.length-6)*value+(1+5*value)*noise);
      const alpha = min(1, 1.12*l**.8);
      if (collect) collect.push({x,y,char,alpha});
      else stamp(x,y,char,alpha);
    }
  }

  // Pair polar sectors half a turn apart. Extra characters come from or return to a
  // neighboring glyph so a change in density never leaves an empty frame.
  function order(points, offset) {
    for (const p of points) {
      const x=p.x-cx, y=p.y-cy;
      p.angle = atan2(y,x);
      if (p.angle < offset-PI) p.angle += tau;
      p.r = sqrt(x*x+y*y)/radius;
      p.key = floor(p.angle*26)*10+p.r;
    }
    points.sort((a,b)=>a.key-b.key);
  }
  function pair(source,dest) {
    order(source,0);
    order(dest,PI);
    const length = max(source.length,dest.length);
    const paths = [];
    let oldI=-1, oldJ=-1;
    for (let k=0; k<length; k++) {
      const i=floor(k*source.length/length), j=floor(k*dest.length/length);
      const a=source[i], b=dest[j];
      const delta = b.angle-a.angle;
      paths.push({a,b,delta,start:i===oldI ? 0:a.alpha,end:j===oldJ ? 0:b.alpha,
        speed:1.64/(1+a.r) + .26*sin(2*a.angle+3*a.r),
        ripple:.185*sin(3*a.angle+2.6*a.r)+.15*(random()-.5), delay:.038*random()+.16*min(1,a.r/2.6)});
      oldI=i;
      oldJ=j;
    }
    return paths;
  }

  function fly(collect) {
    const fraction = (time-transition.start)/duration;
    for (const p of transition.paths) {
      const {a,b} = p;
      const f=smooth((fraction-p.delay)/.8);
      const surge=sin(f*PI);
      const angle=a.angle+p.delta*f+p.speed*surge;
      const r=(a.r+(b.r-a.r)*f)*(1-.28*surge)+surge*p.ripple;
      const x=cx+radius*r*cos(angle), y=cy+radius*r*sin(angle);
      const char=round(a.char+f*(b.char-a.char));
      const edge = mobile ? smooth((h-y)/(.1*h)) : 1;
      const alpha=(p.start*(1-f)+p.end*f)*(1+surge*(edge*1.24-1));
      if (collect) {
        if (alpha>.025) collect.push({x,y,char,alpha});
      } else stamp(x,y,char,alpha);
    }
  }

  function render() {
    ctx.globalAlpha=1;
    ctx.fillStyle='#0a0a0a';
    ctx.fillRect(0,0,canvas.width,canvas.height);
    if (transition && time-transition.start >= duration) transition=null;
    const target = framing(scene);
    margin = target.margin;
    shadow = target.shadow;
    if (transition) {
      const phase = (time-transition.start)/duration;
      const remaining = 1-smooth(phase);
      const opening = transition.margin > margin;
      margin += (transition.margin-margin)*(1-smooth(opening ? (phase-.36)/.64 : phase/.16));
      shadow += (transition.shadow-shadow)*remaining;
    }
    // Keep the text column and controls free of stray characters.
    for (const star of stars) {
      const {x,y,u,v,phase,char,alpha,fade} = star;
      if (u*u+v*v < shadow*shadow || (!mobile && x < w*.43)) continue;
      if (mobile ? y < 55 && x>w-106 : x>w*.825 && y>h*.85) continue;
      stamp(x,y,char,fade*alpha*(.8+.2*sin(time*.92+phase)));
    }
    if (transition) fly();
    else sample(scene);
  }

  function animate(now) {
    request=0;
    if (paused || document.hidden || !visible) return;
    const strength = Number(lens.active && !mobile);
    const tracking = abs(strength-lens.strength)>.01 ||
      (strength && (abs(lens.x-lens.targetX)>1 || abs(lens.y-lens.targetY)>1));
    if (now-last >= (transition || tracking ? 0 : 31)) {
      const ease = 1-exp(-min(50,now-last)/100);
      lens.x += (lens.targetX-lens.x)*ease;
      lens.y += (lens.targetY-lens.y)*ease;
      lens.strength += (strength-lens.strength)*ease;
      if (last) time+=min(64,now-last)/1000;
      last=now;
      render();
    }
    wake();
  }
  function wake() {
    if (!request && !paused && !document.hidden && visible) request=requestAnimationFrame(animate);
  }
  function select(next) {
    if (next===scene) return;
    if (!paused) {
      const source=[], dest=[];
      if (transition) fly(source);
      else sample(scene,source);
      sample(next,dest,time+duration);
      transition = source.length && dest.length ? {start:time,margin,shadow,paths:pair(source,dest)} : null;
    }
    scene=next;
    render();
    wake();
  }
  function pause(value) {
    paused=value;
    lens.strength=0;
    if (paused) {
      transition=null;
      render();
    }
    last=0;
    wake();
  }
  new ResizeObserver(size).observe(canvas);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    last = 0;
    wake();
  }).observe(canvas);
  document.addEventListener('visibilitychange',()=>{last=0;wake();});
  size();
  wake();
  return {select, pause};
};
