(() => {
  'use strict';
  const episodes = Array.isArray(window.LIBRO_EPISODI) ? window.LIBRO_EPISODI : [];
  const search = document.getElementById('search');
  const filter = document.getElementById('filter');
  const list = document.getElementById('episodes');
  const count = document.getElementById('count');
  const normalize = value => String(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('it-IT');
  function render() {
    const query = normalize(search.value).trim();
    const visible = episodes.filter(ep => normalize(`${ep.id} ${ep.title}`).includes(query) && (filter.value === 'all' || (filter.value === 'ready' ? ep.ready : !ep.ready)));
    list.replaceChildren();
    count.textContent = `${visible.length} di ${episodes.length} schede`;
    if (!visible.length) {
      const p = document.createElement('p'); p.className = 'empty'; p.textContent = 'Nessun episodio corrispondente.'; list.append(p); return;
    }
    for (const ep of visible) {
      const card = document.createElement('article'); card.className = `episode${ep.ready ? ' ready' : ''}`;
      const tag = document.createElement('span'); tag.className = 'tag'; tag.textContent = `${ep.id} · ${ep.status}`;
      const title = document.createElement('h3'); title.textContent = ep.title;
      card.append(tag, title);
      const record = (window.PIZZI_INDICE || []).flatMap(v => v.episodes.map(e => ({...e, volume: v.volume}))).find(e => e.id === ep.id);
      const reference = document.createElement('span');
      reference.className = 'tag';
      reference.textContent = `Pizzi · vol. ${ep.volume}, p. ${ep.page}`;
      card.append(reference);
      if (record) {
        const a = document.createElement('a');
        a.href = `libro.html#v${record.volume}-p${record.pages[0]}`;
        a.textContent = 'Leggi il passo →';
        title.replaceChildren(a.cloneNode());
        title.firstChild.textContent = ep.title;
        card.append(a);
        for (const page of record.pages.slice(1)) {
          const extra = document.createElement('a');
          extra.href = `libro.html#v${record.volume}-p${page}`;
          extra.textContent = `Apri pagina digitale ${page} →`;
          card.append(extra);
        }
      }
      if (ep.ready) {
        const a = document.createElement('a');
        a.href = '#lettura';
        a.textContent = 'Leggi la scheda illustrata →';
        card.append(a);
      }
      list.append(card);
    }
  }
  search.addEventListener('input', render); filter.addEventListener('change', render); render();
  const comparativeIndex = document.getElementById('comparativeIndex');
  if (comparativeIndex) {
    const groups = new Map();
    for (const record of window.PIZZI_ILLUSTRATIONS || []) {
      if (!record.confronto || !record.asset) continue;
      if (!groups.has(record.pagina)) groups.set(record.pagina, []);
      groups.get(record.pagina).push(record);
    }
    for (const [id, records] of [...groups].sort(([a],[b]) => a.localeCompare(b))) {
      if (records.filter(r=>r.esito!=='CANDIDATO_ICONOGRAFICO').length<2 && id!=='PIZ-01-0337') continue;
      const [,v,p] = id.split('-');
      const card = document.createElement('a');
      card.href = `libro.html#v${Number(v)}-p${Number(p)}`;
      const pictures = document.createElement('div');
      pictures.className = 'compare-previews';
      for (const record of records.slice(0,2)) {
        const img = document.createElement('img');
        img.src=record.asset;img.alt=record.artista+' · '+record.datazione;img.loading='lazy';
        pictures.append(img);
      }
      const title=document.createElement('h3');title.textContent=records[0].titolo;
      const caption=document.createElement('span');caption.textContent='Volume '+Number(v)+' · '+(id==='PIZ-01-0337'?'1 immagine e 1 scheda':records.length+' opere')+' · Apri →';
      card.append(pictures,title,caption);comparativeIndex.append(card);
    }
  }
  let size = parseFloat(getComputedStyle(document.getElementById('poem')).fontSize);
  function changeSize(delta) { size = Math.max(16, Math.min(34, size + delta)); document.documentElement.style.setProperty('--poem-size', `${size}px`); }
  document.getElementById('sizeDown').addEventListener('click', () => changeSize(-2));
  document.getElementById('sizeUp').addEventListener('click', () => changeSize(2));
  const source = document.getElementById('facsimile'); const sourceButton = document.getElementById('toggleSource');
  sourceButton.addEventListener('click', () => { source.hidden = !source.hidden; sourceButton.setAttribute('aria-expanded', String(!source.hidden)); sourceButton.textContent = source.hidden ? 'Facsimile' : 'Chiudi facsimile'; });
  const dialog = document.getElementById('imageDialog'); const zoom = document.getElementById('zoom');
  zoom.addEventListener('click', () => { if (typeof dialog.showModal === 'function') dialog.showModal(); });
  document.getElementById('closeZoom').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => zoom.focus());
})();


