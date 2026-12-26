// Every station of the metro, monorail and LRT, and the search boxes for choosing one.
// Used by the home page and the planner. Load it after site.js and data/metro.js.
//   const boxes = STATIONS.boxes({ get: id => trip[id], set: (id, name) => { … } });   fills #box-from and #box-to
window.STATIONS = (() => {
  // ---------- stations ----------
  // Key: the English name. ls: the lines that stop there (M1, M2, M3, MR for the monorail, LRT).
  const ST = {}, { M1, M2, M3 } = METRO.lines, { monorail, lrt } = METRO.rail;
  const add = (s, zone) => { ST[s.name || s.en] = { en: s.name || s.en, ar: s.nameAr || s.ar, geo: s.geo, z: zone, k: [s.words, s.mapAr].filter(Boolean).join(' '), trial: !!s.trial, ls: [] }; };
  for (const s of METRO.stations) add(s, s.zone);
  for (const r of [monorail, lrt]) for (const s of r.stops) add(s);
  for (const [l, a] of [['M1', M1], ['M2', M2], ['M3', [...M3.trunk, ...M3.north, ...M3.south]], ['MR', [monorail.from, ...monorail.stops.map(s => s.name || s.en)]], ['LRT', lrt.services.flat()]])
    for (const n of a) if (!ST[n].ls.includes(l)) ST[n].ls.push(l);
  const names = Object.keys(ST);

  // ---------- both languages ----------
  const isAr = () => SITE.lang === 'ar', pick = (en, ar) => isAr() ? ar : en;
  const second = (en, ar) => isAr() ? `<span lang="en" dir="ltr">${en}</span>` : `<span lang="ar" dir="rtl">${ar}</span>`;
  const nm = n => n && (isAr() ? ST[n].ar : n);
  const badge = l => `<span class="b" style="background:var(--${l.toLowerCase()})">${l === 'MR' ? pick('Monorail', 'مونوريل') : l}</span>`;
  const esc = t => String(t).replace(/[&<>"']/g, c => '&#' + c.charCodeAt() + ';');

  // ---------- search ----------
  const norm = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\u064b-\u0655\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[^a-z0-9\u0621-\u064a ]+/g, ' ').replace(/\s+/g, ' ').trim();
  const bare = t => norm(t).split(' ').filter(w => !/^(el|al|ال)$/.test(w)).map(w => w.replace(/^ال(?=..)/, '')).join(' ');
  const IDX = names.map(n => ({ n, en: bare(n), ar: bare(ST[n].ar), k: bare(ST[n].k) }));
  const dist = (a, b) => { let p = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; } return p[b.length]; };
  const score = (q, x) => {
    for (const t of [x.en, x.ar]) { if (t === q) return 0; if (t.startsWith(q)) return 1; }
    for (const t of [x.en, x.ar]) if ((' ' + t).includes(' ' + q)) return 2;
    if ((' ' + x.k).includes(' ' + q)) return 3;
    for (const t of [x.en, x.ar]) if (q.length > 1 && t.includes(q)) return 4;
    if (q.length >= 3) for (const t of [x.en, x.ar, ...x.en.split(' '), ...x.ar.split(' '), ...x.k.split(' ')]) {
      if (t.length < 3) continue;
      const d = Math.min(dist(q, t), dist(q, t.slice(0, q.length))); if (d <= (q.length > 5 ? 2 : 1)) return 5 + d;
    }
    return 99;
  };
  const search = q => {
    q = bare(q); if (!q) return names.slice().sort((a, b) => nm(a).localeCompare(nm(b), SITE.lang));
    return IDX.map(x => [score(q, x), x.n]).filter(x => x[0] < 99).sort((a, b) => a[0] - b[0] || a[1].length - b[1].length).slice(0, 8).map(x => x[1]);
  };

  // ---------- current location ----------
  // Kilometres in a straight line, close enough across one city
  const km = ([a, b], [c, d]) => Math.hypot((a - c) * 111.2, (b - d) * 96.2);
  const nearest = p => names.filter(n => ST[n].geo).map(n => ({ n, km: km(p, ST[n].geo) })).sort((a, b) => a.km - b.km)[0];
  const far = x => x < 1 ? [`${Math.max(50, Math.round(x * 20) * 50)} m`, `${Math.max(50, Math.round(x * 20) * 50)} متر`] : [`${x.toFixed(1)} km`, `${x.toFixed(1)} كم`];

  // ---------- the two search boxes ----------
  const HERE = '#here', LABEL = { from: ['From', 'من'], to: ['To', 'إلى'] }, HERE_TEXT = ['Use current location', 'استخدم موقعي الحالي'];
  const TARGET = '<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/></svg>';
  const boxes = ({ get, set }) => {
    const $ = i => document.getElementById(i), canLocate = isSecureContext && 'geolocation' in navigator;
    let where = null, asked = 0; // what the line under the boxes says, as [English, Arabic]
    const tell = w => { where = w; $('where').textContent = w ? pick(...w) : ''; };
    const quiet = () => { asked++; tell(null); };
    // The browser asks for permission only here, when someone picks "Use current location".
    const locate = done => {
      const me = ++asked; tell(['Finding your location…', 'جارٍ تحديد موقعك…']);
      navigator.geolocation.getCurrentPosition(({ coords: c }) => {
        if (me !== asked) return; // another station was chosen in the meantime
        const s = nearest([c.latitude, c.longitude]), [e, a] = far(s.km);
        if (s.km > 25) return tell([`You are too far from the network. The nearest station is ${s.n}, ${e} away.`, `أنت بعيد عن الشبكة. أقرب محطة هي ${ST[s.n].ar}، على بُعد ${a}.`]);
        done(s.n);
        const rough = c.accuracy > 800 ? [' Your location is only approximate, so check that this is right.', ' موقعك تقريبي، لذلك تأكد من المحطة.'] : ['', ''];
        tell([`${s.n} is the nearest station, about ${e} away in a straight line.${rough[0]}`, `${ST[s.n].ar} هي أقرب محطة، على بُعد ${a} تقريبًا في خط مستقيم.${rough[1]}`]);
      }, x => {
        if (me === asked) tell(x.code === 1 ? ['Location is blocked for this site. Type a station instead, or allow it in your browser settings.', 'الموقع محظور لهذه الصفحة. اكتب اسم المحطة، أو اسمح به من إعدادات المتصفح.']
          : ['Your location could not be found. Type a station instead.', 'تعذر تحديد موقعك. اكتب اسم المحطة.']);
      }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 });
    };
    const combo = id => {
      $('box-' + id).innerHTML = `<label for="${id}"></label><input id="${id}" role="combobox" aria-expanded="false" aria-controls="${id}-l" aria-autocomplete="list" autocomplete="off" autocorrect="off" spellcheck="false" dir="auto"><ul id="${id}-l" role="listbox" hidden></ul>`;
      const inp = $(id), ul = $(id + '-l'); let items = [], at = -1;
      const close = () => { ul.hidden = true; inp.setAttribute('aria-expanded', 'false'); inp.removeAttribute('aria-activedescendant'); at = -1; };
      const mark = () => {
        [...ul.children].forEach((e, i) => e.setAttribute('aria-selected', i === at)); const e = ul.children[at];
        if (e && items.length) { inp.setAttribute('aria-activedescendant', e.id); if (e.offsetTop < ul.scrollTop) ul.scrollTop = e.offsetTop; else if (e.offsetTop + e.offsetHeight > ul.scrollTop + ul.clientHeight) ul.scrollTop = e.offsetTop + e.offsetHeight - ul.clientHeight; }
      };
      const row = (n, i) => n === HERE ? `<li role="option" class="here" id="${id}-o${i}" data-n="${n}">${TARGET}<span class="n">${pick(...HERE_TEXT)}<small>${second(...HERE_TEXT)}</small></span></li>`
        : `<li role="option" id="${id}-o${i}" data-n="${n}"><span class="n">${nm(n)}<small>${second(n, ST[n].ar)}</small></span>${ST[n].ls.map(badge).join('')}</li>`;
      const open = q => {
        const found = search(q), first = id === 'from' && canLocate ? 1 : 0; items = first ? [HERE, ...found] : found; at = found.length && q ? first : -1; // Enter still picks the best match
        ul.innerHTML = items.map(row).join('') + (found.length ? '' : `<li class="none">${pick(`No station matches “${esc(q)}”. Try another spelling, or Arabic.`, `لا توجد محطة باسم «${esc(q)}». جرّب كتابة أخرى أو بالإنجليزية.`)}</li>`);
        ul.hidden = false; ul.scrollTop = 0; inp.setAttribute('aria-expanded', 'true'); mark();
      };
      const choose = n => { if (n === HERE) { close(); return locate(choose); } if (id === 'from') quiet(); set(id, n); inp.value = nm(n); close(); };
      inp.addEventListener('focus', () => { inp.select(); open(''); });
      inp.addEventListener('click', () => { if (ul.hidden) open(''); setTimeout(() => { if (inp.value === nm(get(id))) inp.select(); }); }); // after the browser drops the selection
      inp.addEventListener('input', () => open(inp.value));
      inp.addEventListener('keydown', e => {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (ul.hidden) return open(''); if (!items.length) return; at = (at + (e.key === 'ArrowDown' ? 1 : -1) + items.length + (at < 0 && e.key === 'ArrowUp' ? 1 : 0)) % items.length; mark(); }
        else if (e.key === 'Enter') { if (!ul.hidden) e.preventDefault(); if (!ul.hidden && items[at]) { choose(items[at]); if (id === 'from') $('to').focus(); else inp.blur(); } }
        else if (e.key === 'Escape') { inp.value = nm(get(id)); close(); }
      });
      inp.addEventListener('blur', () => { inp.value = nm(get(id)); close(); });
      ul.addEventListener('mousedown', e => e.preventDefault());
      ul.addEventListener('click', e => { const o = e.target.closest('[data-n]'); if (o) { choose(o.dataset.n); inp.blur(); } });
    };
    combo('from'); combo('to');
    // Call after a language change, or when the page itself changes the trip.
    const refresh = () => {
      for (const id of ['from', 'to']) {
        const [e, a] = LABEL[id], inp = $(id);
        $('box-' + id).firstChild.textContent = pick(`${e} · ${a}`, `${a} · ${e}`); inp.placeholder = pick('Station or area', 'محطة أو منطقة'); inp.value = nm(get(id)) || '';
        $(id + '-l').setAttribute('aria-label', id === 'from' ? pick('Start stations', 'محطات البداية') : pick('End stations', 'محطات النهاية'));
      }
      tell(where);
    };
    refresh();
    return { refresh, quiet };
  };
  return { ST, names, search, nearest, nm, badge, boxes };
})();
