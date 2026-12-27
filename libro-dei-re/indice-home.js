(() => {
  const volumes = window.PIZZI_INDICE || [];
  const container = document.getElementById('volumeIndex');
  const search = document.getElementById('chapterSearch');
  const count = document.getElementById('chapterCount');
  const roman = ['I','II','III','IV','V','VI','VII','VIII'];
  const normalize = value => String(value).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
  const link = (volume, page, title) => Object.assign(document.createElement('a'),{href:'libro.html#v'+volume+'-p'+page,textContent:title});
  function render() {
    const query = normalize(search.value).trim();
    container.replaceChildren();
    let matches = 0;
    for (const v of volumes) {
      const match = title => !query || normalize(title).includes(query) || normalize(v.title).includes(query);
      const chapters = v.chapters.filter(c => match(c.title));
      const episodes = v.episodes.filter(e => match(e.title));
      if (query && !chapters.length && !episodes.length) continue;
      matches += chapters.length + episodes.length;
      const details = document.createElement('details');
      details.className = 'volume-index';
      details.open = Boolean(query);
      const summary = document.createElement('summary');
      summary.textContent = 'Volume '+roman[v.volume-1]+' · '+v.title;
      summary.append(Object.assign(document.createElement('span'),{className:'volume-count',textContent:chapters.length+' voci'}));
      details.append(summary, link(v.volume,v.firstText,'Apri il volume →'));
      if (chapters.length) {
        const list = document.createElement('ul');
        for (const c of chapters) {
          const li = document.createElement('li');
          li.append(link(v.volume,c.page,c.title), Object.assign(document.createElement('span'),{textContent:'p. digitale '+c.page+(c.confirmed?'':' · da verificare')}));
          list.append(li);
        }
        details.append(list);
      }
      if (episodes.length) {
        const heading = document.createElement('h3');
        heading.textContent = 'Episodi documentati';
        const list = document.createElement('ul');
        for (const e of episodes) {
          const li = document.createElement('li');
          li.append(link(v.volume,e.pages[0],e.title));
          for (const p of e.pages.slice(1)) li.append(link(v.volume,p,'Pagina '+p+' →'));
          list.append(li);
        }
        details.append(heading,list);
      }
      container.append(details);
    }
    count.textContent = matches+' voci disponibili';
  }
  search.addEventListener('input',render);
  render();
})();

