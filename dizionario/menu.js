const siteRoot = new URL("../", document.currentScript.src).href;
document.currentScript.insertAdjacentHTML("beforebegin", `<header class="header">
      <a class="logo-area" href="{root}index.html">
        <img src="{root}images/logo-shahmansouri-tappeti-verona.webp" alt="Shahmansouri Tappeti Persiani" width="1080" height="688" decoding="async">
      </a>
      <div class="tagline">
        <span>tappeti</span>
        <span>artigianato persiano</span>
        <span>lavaggi</span>
        <span>restauri</span>
      </div>
    </header> 
<button class="nav-mobile-toggle" type="button" aria-expanded="false" aria-controls="site-nav">Menu</button>
  <nav class="nav" id="site-nav">
    <div class="nav-mobile-brand">
        <a class="nav-mobile-brand__link" href="{root}index.html">
          <img src="{root}images/logo-shahmansouri-tappeti-verona.webp" alt="Shahmansouri Tappeti Persiani" width="1080" height="688" decoding="async">
        </a>
      </div>
   <ul>
    <li><a href="{root}index.html">home</a></li>
    <li><a href="{root}catalogo/index.html" data-track="click_catalog">catalogo</a></li>
    <li><a href="{root}tappeti.html">tappeti</a></li>
    <li><a href="{root}artigianato.html">artigianato</a></li>
    <li class="dropdown"><span class="nav-parent">iran</span>
     <ul class="submenu">
      <li><a href="{root}cultura.html">cultura</a></li>
      <li><a href="{root}persia.html">persia</a></li>
     </ul>
    </li>
    <li><a href="{root}contatti.html" data-track="click_contact_page">contatti</a></li>
    <li class="nav-language-switch"><a href="{root}index.html" class="lang-it is-active" data-track="change_language" data-language-target="it">IT</a><span>/</span><a href="{root}index-en.html" class="lang-en" data-track="change_language" data-language-target="en">EN</a></li>
   </ul>
  </nav>`.replaceAll("{root}", siteRoot));

document.addEventListener('DOMContentLoaded', () => {
  const back = document.querySelector('main > nav a[href^="../index.html#"]');
  if (!back) return;
  try {
    const position = JSON.parse(sessionStorage.getItem('dizionario-az'));
    if (position?.id !== back.hash.slice(1)) return;
    back.textContent = '← Torna all’indice A–Z';
    back.href = '../index.html?az=1';
  } catch {}
});
