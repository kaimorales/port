// Start in space. Remember the visitor's choice when storage is available.
document.documentElement.dataset.theme = 'dark';
try {
  if (localStorage.getItem('port-theme') === 'light') {
    document.documentElement.dataset.theme = 'light';
  }
} catch { /* Storage can be disabled. */ }
