// The maps on the map page, in order. The page, tools/export-map.mjs and the tests all read this list.
// on: the map maker's switches that are on (LAYERS in map-maker/draw.js). Everything else is off.
const MAPS = [
  { id: 'standard', en: 'Standard map', ar: 'الخريطة الأساسية', on: ['zones', 'marks', 'nile', 'links', 'prices', 'legend', 'train'],
    about: ['Lines 1 to 3 with fare zones, prices and landmarks.', 'الخطوط من 1 إلى 3 مع مناطق الاشتراك والأسعار والمعالم.'] },
  { id: 'full', en: 'Full network', ar: 'الشبكة الكاملة', on: ['zones', 'marks', 'nile', 'links', 'stops', 'prices', 'legend', 'train'],
    about: ['The standard map plus every monorail and LRT stop.', 'الخريطة الأساسية مع كل محطات المونوريل والقطار الخفيف.'] },
  { id: 'simple', en: 'Simple map', ar: 'خريطة مبسطة', on: ['nile', 'legend'],
    about: ['Only the lines and stations. Best for small prints.', 'الخطوط والمحطات فقط. الأنسب للطباعة الصغيرة.'] },
  { id: 'zones', en: 'Zones and passes', ar: 'المناطق والاشتراكات', on: ['zones', 'nile', 'prices', 'legend', 'pass'],
    about: ['Fare zones, prices and pass offices, for buying a pass.', 'مناطق الاشتراك والأسعار ومكاتب الاشتراكات، لمن يريد شراء اشتراك.'] },
  { id: 'visitor', en: 'Visitor map', ar: 'خريطة الزوار', on: ['marks', 'nile', 'links', 'legend', 'train'],
    about: ['Landmarks, train stations and the monorail and LRT connections.', 'المعالم ومحطات القطار ووصلات المونوريل والقطار الخفيف.'] }
];
// The name of a map's PDF or PNG, without the ending. lang: 'en' puts English first, 'ar' Arabic.
const mapFile = (id, lang) => 'cairo-metro-map' + (id === 'standard' ? '' : '-' + id) + (lang === 'ar' ? '-ar' : '');
if (typeof module !== 'undefined') module.exports = { MAPS, mapFile };
