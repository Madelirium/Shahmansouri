(() => {
  'use strict';
function readCatalogNavigation(options = {}) {
    const fallback = { version: 1, categories: {} };
    const config = options?.catalogNavigation;
    if (config === undefined) return fallback;
    const object = value => value !== null && typeof value === "object" && !Array.isArray(value);
    if (!object(config) || ![1, 2].includes(config.version) || !object(config.categories)) return fallback;
    if (config.version === 2) {
        if (!Array.isArray(config.macros)) return fallback;
        const ids = new Set();
        for (const macro of config.macros) {
            if (!object(macro) || typeof macro.id !== "string" || !macro.id.trim() || ids.has(macro.id)
                || ![macro.nameIt, macro.nameEn].every(value => typeof value === "string" && value.trim())
                || typeof macro.showEntry !== "boolean" || typeof macro.showFilter !== "boolean"
                || (macro.showAll !== undefined && typeof macro.showAll !== "boolean")
                || (macro.allPosition !== undefined && (!Number.isSafeInteger(macro.allPosition) || macro.allPosition < 0))
                || (macro.skipSingleCategory !== undefined && typeof macro.skipSingleCategory !== "boolean")) return fallback;
            ids.add(macro.id);
        }
        for (const record of Object.values(config.categories)) if (!object(record) || !(record.macroId === null || ids.has(record.macroId))) return fallback;
    }
    for (const [name, record] of Object.entries(config.categories)) {
        if (!name.trim() || !object(record) || (record.group !== undefined && !["rug", "nomad", "craft", "none"].includes(record.group))) return fallback;
        if (["showEntry", "showFilter"].some(key => record[key] !== undefined && typeof record[key] !== "boolean")) return fallback;
        if (config.version === 2 && record.showAll !== undefined && typeof record.showAll !== "boolean") return fallback;
        if (config.version === 2 && record.allPosition !== undefined && (!Number.isSafeInteger(record.allPosition) || record.allPosition < 0)) return fallback;
        if (record.subcategories !== undefined) {
            if (!object(record.subcategories)) return fallback;
            for (const [subtype, settings] of Object.entries(record.subcategories)) {
                if (!subtype.trim() || !object(settings) || ["showEntry", "showFilter"].some(key => settings[key] !== undefined && typeof settings[key] !== "boolean")) return fallback;
            }
        }
    }
    return config;
}

function catalogNavigationCategory(category, navigation) {
    const defaults = category === "Tappeti" ? "rug" : category === "Nomadici" ? "nomad"
        : ["Maiolica", "Khatam", "Papier-mâché", "Miniatura", "Cesellatura"].includes(category) ? "craft" : "none";
    const record = navigation.categories[category] || {};
    if (navigation.version === 2) {
        const macroId = record.macroId || null;
        const macro = navigation.macros.find(item => item.id === macroId);
        return { group: macroId, macroId, showEntry: (record.showEntry ?? (macroId !== null)) && (!macro || macro.showEntry),
            showFilter: (record.showFilter ?? true) && (!macro || macro.showFilter) };
    }
    const group = record.group === undefined ? defaults : record.group;
    return { group, showEntry: group !== "none" && (record.showEntry === undefined ? true : record.showEntry),
        showFilter: record.showFilter === undefined ? true : record.showFilter };
}

function catalogNavigationSubcategory(category, subtype, navigation) {
    const record = navigation.categories[category]?.subcategories?.[subtype] || {};
    return { showEntry: record.showEntry === undefined ? true : record.showEntry,
        showFilter: record.showFilter === undefined ? true : record.showFilter };
}

function sortCatalogNavigation(values, order, historical = []) {
    const explicit = Array.isArray(order) ? order.filter(value => typeof value === "string") : [];
    const priority = value => explicit.includes(value) ? explicit.indexOf(value) : explicit.length + (historical.includes(value) ? historical.indexOf(value) : historical.length);
    return [...new Set(values)].sort((left, right) => priority(left) - priority(right) || left.localeCompare(right, "it"));
}

  const layer = document.getElementById('catalog-initial-layer');
  if (!layer || typeof layer.showModal !== 'function') return;
  const query = new URLSearchParams(location.search);
  const hasSelection=['category','categories','subcategory','subcategories','classification','q','search','tag','material','materials','lengthMin','lengthMax','widthMin','widthMax','sort'].some(key => query.getAll(key).some(value => value.trim()));
  const english = document.documentElement.lang === 'en';
  const first = document.getElementById('initial-choices');
  const groups = [
    {key:'rug', trigger:'[data-open-rugs]', categories:['Tappeti'], attribute:'data-rug'},
    {key:'nomad', trigger:'[data-open-nomads]', categories:['Nomadici'], attribute:'data-nomad'},
    {key:'craft', trigger:'[data-open-crafts]', categories:['Maiolica','Khatam','Papier-mâché','Miniatura','Cesellatura'], attribute:'data-craft'}
  ];
  let active = null;
  let macroBack = null;
  let visualRoot = null, opener = null, showRoot = null;
  const closeChooser=document.createElement('button'); closeChooser.type='button'; closeChooser.className='initial-close preview-close'; closeChooser.textContent='×';closeChooser.setAttribute('aria-label',english?'Close categories':'Chiudi categorie');layer.append(closeChooser);closeChooser.addEventListener('click',()=>layer.close());
  const categoryKeys = ['category','categories','subcategory','subcategories','classification'];
  const measureKeys = ['lengthMin','lengthMax','widthMin','widthMax'];
  const cataloguePage = '/catalogo/' + (english ? 'index-en.html' : 'index.html');
  const catalogueAnchor = english ? '#products' : '#prodotti';
  function destination(params, all = false) {
    const current = new URLSearchParams(location.search);
    const selection = source => categoryKeys.map(key =>
      source.getAll(key).map(value => value.trim()).filter(Boolean).sort());
    const changed = all || JSON.stringify(selection(params)) !== JSON.stringify(selection(current));
    const next = new URLSearchParams(params);
    for (const [key, value] of current) {
      if (!categoryKeys.includes(key) && !(changed && measureKeys.includes(key))) {
        next.append(key, value);
      }
    }
    return cataloguePage + (next.size ? '?' + next : '') + (all ? catalogueAnchor : '');
  }

  function appendProductCount(target, count) {
    const label = document.createElement('small');
    label.className = 'initial-banner__product-count';
    label.textContent = english
      ? (count === 1 ? '1 product' : count + ' products')
      : (count === 1 ? '1 prodotto' : count + ' prodotti');
    target.append(label);
  }

  function makeAllCard(count) {
    const card = document.createElement('a');
    card.className = 'initial-banner initial-banner--all';
    const artwork = document.createElement('div');
    artwork.className = 'initial-banner__catalogue-icon';
    artwork.setAttribute('aria-hidden', 'true');
    artwork.textContent = '▦';
    const text = document.createElement('span');
    const title = document.createElement('strong');
    title.textContent = english ? 'Entire catalogue' : 'Tutto il catalogo';
    text.append(title);
    if (count !== undefined) appendProductCount(text, count);
    card.append(artwork, text);
    const updateLink = () => { card.href = destination(new URLSearchParams(), true); };
    updateLink();
    card.addEventListener('click', () => {
      updateLink();
      layer.close();
    });
    return card;
  }

  first?.append(makeAllCard());
  layer.addEventListener('click', event => {
    if (event.defaultPrevented) return;
    const card = event.target.closest('a.initial-banner');
    if (!card || card.classList.contains('initial-banner--all')) return;
    const url = new URL(card.href, location.href);
    const params = new URLSearchParams();
    for (const [key, value] of url.searchParams) {
      if (categoryKeys.includes(key)) params.append(key, value);
    }
    if (params.size) card.href = destination(params);
  });
  // Motion does not delay navigation or focus. Cancel any previous view animation.
  let entryMotion = null;
  function animateEntry(target, direction = 0) {
    entryMotion?.cancel(); entryMotion = null;
    if (!layer.open || !target || typeof target.animate !== 'function' ||
        (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
    entryMotion = target.animate([{ opacity: .82, transform: direction ? 'translateX('+ (direction * 12) +'px)' : 'translateY(6px)' },
        { opacity: 1, transform: 'none' }], { duration: 180, easing: 'cubic-bezier(.2,.7,.25,1)' });
  }
  const overflow = document.documentElement.style.overflow;
  function reset(focus = true) {
    if (!active) return;
    const previous = active;
    previous.panel.hidden = true;
    previous.trigger.setAttribute('aria-expanded','false');
    first.hidden = false;
    layer.classList.remove('crafts-open');
    layer.scrollTop = 0;
    active = null;
    if (focus) { previous.trigger.focus({preventScroll:true}); animateEntry(first,-1); }
  }
  for (const group of groups) {
    group.panel = document.getElementById(`${group.key}-choices`);
    group.trigger = layer.querySelector(group.trigger);
    group.back = document.getElementById(`${group.key}-back`);
    if (!group.panel || !group.trigger || !group.back || !first) return;
    group.trigger.addEventListener('click', event => {
      event.preventDefault(); reset(false); active = group;
      first.hidden = true; group.panel.hidden = false;
      group.trigger.setAttribute('aria-expanded','true');
      layer.classList.add('crafts-open'); layer.scrollTop = 0;
      group.back.focus({preventScroll:true}); animateEntry(group.panel,1);
    });
    group.back.addEventListener('click', () => { if (!group.backFromCategory?.()) reset(); });
    group.panel.querySelectorAll('small').forEach(el => el.textContent = english ? 'Open catalogue' : 'Apri catalogo');
  }
  layer.addEventListener('cancel', event => { if (macroBack && macroBack()) {event.preventDefault(); return;} if (active) {event.preventDefault(); if (!active.backFromCategory?.()) reset();} });
  layer.addEventListener('close', () => {
    entryMotion?.cancel(); entryMotion=null;
    if(macroBack)while(macroBack(false)){};
    active?.backFromCategory?.(false);
    reset(false); document.documentElement.style.overflow = overflow;
    const title = document.querySelector('main h1');
    if(opener){opener.focus({preventScroll:true});opener=null;}else if (title) {title.setAttribute('tabindex','-1');title.focus({preventScroll:true});}
  });
  function open(trigger=null) {if(layer.open)return;opener=trigger;showRoot?.(Boolean(trigger));layer.showModal();document.documentElement.style.overflow='hidden';const view=visualRoot||first;(view.querySelector('a')||closeChooser).focus({preventScroll:true});animateEntry(view);}
  document.querySelectorAll('[data-explore-categories]').forEach(button=>button.addEventListener('click',()=>open(button)));
  if(!hasSelection && location.hash !== catalogueAnchor){if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',()=>open(),{once:true});else open();}
  function photo(image, rows) {
    const candidates = rows.filter(p => typeof (p.coverImage640 || p.coverImage) === 'string' && (p.coverImage640 || p.coverImage).startsWith('/catalogo/products/media/'));
    if (!image || !candidates.length) return;
    const product = candidates[Math.floor(Math.random()*candidates.length)];
    const url = product.coverImage640 || product.coverImage;
    // Only local public images; a failed preload retains the original fallback.
    if (typeof url !== 'string' || !url.startsWith('/catalogo/products/media/')) return;
    const preload = new Image();
    preload.onload = () => {image.src=url;image.hidden=false;image.dataset.randomProduct=product.id||product.slug||'';};
    preload.src=url;
  }
  Promise.all([
    fetch(new URL('products.json',document.baseURI)).then(r => {if(!r.ok)throw Error('products');return r.json();}),
    fetch(new URL('catalog-options.json',document.baseURI)).then(r => r.ok?r.json():{}).catch(()=>({}))
  ]).then(([data,options]) => {
    const all = Array.isArray(data)?data:data.products;
    if (!Array.isArray(all)) return;
    options = options && typeof options === 'object' && !Array.isArray(options) ? options : {};
    const products = all.filter(p => !english || p.hasEnglish).map(p => ProductClassification.projectClassification(p,options));
    const assignments = product => product.categoryAssignments;
    const categories = product => assignments(product).map(assignment => assignment.category);
    const subcategories = (product,category) => assignments(product).filter(assignment => assignment.category===category).flatMap(assignment => assignment.subcategories);
    function pairedLabel(category, value) {
      for (const product of products) {
        const assignment=assignments(product).find(assignment => assignment.category===category);
        if(!assignment)continue;
        if(value===undefined&&assignment.categoryEn)return assignment.categoryEn;
        const index=assignment.subcategories.indexOf(value);
        if(index>=0&&assignment.subcategoriesEn?.[index])return assignment.subcategoriesEn[index];
      }
      return null;
    }
    const categoryLabel = value => english ? pairedLabel(value) || options.categoryLabelsEn?.[value] || ({Tappeti:'Rugs',Nomadici:'Nomadic',Miniatura:'Miniature',Cesellatura:'Metal chasing'})[value] || value : value;
    const subLabel = (category,value) => english ? pairedLabel(category,value) || options.subcategoryLabelsEnByCategory?.[category]?.[value] || options.subcategoryLabelsEn?.[value] || value : value;
    const navigation = readCatalogNavigation(options);
    const knownCategories = [...new Set([...(Array.isArray(options.categories) ? options.categories : []),
      ...Object.keys(options.subcategoriesByCategory || {}), ...Object.keys(navigation.categories), ...products.flatMap(categories)])].filter(value=>typeof value==='string'&&value.trim());
    if(navigation.version===2) {
      const root = document.createElement('div'); root.className='initial-banners'; root.hidden=true;
      const panel=document.createElement('section');panel.hidden=true;
      const header=document.createElement('header');header.className='craft-header';
      const back=document.createElement('button');back.type='button';back.className='macro-navigation-back';back.textContent=english?'← Back':'← Indietro';
      const heading=document.createElement('h2');heading.id='macro-navigation-heading';panel.setAttribute('aria-labelledby',heading.id);
      header.append(back,heading);const grid=document.createElement('div');grid.className='craft-grid';panel.append(header,grid);
      const stack=[];const viewCache=new WeakMap();let rootScroll=0;const ordered=sortCatalogNavigation(knownCategories,options.categoryOrder,['Tappeti']);
      let visibility = "showEntry";
      const union=keys=>products.filter(product=>categories(product).some(category=>keys.includes(category)));
      const visibleSubtypes=(category,rows)=>sortCatalogNavigation(rows.flatMap(product=>subcategories(product,category)),options.subcategoryOrderByCategory?.[category])
        .filter(subtype=>catalogNavigationSubcategory(category,subtype,navigation)[visibility]);
      const categoryShowAll=category=>navigation.categories[category]?.showAll!==false;
      const appendTiles=(target,tiles,allCard,position)=>{
        if(allCard)tiles.splice(position===undefined?tiles.length:Math.min(position,tiles.length),0,allCard);
        target.append(...tiles);
      };
      function makeCard(label, rows, keys, subtype, action) {
        const card=document.createElement('a');card.className='initial-banner';const params=new URLSearchParams();
        if(subtype)params.set('classification',JSON.stringify([keys[0],subtype]));else keys.forEach(key=>params.append('category',key));
        if (keys.length) card.href = destination(params);
        if(action){card.setAttribute('role','button');card.tabIndex=0;card.addEventListener('click',event=>{event.preventDefault();action(card);});card.addEventListener('keydown',event=>{if(event.key===' '){event.preventDefault();action(card);}});}
        const image=document.createElement('img');image.alt='';image.className='entry-reserved-photo';image.hidden=true;photo(image,rows);
        const text=document.createElement('span');const title=document.createElement('strong');title.textContent=label;
        text.append(title);
        if (visibility === "showFilter") appendProductCount(text, rows.length);
        card.append(image,text);return card;
      }
      const categoryView=(category,label)=>target=>{
        const rows=union([category]);
        const tiles=[];
        for(const subtype of visibleSubtypes(category,rows)){
          tiles.push(makeCard(subLabel(category,subtype),rows.filter(product=>subcategories(product,category).includes(subtype)),[category],subtype));
        }
        const allCard=rows.length&&categoryShowAll(category)?makeCard(english?`All ${label}`:`Tutti: ${label}`,rows,[category]):null;
        appendTiles(target,tiles,allCard,navigation.categories[category]?.allPosition);
      };
      function display(view,trigger){
        const previous=stack.at(-1); if(previous)previous.scroll=layer.scrollTop;else rootScroll=layer.scrollTop;
        let entry=viewCache.get(trigger);if(!entry){entry={view,trigger,triggerLabel:trigger.querySelector('strong').textContent,scroll:0,cards:null};viewCache.set(trigger,entry);}stack.push(entry);
        render();back.focus({preventScroll:true});animateEntry(grid,1);
      }
      function render(){
        const current=stack.at(-1);root.hidden=Boolean(current);panel.hidden=!current;layer.classList.toggle('crafts-open',Boolean(current));
        if(current){
          heading.textContent=current.view.label;
          if(current.cards)grid.replaceChildren(...current.cards);
          else {grid.replaceChildren();current.view.render(grid);if(!grid.children.length){const empty=document.createElement('p');empty.setAttribute('role','status');empty.textContent=english?'No products available in this group.':'Nessun prodotto disponibile in questo gruppo.';grid.append(empty);}current.cards=Array.from(grid.children);}
        }else grid.replaceChildren();
        layer.scrollTop=current?current.scroll:rootScroll;
      }
      function categoryCard(category){const label=categoryLabel(category);const rows=union([category]);const opensPanel=categoryShowAll(category)||visibleSubtypes(category,rows).length>0;return makeCard(label,rows,[category],null,opensPanel?trigger=>display({label,render:categoryView(category,label)},trigger):undefined);}
      function buildRoot(filterMode) {
        visibility = filterMode ? "showFilter" : "showEntry";
        const visible = ordered.filter(category => catalogNavigationCategory(category, navigation)[visibility]);
        root.replaceChildren();
        const search = new URLSearchParams(location.search);
        if (filterMode && (search.get('search')?.trim() || search.get('q')?.trim())) {
          const note = document.createElement('p');
          note.className = 'catalog-count-note';
          note.textContent = english
            ? 'Counts include all products in each category. Your search still applies.'
            : 'I conteggi includono tutti i prodotti della categoria. La ricerca rimane attiva.';
          root.append(note);
        }
      for(const macro of navigation.macros.filter(item=>item[visibility])){
        const label=english?macro.nameEn:macro.nameIt;
        const keys=visible.filter(category=>catalogNavigationCategory(category,navigation).macroId===macro.id);const rows=union(keys);
        const populatedKeys=keys.filter(category=>union([category]).length>0);
        if(macro.skipSingleCategory===true&&populatedKeys.length===1){
          const category=populatedKeys[0],categoryRows=union([category]),categoryName=categoryLabel(category);
          const opensPanel=categoryShowAll(category)||visibleSubtypes(category,categoryRows).length>0;
          root.append(makeCard(label,categoryRows,[category],null,opensPanel?trigger=>display({label:categoryName,render:categoryView(category,categoryName)},trigger):undefined));
          continue;
        }
        root.append(makeCard(label,rows,keys,null,trigger=>display({label,render:target=>{
          const tiles=keys.filter(category=>union([category]).length).map(categoryCard);
          const allCard=rows.length&&macro.showAll!==false?makeCard(english?`All ${label}`:`Tutti: ${label}`,rows,keys):null;
          appendTiles(target,tiles,allCard,macro.allPosition);
        }},trigger)));
      }
      root.append(makeAllCard(filterMode ? products.length : undefined));
      for(const category of visible.filter(key=>!catalogNavigationCategory(key,navigation).macroId))if(union([category]).length)root.append(categoryCard(category));
      }
      showRoot = buildRoot;
      buildRoot(Boolean(opener));
      macroBack=(focus=true)=>{if(!stack.length)return false;const previous=stack.pop();render();if(focus){const container=stack.length?grid:root;const destination=previous.trigger.isConnected?previous.trigger:[...container.querySelectorAll('a')].find(card=>card.querySelector('strong').textContent===previous.triggerLabel);(destination||container.querySelector('a')||back).focus({preventScroll:true});animateEntry(container,-1);}return true;};
      back.addEventListener('click',()=>macroBack());
      reset(false);first.hidden=true;for(const group of groups)group.panel.hidden=true;
      layer.append(root,panel);visualRoot=root;root.hidden=false;if(layer.open){root.querySelector('a')?.focus({preventScroll:true});animateEntry(root);}
      return;
    }
    for (const group of groups) {
      const historicalCategories = group.categories;
      group.categories = sortCatalogNavigation(knownCategories.filter(category => {
        const settings=catalogNavigationCategory(category,navigation);
        return settings.group===group.key&&settings.showEntry;
      }),options.categoryOrder,historicalCategories);
      const rows = products.filter(p => categories(p).some(c => group.categories.includes(c)));
      photo(group.trigger.querySelector('img'),rows);
      const grid = group.panel.querySelector('.craft-grid');
      const existing = [...grid.querySelectorAll(`[${group.attribute}]`)];
      const template = existing[0];
      if(!template)continue;
      const focused=document.activeElement;
      const focusedCard=existing.find(card=>card===focused||card.contains?.(focused));
      const used = new Set();
      const generated = [];
      function addCard(kind,category,subtype,matches,label) {
        if(!matches.length)return;
        const value=kind==='all'?'':kind==='category'?(group.key==='craft'?category:`category:${category}`):group.key==='craft'?JSON.stringify([category,subtype]):subtype;
        const reusable=existing.find(card=>!used.has(card)&&card.getAttribute(group.attribute)===value);
        const card=reusable||template.cloneNode(true);
        used.add(card);card.hidden=false;
        card.removeAttribute?.('role');card.removeAttribute?.('aria-expanded');
        card.setAttribute(group.attribute,value);
        card.setAttribute('data-entry-category',category);
        card.setAttribute('data-entry-subcategory',subtype);
        card.setAttribute('data-entry-kind',kind);
        const params = new URLSearchParams();
        if(kind==='subcategory')params.set('classification',JSON.stringify([category,subtype]));
        else if(kind==='category')params.set('category',category);
        else group.categories.forEach(value=>params.append('category',value));
        card.href = `/catalogo/${english?'index-en.html':'index.html'}?${params}`;
        card.querySelector('strong').textContent=label;
        card.querySelector('small').textContent = `${matches.length} ${english?(matches.length===1?'piece':'pieces'):(matches.length===1?'pezzo':'pezzi')}`;
        if(!reusable&&card.querySelector('img'))card.querySelector('img').hidden=true;
        photo(card.querySelector('img'),matches);
        grid.append(card);generated.push(card);return card;
      }
      const craftRoots=[];
      const craftChildren=[];
      let selectedCraft=null;
      const craftHeading=group.key==='craft'?group.panel.querySelector('h2'):null;
      const originalCraftHeading=craftHeading?.textContent;
      if(group.key==='craft')group.backFromCategory=(focus=true)=>{
        if(!selectedCraft)return false;
        const previous=selectedCraft;selectedCraft=null;
        craftChildren.forEach(card=>{card.hidden=true;});craftRoots.forEach(card=>{card.hidden=false;});
        previous.setAttribute('aria-expanded','false');
        if(craftHeading)craftHeading.textContent=originalCraftHeading;
        layer.scrollTop=0;if(focus){previous.focus({preventScroll:true});animateEntry(grid,-1);}return true;
      };
      for(const category of group.categories) {
        const categoryRows=rows.filter(product=>categories(product).includes(category));
        const contextual=group.categories.length>1||group.key==='craft';
        const categoryCard=contextual?addCard('category',category,'',categoryRows,categoryLabel(category)):null;
        if(group.key==='craft'&&categoryCard)craftRoots.push(categoryCard);
        const historicalSubtypes=(group.key==='rug'&&category==='Tappeti')||(group.key==='nomad'&&category==='Nomadici')
          ?existing.filter(card=>card.getAttribute(group.attribute)).map(card=>card.getAttribute(group.attribute)):[];
        const values=sortCatalogNavigation(categoryRows.flatMap(product=>subcategories(product,category)),options.subcategoryOrderByCategory?.[category],historicalSubtypes)
          .filter(subtype=>catalogNavigationSubcategory(category,subtype,navigation).showEntry);
        const categoryChildren=[];
        for(const subtype of values) {
          const matches=categoryRows.filter(product=>subcategories(product,category).includes(subtype));
          const card=addCard('subcategory',category,subtype,matches,contextual&&group.key!=='craft'?`${categoryLabel(category)} → ${subLabel(category,subtype)}`:subLabel(category,subtype));
          if(group.key==='craft'&&card)categoryChildren.push(card);
        }
        if(group.key==='craft'&&categoryCard){
          const all=addCard('category',category,'',categoryRows,english?`All ${categoryLabel(category)}`:`Tutti: ${categoryLabel(category)}`);
          if(all){all.setAttribute('data-entry-kind','category-all');categoryChildren.push(all);}
          for(const card of categoryChildren){card.hidden=true;craftChildren.push(card);}
          categoryCard.setAttribute('role','button');categoryCard.setAttribute('aria-expanded','false');
          const openCategory=event=>{event.preventDefault();selectedCraft=categoryCard;craftRoots.forEach(card=>{card.hidden=true;});craftChildren.forEach(card=>{card.hidden=!categoryChildren.includes(card);});categoryCard.setAttribute('aria-expanded','true');if(craftHeading)craftHeading.textContent=categoryLabel(category);layer.scrollTop=0;group.back.focus({preventScroll:true});animateEntry(grid,1);};
          categoryCard.addEventListener('click',openCategory);
          categoryCard.addEventListener('keydown',event=>{if(event.key===' ')openCategory(event);});
        }
      }
      const allLabel=group.key==='rug'?(english?'All rugs':'Tutti i tappeti'):group.key==='nomad'?(english?'All nomadic textiles':'Tutti i manufatti nomadici'):(english?'All handicrafts':'Tutto l’artigianato');
      const allGroupCard=addCard('all','','',rows,allLabel);
      if(group.key==='craft'&&allGroupCard)craftRoots.push(allGroupCard);
      existing.filter(card=>!used.has(card)).forEach(card=>{card.hidden=true;});
      if(!rows.length) {
        const message=template.querySelector('small').cloneNode(true);
        message.textContent=english?'No products available in this group.':'Nessun prodotto disponibile in questo gruppo.';
        message.setAttribute('role','status');grid.append(message);
        const caption=group.trigger.querySelector('small');
        if(caption)caption.textContent=english?'No products available':'Nessun prodotto disponibile';
        const image=group.trigger.querySelector('img');if(image)image.hidden=true;
      }
      if(focusedCard&&!used.has(focusedCard))group.back.focus({preventScroll:true});
    }
  }).catch(()=>{/* Existing links and static fallback photos stay usable. */});
})();

(() => {
  const panel = document.getElementById('catalog-initial-layer');
  if (!panel || typeof ResizeObserver !== "function" || typeof MutationObserver !== "function" || panel.querySelector(".trial-top")) return;
  const en = document.documentElement.lang === 'en';
  const mobile = matchMedia('(max-width: 899px)');
  const bar = document.createElement('header');
  bar.className = 'trial-top';
  panel.prepend(bar);

  const hint = document.createElement('div');
  hint.className = 'trial-hint';
  hint.textContent = en ? 'Scroll for more categories ↓' : 'Scorri per altre categorie ↓';
  hint.hidden = true;
  panel.append(hint);
  const rail = document.createElement('div');
  rail.className = 'trial-scroll-rail';
  rail.setAttribute('aria-hidden', 'true');
  rail.hidden = true;
  const thumb = document.createElement('span');
  rail.append(thumb);
  panel.append(rail);
  let frame = 0;
  let backControl = null;
  let backHeader = null;
  function refresh() {
    frame = 0;
    const close = panel.querySelector('.preview-close');
    if (close && close.parentElement !== bar) bar.append(close);
    if (backControl && (!mobile.matches || backHeader.closest('[hidden]'))) {
      backHeader.prepend(backControl);
      backControl = backHeader = null;
    }
    if (mobile.matches && !backControl) {
      const back = [...panel.querySelectorAll('.craft-header button')].find(button => !button.closest('[hidden]'));
      if (back) {
        const focused = document.activeElement === back;
        backControl = back;
        backHeader = back.closest('.craft-header');
        bar.prepend(back);
        if (focused) back.focus({ preventScroll: true });
      }
    }
    if (panel.lastElementChild !== hint) panel.append(hint);
    const scrollRange = panel.scrollHeight - panel.clientHeight;
    const canScroll = mobile.matches && panel.open && scrollRange > hint.offsetHeight + 4;
    hint.hidden = !canScroll || scrollRange - panel.scrollTop <= hint.offsetHeight + 4;
    rail.hidden = !canScroll;
    if (canScroll) {
      const length = Math.max(12, 100 * panel.clientHeight / panel.scrollHeight);
      const progress = Math.min(1, Math.max(0, panel.scrollTop / scrollRange));
      thumb.style.height = `${length}%`;
      thumb.style.top = `${progress * (100 - length)}%`;
    }
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(refresh);
  }
  panel.addEventListener('scroll', schedule, { passive: true });
  mobile.addEventListener('change', schedule);
  new ResizeObserver(schedule).observe(panel);
  new MutationObserver(schedule).observe(panel, {
    childList: true, subtree: true, attributes: true, attributeFilter: ['open', 'class', 'hidden']
  });
  schedule();
})();

