(function () {
  const THEME_KEY = 'cloudwiseTheme';
  const root = document.documentElement;

  function getTheme() {
    return localStorage.getItem(THEME_KEY) === 'light' ? 'light' : 'dark';
  }

  function applyTheme(theme) {
    root.dataset.theme = theme;
    document.querySelectorAll('.theme-toggle').forEach((toggle) => {
      const isLight = theme === 'light';
      toggle.textContent = isLight ? '☀️ Light mode' : '🌙 Dark mode';
      toggle.setAttribute('aria-label', isLight ? 'Switch to dark mode' : 'Switch to light mode');
      toggle.setAttribute('aria-pressed', String(isLight));
      toggle.title = isLight ? 'Switch to dark mode' : 'Switch to light mode';
    });
  }

  function toggleTheme() {
    const nextTheme = getTheme() === 'light' ? 'dark' : 'light';
    localStorage.setItem(THEME_KEY, nextTheme);
    applyTheme(nextTheme);
  }

  applyTheme(getTheme());

  document.addEventListener('DOMContentLoaded', () => {
    applyTheme(getTheme());
    document.querySelectorAll('.theme-toggle').forEach((toggle) => {
      toggle.addEventListener('click', toggleTheme);
    });
  });
})();