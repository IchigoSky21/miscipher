// Runs before the first paint so the page never flashes in the wrong theme.
// It is a separate file because the security policy forbids inline scripts.
(function () {
  var saved = null;
  try {
    saved = localStorage.getItem('miscipher:theme');
  } catch (error) {
    // Storage can be blocked. The system setting still applies.
  }
  var dark = saved ? saved === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
})();
