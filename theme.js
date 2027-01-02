(() => {
  const root = document.documentElement;
  const system = matchMedia('(prefers-color-scheme: dark)');
  let button;

  function update() {
    const dark = root.style.colorScheme
      ? root.style.colorScheme === 'dark'
      : system.matches;
    button.setAttribute('aria-pressed', String(dark));
    button.title = dark ? 'Switch to light mode' : 'Switch to dark mode';
  }

  function restore() {
    try {
      const saved = localStorage.getItem('theme');
      root.style.colorScheme = saved === 'light' || saved === 'dark' ? saved : '';
    } catch { /* Storage may be disabled. */ }
    if (button) update();
  }

  // Apply the preference before the stylesheet loads.
  restore();
  document.addEventListener('DOMContentLoaded', () => {
    button = document.createElement('button');
    button.className = 'theme-toggle';
    button.setAttribute('aria-label', 'Dark mode');
    button.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true">
      <path class="moon" d="M20.6 14A9 9 0 0 1 10 3.4 9 9 0 1 0 20.6 14Z"/>
      <g class="sun"><circle cx="12" cy="12" r="4"/>
      <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5"/></g>
    </svg>`;
    button.onclick = () => {
      const next = button.getAttribute('aria-pressed') === 'true' ? 'light' : 'dark';
      root.style.colorScheme = next;
      update();
      try { localStorage.setItem('theme', next); } catch { /* Keep this page's theme. */ }
    };
    update();
    document.body.prepend(button);
    system.addEventListener('change', update);
    window.addEventListener('storage', restore);
    window.addEventListener('pageshow', restore);
  });
})();
