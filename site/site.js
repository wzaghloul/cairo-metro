// The menu and the language setting, shared by every page. Load it in <head>, then call SITE.bar() inside <header>.
// When the language changes, the page gets a "sitelang" event. The version (version.js) is added to the footer of every page.
window.SITE = (() => {
  // A new page goes into the menu here, and into PUBLIC in tools/build-site.mjs.
  const PAGES = [['', 'Home', 'الرئيسية'], ['planner/', 'Planner', 'الرحلات'], ['map/', 'Map', 'الخريطة'], ['about/', 'About', 'عن الموقع']];
  const KEY = 'cairo-metro-lang', root = new URL('..', document.currentScript.src).href, html = document.documentElement;
  // Opened from a folder, a link has to name the file. On the web, the short address is enough.
  const link = path => root + path + (location.protocol === 'file:' ? 'index.html' : '');
  const here = location.href.split(/[?#]/)[0].replace(/index\.html$/, '');

  const read = () => {
    try {
      const l = localStorage.getItem(KEY);
      // The planner used to keep the language with the trip.
      return l || JSON.parse(localStorage.getItem('cairo-metro-trip'))?.lang;
    } catch { return null; }
  };
  const site = {
    lang: read() === 'ar' ? 'ar' : 'en', link,
    set(lang) {
      site.lang = lang;
      try { localStorage.setItem(KEY, lang); } catch {}
      show(); dispatchEvent(new Event('sitelang'));
    },
    bar() {
      document.currentScript.insertAdjacentHTML('afterend', `<div class="in"><div class="bar"><nav>${PAGES.map(([path]) => `<a href="${link(path)}"${root + path === here ? ' aria-current="page"' : ''}></a>`).join('')}</nav><button id="lang" type="button" dir="ltr"><span lang="en">English</span><span lang="ar">العربية</span></button></div></div>`);
      document.getElementById('lang').onclick = () => site.set(site.lang === 'ar' ? 'en' : 'ar');
      show();
    }
  };
  const show = () => {
    const ar = site.lang === 'ar', button = document.getElementById('lang');
    html.lang = site.lang; html.dir = ar ? 'rtl' : 'ltr';
    const version = document.getElementById('version'); if (version) version.innerHTML = VERSION.html(ar);
    if (!button) return;
    document.querySelector('.bar nav').setAttribute('aria-label', ar ? 'القائمة الرئيسية' : 'Main menu');
    document.querySelectorAll('.bar nav a').forEach((a, i) => { a.textContent = PAGES[i][ar ? 2 : 1]; });
    button.children[0].className = ar ? '' : 'on'; button.children[1].className = ar ? 'on' : '';
    button.setAttribute('aria-label', ar ? 'التبديل إلى الإنجليزية' : 'Switch to Arabic');
  };
  addEventListener('DOMContentLoaded', () => {
    const footer = document.querySelector('footer') || document.body.appendChild(document.createElement('footer'));
    footer.insertAdjacentHTML('beforeend', '<div class="in" id="version"></div>'); show();
  });
  show();
  return site;
})();
