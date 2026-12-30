// Reads a place from text: coordinates or a Google Maps link. Used by the search boxes (stations.js) and by the server (worker/index.mjs).
const readPlace = (() => {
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
// Links shared from the phone app may hold only Google's ID of the place (0x…:0x…). The ID looks like a position but is not one: in a check
// of 14 places in Cairo it was up to 100 km off, so it is not used.
// What the text says about a place: { p: [latitude, longitude] }, { short: true, link } for a
// link that has to be opened first, { empty: true } for a link without a position, or null.
const place = text => {
  const link = text.match(/(?:https?:\/\/|geo:|(?:www\.)?(?:maps\.)?google\.|maps\.app\.goo\.gl|goo\.gl)\S*/i)?.[0];
  if (!link) { const p = coords(text); return p && { p }; }
  if (/^(https?:\/\/)?(maps\.app\.goo\.gl|goo\.gl\/maps)\b/i.test(link)) return { short: true, link: /^https?:/i.test(link) ? link.replace(/^http:/i, 'https:') : 'https://' + link };
  if (!/^geo:|^(https?:\/\/)?((www|maps)\.)?google\.[a-z.]+(\/maps|\/?\?|\/)/i.test(link)) return null;
  let u = link; try { u = decodeURIComponent(link.replace(/\+/g, ' ')); } catch {}
  const D = '(-?\\d+(?:\\.\\d+)?)', last = (re, swap) => { const m = [...u.matchAll(new RegExp(re, 'g'))].at(-1); return m && (swap ? inRange(+m[2], +m[1]) : inRange(+m[1], +m[2])); };
  const p = last(`!3d${D}!4d${D}`) || last(`!2d${D}!3d${D}`, true) || last(`!1d${D}!2d${D}`, true) // the pin, an embedded map, then the end of a route
    || last(`[?&](?:q|query|ll|destination|daddr|center|sll)=(?:loc:)?\\s*${D}\\s*,\\s*${D}`) || last(`^geo:${D},${D}`)
    || u.split(/[?#]/)[0].split('/').reverse().map(x => x[0] === '@' ? null : coords(x)).find(Boolean) // written in the address itself
    || last(`@${D},${D}`); // the middle of the map
  return p ? { p } : { empty: true };
};
return place;
})();
if (typeof module !== 'undefined') module.exports = { readPlace };
