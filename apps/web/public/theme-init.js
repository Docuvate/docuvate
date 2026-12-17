// Sets the theme before first paint (loaded from index.html, not inline, for the CSP).
(function () {
  var prefKey = 'docuvate-theme-preference';
  var attr = 'data-docuvate-theme';
  var pref = localStorage.getItem(prefKey);
  if (pref !== 'light' && pref !== 'dark' && pref !== 'system') {
    pref = 'system';
  }
  var resolved =
    pref === 'light' || pref === 'dark'
      ? pref
      : window.matchMedia('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light';
  document.documentElement.setAttribute(attr, resolved);
})();
