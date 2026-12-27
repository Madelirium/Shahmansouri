(() => {
  const script = document.currentScript;
  const key = 'shahmansouri.libro-dei-re';
  function read() {
    try { return JSON.parse(localStorage.getItem(key)) || {}; }
    catch { return {}; }
  }
  function save(value) {
    try { localStorage.setItem(key, JSON.stringify(value)); }
    catch { /* La lettura funziona anche senza memoria locale. */ }
  }
  window.bookProgress = { read, save };
  function show() {
    const { hash } = read();
    const match = /^#v([1-8])-p([1-9]\d*)$/.exec(hash);
    for (const link of document.querySelectorAll('[data-resume]')) {
      link.hidden = !match;
      link.style.display = match ? '' : 'none';
      if (link.parentElement.matches('.home-mobile-quicklink-card__cta')) {
        link.parentElement.hidden = !match;
      }
      if (!match) continue;
      link.href = new URL('libro.html' + hash, script.src);
      link.textContent = 'Riprendi · Vol. ' + match[1] + ', pag. ' + match[2];
    }
  }
  show();
  window.addEventListener('pageshow', show);
})();
