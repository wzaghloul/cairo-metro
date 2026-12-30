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
  const nearby = (p, count) => names.filter(n => ST[n].geo).map(n => ({ n, km: km(p, ST[n].geo) })).sort((a, b) => a.km - b.km).slice(0, count);
  const nearest = p => nearby(p, 1)[0], MOST_KM = 25;
  const far = x => x < 1 ? [`${Math.max(50, Math.round(x * 20) * 50)} m`, `${Math.max(50, Math.round(x * 20) * 50)} متر`] : [`${x.toFixed(1)} km`, `${x.toFixed(1)} كم`];

  // ---------- coordinates and Google Maps links ----------
  // Reads "30.0444, 31.2357", "30.0444° N, 31.2357° E", "30°02'39.8\"N 31°14'08.5\"E" and Arabic digits. Gives [latitude, longitude] or null.
  const plain = t => t.replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/[٠-٩]/g, c => c.charCodeAt() - 1632).replace(/٫/g, '.').replace(/[،؛;]/g, ',').replace(/−/g, '-')
    .replace(/شمال[اً]*/g, 'N').replace(/جنوب[اً]*/g, 'S').replace(/شرق[اً]*/g, 'E').replace(/غرب[اً]*/g, 'W').replace(/[شجقغ]/g, c => 'NSEW'['شجقغ'.indexOf(c)]).replace(/[º˚]/g, '°').replace(/''|[″“”]/g, '"').replace(/[′’‘`´]/g, "'").trim();
  const inRange = (a, b) => Math.abs(a) <= 90 && Math.abs(b) <= 180 ? [a, b] : null;
  const coords = text => {
    let t = plain(text); if (/^\(?\s*[-+\d]/.test(t)) t = t.replace(/(["'°\d]\s*[NSEW])(?=\d)/gi, '$1 '); // 30°2'N31°14'E
    const N = '(\\d+(?:\\.\\d+)?)', one = `([NSEW])?\\s*([-+])?${N}\\s*(?:°\\s*(?:${N}\\s*'\\s*(?:${N}\\s*"\\s*)?)?)?([NSEW])?`;
    const m = t.match(new RegExp(`^\\(?\\s*${one}(\\s*,\\s*|\\s+)${one}\\s*\\)?$`, 'i')); if (!m) return null;
    if (!/[.,°NSEW]/i.test(t)) return null; // two bare whole numbers are not a place
    const read = ([before, sign, d, min = 0, sec = 0, after]) => {
      const side = (before || after || '').toUpperCase(); if (before && after || min >= 60 || sec >= 60) return null;
      return { v: (+d + min / 60 + sec / 3600) * (sign === '-' || side === 'S' || side === 'W' ? -1 : 1), axis: /[NS]/.test(side) ? 'lat' : /[EW]/.test(side) ? 'lng' : '' };
    };
    const a = read(m.slice(1, 7)), b = read(m.slice(8, 14)); if (!a || !b || a.axis && a.axis === b.axis) return null;
    return a.axis === 'lng' || b.axis === 'lat' ? inRange(b.v, a.v) : inRange(a.v, b.v);
  };
  // What the text says about a place: { p: [latitude, longitude] }, { short: true } or { empty: true } for a link without coordinates, or null.
  const place = text => {
    const link = text.match(/(?:https?:\/\/|geo:|(?:www\.)?(?:maps\.)?google\.|maps\.app\.goo\.gl|goo\.gl)\S*/i)?.[0];
    if (!link) { const p = coords(text); return p && { p }; }
    if (/^(https?:\/\/)?(maps\.app\.goo\.gl|goo\.gl\/maps|g\.co)\b/i.test(link)) return { short: true };
    if (!/^geo:|^(https?:\/\/)?((www|maps)\.)?google\.[a-z.]+(\/maps|\/?\?|\/)/i.test(link)) return null;
    let u = link; try { u = decodeURIComponent(link.replace(/\+/g, ' ')); } catch {}
    const D = '(-?\\d+(?:\\.\\d+)?)', last = (re, swap) => { const m = [...u.matchAll(new RegExp(re, 'g'))].at(-1); return m && (swap ? inRange(+m[2], +m[1]) : inRange(+m[1], +m[2])); };
    const p = last(`!3d${D}!4d${D}`) || last(`!2d${D}!3d${D}`, true) || last(`!1d${D}!2d${D}`, true) // the pin, an embedded map, then the end of a route
      || last(`[?&](?:q|query|ll|destination|daddr|center|sll)=(?:loc:)?\\s*${D}\\s*,\\s*${D}`) || last(`^geo:${D},${D}`)
      || u.split(/[?#]/)[0].split('/').reverse().map(x => x[0] === '@' ? null : coords(x)).find(Boolean) // written in the address itself
      || last(`@${D},${D}`); // the middle of the map
    return p ? { p } : { empty: true };
  };

  // ---------- the two search boxes ----------
  const HERE = '#here', LABEL = { from: ['From', 'من'], to: ['To', 'إلى'] }, HERE_TEXT = ['Use current location', 'استخدم موقعي الحالي'];
  const TARGET = '<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/></svg>';
  const boxes = ({ get, set }) => {
    const $ = i => document.getElementById(i), canLocate = isSecureContext && 'geolocation' in navigator;
    // What the lines under the boxes say. w: [English, Arabic]. n: the station it is about, so that it goes when the station does.
    // Notes about coordinates also reach the next page of this visit. They hold the station and the distance, never the coordinates.
    const KEEP = 'cairo-metro-notes'; let notes = {}, asked = 0;
    try { notes = JSON.parse(sessionStorage.getItem(KEEP)) || {}; } catch {}
    const write = () => $('where').replaceChildren(...['from', 'to'].filter(id => notes[id] && (!notes[id].n || notes[id].n === get(id))).map(id => Object.assign(document.createElement('span'), { textContent: pick(...notes[id].w) })));
    const tell = (id, w, n, keep) => {
      notes[id] = w && { w, n, keep }; write();
      try { sessionStorage.setItem(KEEP, JSON.stringify(Object.fromEntries(Object.entries(notes).filter(([, x]) => x?.keep)))); } catch {}
    };
    const quiet = () => { asked++; tell('from', null); tell('to', null); };
    // The browser asks for permission only here, when someone picks "Use current location".
    const locate = done => {
      const me = ++asked; tell('from', ['Finding your location…', 'جارٍ تحديد موقعك…']);
      navigator.geolocation.getCurrentPosition(({ coords: c }) => {
        if (me !== asked) return; // another station was chosen in the meantime
        const s = nearest([c.latitude, c.longitude]), [e, a] = far(s.km);
        if (s.km > MOST_KM) return tell('from', [`You are too far from the network. The nearest station is ${s.n}, ${e} away.`, `أنت بعيد عن الشبكة. أقرب محطة هي ${ST[s.n].ar}، على بُعد ${a}.`]);
        done(s.n);
        const rough = c.accuracy > 800 ? [' Your location is only approximate, so check that this is right.', ' موقعك تقريبي، لذلك تأكد من المحطة.'] : ['', ''];
        tell('from', [`${s.n} is the nearest station, about ${e} away in a straight line.${rough[0]}`, `${ST[s.n].ar} هي أقرب محطة، على بُعد ${a} تقريبًا في خط مستقيم.${rough[1]}`], s.n);
      }, x => {
        if (me === asked) tell('from', x.code === 1 ? ['Location is blocked for this site. Type a station instead, or allow it in your browser settings.', 'الموقع محظور لهذه الصفحة. اكتب اسم المحطة، أو اسمح به من إعدادات المتصفح.']
          : ['Your location could not be found. Type a station instead.', 'تعذر تحديد موقعك. اكتب اسم المحطة.']);
      }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 });
    };
    const combo = id => {
      $('box-' + id).innerHTML = `<label for="${id}"></label><input id="${id}" role="combobox" aria-expanded="false" aria-controls="${id}-l" aria-autocomplete="list" autocomplete="off" autocorrect="off" spellcheck="false" dir="auto"><ul id="${id}-l" role="listbox" hidden></ul>`;
      const inp = $(id), ul = $(id + '-l'); let items = [], at = -1, near = null; // near: distances, when the text is a place rather than a name
      const close = () => { ul.hidden = true; inp.setAttribute('aria-expanded', 'false'); inp.removeAttribute('aria-activedescendant'); at = -1; };
      const mark = () => {
        const rows = ul.querySelectorAll('[data-n]'), e = rows[at]; rows.forEach((x, i) => x.setAttribute('aria-selected', i === at));
        if (e && items.length) { inp.setAttribute('aria-activedescendant', e.id); if (e.offsetTop < ul.scrollTop) ul.scrollTop = e.offsetTop; else if (e.offsetTop + e.offsetHeight > ul.scrollTop + ul.clientHeight) ul.scrollTop = e.offsetTop + e.offsetHeight - ul.clientHeight; }
      };
      const row = (n, i) => n === HERE ? `<li role="option" class="here" id="${id}-o${i}" data-n="${n}">${TARGET}<span class="n">${pick(...HERE_TEXT)}<small>${second(...HERE_TEXT)}</small></span></li>`
        : `<li role="option" id="${id}-o${i}" data-n="${n}"><span class="n">${nm(n)}<small>${second(n, ST[n].ar)}</small></span>${near ? `<b class="far">${pick(...far(near[n]))}</b>` : ''}${ST[n].ls.map(badge).join('')}</li>`;
      const open = q => {
        const spot = place(q), close3 = spot?.p && nearby(spot.p, 3), away = close3 && close3[0].km > MOST_KM; near = close3 && !away ? Object.fromEntries(close3.map(x => [x.n, x.km])) : null;
        const found = near ? Object.keys(near) : spot ? [] : search(q), first = id === 'from' && canLocate ? 1 : 0; items = first ? [HERE, ...found] : found; at = found.length && q ? first : -1; // Enter still picks the best match
        const none = away ? pick(`That place is too far from the network. The nearest station is ${close3[0].n}, ${far(close3[0].km)[0]} away.`, `هذا المكان بعيد عن الشبكة. أقرب محطة هي ${ST[close3[0].n].ar}، على بُعد ${far(close3[0].km)[1]}.`)
          : spot?.short ? pick('Short Google Maps links hide the coordinates. Open the link, press and hold on the place, then copy the coordinates here.', 'روابط خرائط جوجل القصيرة لا تُظهر الإحداثيات. افتح الرابط، واضغط مطولًا على المكان، ثم انسخ الإحداثيات هنا.')
          : spot ? pick('This link has no coordinates in it. In Google Maps, press and hold on the place, then copy the coordinates here.', 'لا توجد إحداثيات في هذا الرابط. في خرائط جوجل، اضغط مطولًا على المكان، ثم انسخ الإحداثيات هنا.')
          : pick(`No station matches “${esc(q)}”. Try another spelling, or Arabic.`, `لا توجد محطة باسم «${esc(q)}». جرّب كتابة أخرى أو بالإنجليزية.`);
        const tip = q ? '' : `<li class="none">${pick('You can also paste coordinates or a Google Maps link.', 'يمكنك أيضًا لصق إحداثيات أو رابط من خرائط جوجل.')}</li>`;
        ul.innerHTML = tip + items.map(row).join('') + (found.length ? '' : `<li class="none">${none}</li>`);
        ul.hidden = false; ul.scrollTop = 0; inp.setAttribute('aria-expanded', 'true'); mark();
      };
      const choose = n => { if (n === HERE) { close(); return locate(choose); } const x = near?.[n]; if (id === 'from') asked++; set(id, n);
        if (x === undefined) tell(id, null); else { const [e, a] = far(x); tell(id, [`${n} is about ${e} from the place you entered, in a straight line.`, `تبعد محطة ${ST[n].ar} حوالي ${a} عن المكان الذي أدخلته، في خط مستقيم.`], n, true); }
        inp.value = nm(n); close(); };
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
      write();
    };
    refresh();
    return { refresh, quiet };
  };
  return { ST, names, search, nearest, place, nm, badge, boxes };
})();
