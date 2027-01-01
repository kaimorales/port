(() => {
  const root = document.documentElement;
  const theme = document.getElementById('theme-toggle');
  function label(button,text) {
    button.title = text;
    button.setAttribute('aria-label', text);
  }
  function updateTheme() {
    label(theme, root.dataset.theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode');
  }
  updateTheme();
  theme.hidden = false;
  theme.onclick = () => {
    const choice = root.dataset.theme === 'light' ? 'dark' : 'light';
    root.dataset.theme = choice;
    try { localStorage.setItem('port-theme', choice); } catch {}
    updateTheme();
  };

  // Browsers opening the checkout directly don't resolve directory indexes.
  if (location.protocol === 'file:') {
    for (const link of document.querySelectorAll('a[href="writing/kansa/"],a[href="../../"]')) {
      link.href += 'index.html';
    }
  }
  const canvas = document.getElementById('cosmos');
  if (!canvas) return;

  const motion = document.getElementById('motion');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = reduced.matches;
  const panels = [...document.querySelectorAll('main > header, main > section')];
  const pages = document.querySelector('.paging');
  const next = pages.querySelector('.next');
  const match = () => panels.find(p => '#'+p.id === location.hash) || panels[0];
  let current = match();

  function show() {
    for (const panel of panels) panel.hidden = panel !== current;
    pages.hidden = current === panels[0];
    const following = panels[panels.indexOf(current)+1] || panels[1];
    next.href = '#'+following.id;
    next.textContent = following.querySelector('h2').textContent;
  }
  if (!window.createCosmos || !window.bodies || !window.blackHole) return;
  const cosmos = window.createCosmos(canvas, paused, current.id);
  show();
  document.body.dataset.ready = '';

  function setPaused(value) {
    paused = value;
    label(motion, paused ? 'Play animation' : 'Pause animation');
    motion.classList.toggle('paused', paused);
    cosmos.pause(paused);
  }
  setPaused(paused);
  motion.hidden = false;
  motion.onclick = () => setPaused(!paused);
  reduced.addEventListener('change', event => setPaused(event.matches));

  function navigate() {
    const destination = match();
    if (destination === current) return;
    current = destination;
    show();
    window.scrollTo(0,0);
    current.querySelector('h1,h2').focus({preventScroll:true});
    if (!paused) {
      current.animate([
        {opacity:0, transform:'translateY(10px)',filter:'blur(3px)'},
        {opacity:1, transform:'translateY(0)',filter:'blur(0)'}
      ], {duration:420,delay:90,fill:'backwards',easing:'cubic-bezier(.16,1,.3,1)'});
    }
    cosmos.select(current.id);
  }
  function visit(href) {
    history.pushState(null,'',href);
    navigate();
  }
  document.querySelector('main').addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    visit(link.hash);
  });
  addEventListener('popstate',navigate);
  addEventListener('hashchange',navigate);
  addEventListener('keydown', e => {
    if (e.altKey || e.metaKey || e.ctrlKey || e.shiftKey) return;
    if (current === panels[0]) {
      if (e.key === 'ArrowRight') visit('#experience');
      return;
    }
    if (e.key === 'Escape') visit('#home');
    if (e.key === 'ArrowRight') visit(next.hash);
    if (e.key === 'ArrowLeft') visit('#'+panels[panels.indexOf(current)-1].id);
  });
})();
