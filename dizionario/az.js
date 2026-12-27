(() => {
  const panel = document.getElementById('alphabet');
  const dialog = document.getElementById('azDialog');
  const toggle = document.getElementById('azToggle');
  const results = document.getElementById('results');
  const list = document.getElementById('azList');
  const letters = document.getElementById('letters');
  const mobile = matchMedia('(max-width: 680px)');
  const sections = [...list.querySelectorAll('section')];
  let active = sections[0];

  function markLetter() {
    const top = list.getBoundingClientRect().top;
    active = sections.findLast(section => section.getBoundingClientRect().top <= top + 2) || sections[0];
    for (const button of letters.children) {
      button.setAttribute('aria-pressed', String(active.id === 'az-' + button.dataset.letter));
    }
  }

  function showAlphabet(position = 0) {
    panel.hidden = false;
    toggle.setAttribute('aria-expanded', 'true');
    if (mobile.matches) {
      dialog.append(panel);
      dialog.showModal();
      document.body.classList.add('az-open');
    } else {
      results.before(panel);
      results.hidden = true;
      panel.scrollIntoView({block: 'nearest', behavior: 'instant'});
    }
    list.scrollTop = position;
    markLetter();
  }

  function closeAlphabet() {
    if (dialog.open) dialog.close();
    document.body.classList.remove('az-open');
    panel.hidden = true;
    results.before(panel);
    results.hidden = false;
    toggle.setAttribute('aria-expanded', 'false');
    if (history.state?.alphabet) {
      const state = {...history.state};
      delete state.alphabet;
      history.replaceState(state, '');
    }
    toggle.focus({preventScroll: true});
    toggle.scrollIntoView({block: 'nearest'});
  }

  toggle.onclick = () => panel.hidden ? showAlphabet() : closeAlphabet();
  document.getElementById('azClose').onclick = closeAlphabet;
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    closeAlphabet();
  });
  mobile.addEventListener('change', () => {
    if (panel.hidden) return;
    const position = list.scrollTop;
    closeAlphabet();
    showAlphabet(position);
  });
  letters.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    const section = document.getElementById('az-' + button.dataset.letter);
    list.scrollTop += section.getBoundingClientRect().top - list.getBoundingClientRect().top;
    markLetter();
  });
  list.addEventListener('scroll', markLetter);
  list.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const position = {id: link.dataset.id, scroll: list.scrollTop};
    history.replaceState({...history.state, alphabet: position}, '');
    try {
      sessionStorage.setItem('dizionario-az', JSON.stringify(position));
    } catch {}
  });

  let position = history.state?.alphabet;
  if (new URLSearchParams(location.search).has('az')) {
    try {
      position = JSON.parse(sessionStorage.getItem('dizionario-az'));
      sessionStorage.removeItem('dizionario-az');
    } catch {}
    history.replaceState(history.state, '', location.pathname);
  }
  if (position) {
    showAlphabet(position.scroll);
    list.querySelector('[data-id="' + position.id + '"]')?.focus({preventScroll: true});
  }
  window.addEventListener('pageshow', event => {
    if (event.persisted && history.state?.alphabet && panel.hidden) showAlphabet(history.state.alphabet.scroll);
  });
  document.getElementById('search').addEventListener('input', () => {
    if (!panel.hidden) {
      closeAlphabet();
      document.getElementById('search').focus();
    }
  });
})();
