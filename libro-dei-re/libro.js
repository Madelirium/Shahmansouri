(() => {
  'use strict';
  const data = (window.PIZZI_VOLUMI || []).sort((a,b) => a.volume - b.volume);
  const $ = id => document.getElementById(id);
  const roman = ['I','II','III','IV','V','VI','VII','VIII'];
  const normalized = value => String(value).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('it-IT');
  let volume=0, page=1, size, results=[], shown=0;
  if (!data.length) { $('pageText').textContent='Il corpus non è stato caricato.'; return; }
  function link(label, url, hiddenIfEmpty=false) { const el=$(label);el.hidden=hiddenIfEmpty&&!url; if(url) el.href=url;else el.removeAttribute('href'); }
  function renderIllustrations(pageId) {
    const panel=$('illustrations');
    panel.replaceChildren();
    const records=(window.PIZZI_ILLUSTRATIONS||[]).filter(record=>record.pagina===pageId);
    panel.hidden=!records.length;
    if(!records.length)return;
    const heading=document.createElement('h3');
    const comparable=records.filter(record=>record.asset&&record.esito!=='CANDIDATO_ICONOGRAFICO');
    heading.textContent=comparable.length>1?'Interpretazioni a confronto · '+comparable.length+' miniature':'Miniature e concordanze';
    panel.classList.toggle('comparative',comparable.length>1);
    panel.append(heading);
    for(const record of records){
      const figure=document.createElement('figure');
      if(record.esito==='CANDIDATO_ICONOGRAFICO')figure.classList.add('candidate-illustration');
      if(record.asset){
        const zoom=document.createElement('a');
        zoom.href=record.asset; zoom.target='_blank'; zoom.rel='noopener';
        const img=document.createElement('img');
        img.src=record.asset; img.alt=record.titolo; img.loading='lazy';
        zoom.append(img); figure.append(zoom);
      }
      const caption=document.createElement('figcaption');
      const title=document.createElement('strong'); title.textContent=record.titolo;
      caption.append(title);
      if(record.artista){const artist=document.createElement('p');artist.className='miniature-artist';artist.textContent=record.artista;caption.append(artist);}
      const status=document.createElement('p');
      status.textContent=record.esito==='RISCONTRO_NARRATIVO'?(record.asset?'Concordanza narrativa documentata':'Concordanza narrativa · scheda istituzionale'):record.id==='CMP-commons-zal'?'Scheda su Wikimedia Commons':record.esito==='RISCONTRO_NARRATIVO_PIZZI'?'Riscontro narrativo sul testo italiano · distici da verificare':record.esito==='RISCONTRO_NARRATIVO_SCHEDA'?'Concordanza narrativa su scheda':record.esito==='CONTESTO_NON_EPISODIO'?'Illustrazione di contesto':'Corrispondenza da verificare';
      caption.append(status);
      const details=document.createElement('p');
      details.textContent=[record.nome_istituzione,record.nome_manoscritto,record.provenienza,record.segnatura,record.inventario,record.folio,record.datazione,record.credito,record.diritti].filter(Boolean).join(' · ');
      caption.append(details);
      if(record.nota){const note=document.createElement('p');note.textContent=record.nota;caption.append(note);}
      if(record.fonte){const source=document.createElement('a');source.href=record.fonte;source.target='_blank';source.rel='noopener noreferrer';source.textContent='Scheda istituzionale ↗';caption.append(source);}
      figure.append(caption);panel.append(figure);
    }
  }
  function render(updateHash=true) {
    const v=data[volume]; const p=v.pages[page-1];
    if (!p) return;
    if(updateHash)history.replaceState(history.state,'',`#v${v.volume}-p${p.page}`);
    bookProgress.save({ ...bookProgress.read(), hash: location.hash });
    $('forget').disabled = false;
    document.querySelector('.notes').open = false;
    $('pageId').textContent=`Volume ${roman[volume]} · ${p.id}`;
    $('pageTitle').textContent = 'Volume ' + roman[volume] + ' · pagina digitale ' + p.page;
    $('printedPage').hidden = !p.printed;
    $('printedPage').textContent = p.printed
      ? 'Pagina a stampa ' + p.printed + ((p.printedOrigin || '').includes('RIFERIMENTO') ? ' (riferimento)' : '') : '';
    $('backToResults').hidden = !history.state?.fromSearch || !results.length;
    $('pageNumber').value=page;$('pageNumber').max=v.pages.length;$('volumeInfo').textContent=`${v.pages.length} pagine digitali · ${v.year}`;
    $('position').textContent='Pagina digitale '+p.page+' di '+v.pages.length;$('prev').disabled=volume===0&&page===1;$('next').disabled=volume===data.length-1&&page===v.pages.length;
    for (const b of $('volumes').querySelectorAll('button'))b.setAttribute('aria-current',String(Number(b.dataset.volume)===volume));
    const stateNames={CONFRONTO_AUTOMATICO_ALTO:'Confronto automatico: alta concordanza',CONFRONTO_AUTOMATICO_DA_RIVEDERE:'Comparazione effettuata · revisione necessaria',OCR_SENZA_CONFRONTO_TESTUALE:'OCR da revisionare',BIANCA_O_COPERTA_RISCONTRO_VISIVO:'Pagina bianca o coperta · riscontro visivo',DECORAZIONE_VERIFICATA:'Pagina decorata · riscontro visivo',WIKISOURCE_SENZA_OCR_DA_VERIFICARE:'Trascrizione da verificare'};
    const reviewNames={REL000020_RISCONTRO_CORPO_VISIVO:"Corpo del testo riscontrato a fronte della scansione",REL000020_RISCONTRO_PUNTUALE:"Riscontro puntuale REL000020 · revisione residua",REL000020_CONFRONTO_GEOMETRICO:"Confronto OCR con righe ordinate · revisione manuale residua",TRASCRIZIONE_VISIVA:'Trascrizione da facsimile',TRASCRIZIONE_VISIVA_TAVOLA:'Errata corrige riscontrato',TRASCRIZIONE_VISIVA_PARZIALE:'Paratesto · riscontro parziale',RISCONTRO_VISIVO_PUNTUALE:'Riscontro visivo puntuale',RISCONTRO_VARIANTE_PUNTUALE:'Variante lessicale riscontrata · revisione residua',RISCONTRO_INDICE_PUNTUALE:'Indice · riscontro puntuale',RISCONTRO_VISIVO_EREDITATO_REL000018:'Riscontro visivo precedente',COLLAZIONE_AUTOMATICA_TRE_FONTI_DA_REVISIONARE:'Tre fonti confrontate · revisione manuale residua',COLLAZIONE_RESIDUA:'Revisione residua'};
    $('status').textContent=reviewNames[p.reviewStatus]||stateNames[p.state]||p.state;
    $('source').textContent=p.source+(p.visualScore==null?'':` · OCR da scansione ${Math.round(p.visualScore*100)}%`);
    $('numberOrigin').textContent=(p.printedOrigin||'').replaceAll('_',' ').toLocaleLowerCase('it-IT');
    $('reviewNote').textContent=p.reviewNote||'';$('reviewNote').hidden=!p.reviewNote;
    $('errataList').replaceChildren(); for(const e of p.errata||[]){const li=document.createElement('li');li.textContent=`Riga ${e.riga}: ${e.errata} → ${e.corrige} (tavola ${e.errata_page})`;$('errataList').append(li);}$('errataNotes').hidden=!(p.errata||[]).length;
    $('pageText').classList.toggle('empty-page',!p.text);$('pageText').textContent=p.text||'Nessun testo continuo su questa pagina. Prosegui alla pagina successiva.';
    renderIllustrations(p.id);
    illustrationIndex.value=grouped.has(p.id)?p.id:"";
    const scan=$('scanPreview');scan.hidden=!p.evidence||!p.evidence.includes('pagine_senza_ocr');if(!scan.hidden)scan.src=p.evidence;else scan.removeAttribute('src');
    link('scanLink',p.scanUrl);link('original',p.scanUrl.split('?')[0]);link('wikiSource',p.wikiUrl,true);link('wikiHistory',p.history,true);
    $('sourceRights').textContent='Testo storico Pizzi; trascrizione Wikisource CC BY-SA 4.0 attribuita tramite revisione e cronologia. Il nuovo OCR indipendente deriva dal facsimile locale. Lo stato della revisione indica il livello di riscontro raggiunto.';
    $('ocrText').textContent=p.ocr||'Nessuno strato OCR.';$('wikiText').textContent=p.wiki||'Nessun testo della revisione disponibile.';$('visualOcrText').textContent=p.visualOcr||'Nessun testo rilevato dal nuovo OCR.';$('contrastReading').hidden=p.ocrContrasto===undefined;$('contrastText').textContent=p.ocrContrasto||'Nessun testo rilevato';$('previousLabel').textContent=p.source.startsWith('Revisione REL000020')?'Testo precedente REL000019':'Testo precedente REL000018';$('oldText').textContent=p.oldText||'';$('previousReading').hidden=!p.oldText;$('comparison').open=false;
    const current=(v.chapters||[]).filter(c=>c.page<=page).at(-1);$('chapter').value=current?String(current.page):'';
  }
  function firstText(v){return data[v].pages.find(p=>p.text?.trim())?.page||1;}
  function choose(v,p=1,scroll=false) {volume=Math.max(0,Math.min(data.length-1,v));page=Math.max(1,Math.min(data[volume].pages.length,Number(p)||1));const chapter=$('chapter');chapter.replaceChildren(new Option('Seleziona un’intestazione',''));for(const x of data[volume].chapters||[]){chapter.append(new Option(`${x.title} · pag. ${x.page}`,x.page));}render();
    if (scroll) {
      sidebar.open = !mobile.matches;
      $('pageTitle').focus({ preventScroll: true });
      $('testo').scrollIntoView({ behavior: 'instant' });
    }}
  for(let i=0;i<data.length;i++){const b=document.createElement('button');b.type='button';b.dataset.volume=i;b.textContent=roman[i];b.setAttribute('aria-label',`Volume ${roman[i]}`);b.addEventListener('click',()=>choose(i,firstText(i),mobile.matches));$('volumes').append(b);$('searchVolume').append(new Option(`Volume ${roman[i]}`,String(i)));}
  $('chapter').addEventListener('change',()=>{if($('chapter').value)choose(volume,Number($('chapter').value),true);});$('jump').addEventListener('submit',e=>{e.preventDefault();choose(volume,Number($('pageNumber').value),true);});
  function step(direction) {
    let v=volume, p=page;
    while(true) {
      p+=direction;
      if(p<1){if(v===0)return;v--;p=data[v].pages.length;}
      if(p>data[v].pages.length){if(v===data.length-1)return;v++;p=1;}
      if(!$('skipBlank').checked||data[v].pages[p-1].text?.trim()){choose(v,p,true);return;}
    }
  }
  $('prev').addEventListener('click',()=>step(-1));
  $('next').addEventListener('click',()=>step(1));
  const mobile = matchMedia('(max-width: 850px)');
  const sidebar = document.querySelector('.book-sidebar');
  sidebar.open = !mobile.matches;
  mobile.addEventListener('change', () => { sidebar.open = !mobile.matches; });
  $('forget').onclick = () => {
    bookProgress.save({ size });
    $('forget').disabled = true;
  };
  const savedSize = bookProgress.read().size;
  size = savedSize >= 16 && savedSize <= 34 ? savedSize : parseFloat(getComputedStyle($('pageText')).fontSize);
  document.documentElement.style.setProperty('--book-size', size + 'px');function resize(delta){size=Math.max(16,Math.min(34,size+delta));bookProgress.save({...bookProgress.read(),size});document.documentElement.style.setProperty('--book-size',`${size}px`);}$('sizeDown').addEventListener('click',()=>resize(-2));$('sizeUp').addEventListener('click',()=>resize(2));
  function highlight(element, query) {
    const text = element.textContent;
    const start = normalized(text).indexOf(query);
    if (start < 0) return;
    const mark = document.createElement('mark');
    mark.textContent = text.slice(start, start + query.length);
    element.replaceChildren(text.slice(0, start), mark, text.slice(start + query.length));
  }
  function drawResults(append=false){if(!append)$('results').replaceChildren();const stop=Math.min(results.length,shown+40);for(let i=shown;i<stop;i++){const h=results[i],item=document.createElement('article');item.className='result';const title=document.createElement('strong');title.textContent=`Volume ${roman[h.v]} · pagina digitale ${h.page}${h.printed?' (p. '+h.printed+')':''}`;const snippet=document.createElement('p');snippet.textContent=h.snippet;highlight(snippet,h.query);const btn=document.createElement('button');btn.type='button';btn.textContent='Apri pagina';btn.setAttribute('aria-label','Apri pagina · '+title.textContent);btn.onclick = () => {
      history.replaceState({ result: i, y: btn.getBoundingClientRect().top }, '', '#ricerca');
      history.pushState({ fromSearch: true }, '', location.href);
      choose(h.v, h.page, true);
      highlight($('pageText'), h.query);
    };item.append(title,snippet,btn);$('results').append(item);}shown=stop;$('more').hidden=shown>=results.length;}
  $('findForm').addEventListener('submit',e=>{e.preventDefault();const q=normalized($('query').value).trim();if(q.length<2){$('resultsCount').textContent='Scrivi almeno due caratteri.';return;}const selected=$('searchVolume').value;results=[];for(let i=0;i<data.length;i++){if(selected!=='all'&&Number(selected)!==i)continue;for(const p of data[i].pages){const text=p.text||'';const start=normalized(text).indexOf(q);if(start<0)continue;const from=Math.max(0,start-65),to=Math.min(text.length,start+q.length+95);results.push({query:q,v:i,page:p.page,printed:p.printed,snippet:(from?'…':'')+text.slice(from,to).replace(/\s+/g,' ')+(to<text.length?'…':'')});}}shown=0;$('resultsCount').textContent=results.length === 0 ? 'Nessuna pagina trovata. Prova un’altra parola o cerca in tutti i volumi.' : results.length === 1 ? '1 pagina trovata' : results.length + ' pagine trovate';drawResults();});$('more').addEventListener('click',()=>drawResults(true));
  const illustrationIndex=$('illustrationIndex');
  const grouped=new Map();
  for(const record of window.PIZZI_ILLUSTRATIONS||[]){
    if(!grouped.has(record.pagina))grouped.set(record.pagina,[]);
    grouped.get(record.pagina).push(record);
  }
  for(const [id,records] of [...grouped].sort(([a],[b])=>a.localeCompare(b))){
    const [,v,p]=id.split('-');
    const icon=records.some(record=>record.asset)?' · immagine':' · scheda';
    illustrationIndex.append(new Option(`Vol. ${roman[Number(v)-1]} · ${Number(p)} · ${records[0].titolo}${icon}`,id));
  }
  illustrationIndex.addEventListener('change',()=>{
    if(!illustrationIndex.value)return;
    const [,v,p]=illustrationIndex.value.split('-');
    choose(Number(v)-1,Number(p),true);
  });
  function openHash() {
    const hash=location.hash.match(/^#v(\d+)-p(\d+)$/);
    if(hash) choose(Number(hash[1])-1,Number(hash[2]));
    else if(!location.hash) choose(0,firstText(0));
  }
  $('returnToSearch').addEventListener('click', () => {
    if (history.state?.fromSearch && results.length) history.back();
  });
  window.addEventListener('popstate', event => {
    $('backToResults').hidden = !event.state?.fromSearch || !results.length;
    if (event.state?.result != null) {
      const button = $('results').querySelectorAll('button')[event.state.result];
      if (button) {

        requestAnimationFrame(() => {
          button.focus({ preventScroll: true });
          scrollTo({ top: scrollY + button.getBoundingClientRect().top - event.state.y, behavior: 'instant' });
        });
      }
    } else if (/^#v\d+-p\d+$/.test(location.hash)) {
      openHash();
    }
  });
  if(/^#v\d+-p\d+$/.test(location.hash)) openHash();
  else choose(0,firstText(0));
})();




