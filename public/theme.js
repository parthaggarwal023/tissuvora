(() => {
  const root = document.documentElement;
  const system = window.matchMedia('(prefers-color-scheme: dark)');
  let preference;
  try { preference = localStorage.getItem('tissuvora-theme'); } catch (_) {}
  function apply(theme) {
    root.dataset.theme = theme;
    const button = document.querySelector('.theme-toggle');
    if (button) {
      const dark = theme === 'dark';
      button.setAttribute('aria-pressed', String(dark));
      button.setAttribute('aria-label', `Switch to ${dark ? 'light' : 'dark'} theme`);
      button.querySelector('.theme-label').textContent = dark ? 'Light mode' : 'Dark mode';
    }
  }
  apply(preference === 'light' || preference === 'dark' ? preference : (system.matches ? 'dark' : 'light'));
  document.addEventListener('DOMContentLoaded', () => {
    apply(root.dataset.theme);
    document.querySelector('.theme-toggle')?.addEventListener('click', () => {
      preference = root.dataset.theme === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem('tissuvora-theme', preference); } catch (_) {}
      apply(preference);
    });
  });
  system.addEventListener('change', event => {
    if (preference !== 'light' && preference !== 'dark') apply(event.matches ? 'dark' : 'light');
  });
})();
