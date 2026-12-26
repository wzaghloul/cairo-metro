// Draws the metro map as SVG from data/metro.js. Used by the map page and the map maker.
//   const map = createMap(METRO);
//   map.draw(map.settings({ zones: false }))   the drawing alone
//   map.file(settings, 1.5)                     a complete SVG file, 1.5 times the size, with its fonts
//   await map.ready                             the fonts have loaded, needed before the first draw
const createMap = METRO => {
const W=2120,WIDE=3260,H=3000,B='#0067b3',R='#d8232a',G='#00843d',K='#161616';

// ---------- shapes ----------
const I={
pyr:'M0 20L8 6L16 20ZM12 13L15.5 8L24 20H16',
mus:'M3 9L12 4L21 9ZM5 9V18M9.5 9V18M14.5 9V18M19 9V18M3 20H21',
tow:'M12 0V5M10 5H14L15 9H9ZM10.5 9L9 23H15L13.5 9',
sta:'M1 9C1 4 23 4 23 9V16C23 21 1 21 1 16ZM1 9C1 14 23 14 23 9M7 9C7 7.4 17 7.4 17 9C17 10.6 7 10.6 7 9',
air:'M12 1L13.6 4V9.5L23 15V17L13.6 14.2V19L16 21V22.5L12 21.4L8 22.5V21L10.4 19V14.2L1 17V15L10.4 9.5V4Z',
mos:'M6 22V13C6 8.5 12 8 12 4C12 8 18 8.5 18 13V22ZM2 22V7L3 3L4 7V22M20 22V7L21 3L22 7V22M10 22V18C10 15.6 14 15.6 14 18V22',
chu:'M12 0V6.5M9.5 3H14.5M5 22V12L12 6.5L19 12V22ZM10 22V17.5H14V22',
cit:'M1 21V8H5V11H8V8H11V11H13V8H16V11H19V8H23V21ZM10 21V17C10 14.6 14 14.6 14 17V21',
tra:'M6 2H18V17H6ZM6 10H18M9.4 13.5H9.6M14.4 13.5H14.6M8 17L4.5 22M16 17L19.5 22M6 20H18',
uni:'M2 21V14H22V21ZM6 14C6 6.5 18 6.5 18 14M12 8.3V3M12 3H16V5.4H12',
pal:'M2 21V12H13V21ZM13 21V6L17 1L21 6V21ZM4 12C4 7.5 11 7.5 11 12M6 21V16.5H9V21M16 11H18',
gar:'M3 7L12 2L21 7ZM6 7V12M18 7V12M1 16L12 11L23 16ZM5.5 16V22M18.5 16V22',
obe:'M12 0L14 3.5L15.4 19H8.6L10 3.5ZM6 22H18',
civ:'M2 9L12 3L22 9V21H2ZM8 21V15C8 11.5 16 11.5 16 15V21'
};
const stroke=d=>`<path d="${d}" fill="none" stroke="#fff" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>`;
const GLYPH={
  train:stroke(I.tra),
  toilet:'<g fill="#fff" transform="translate(-1.6 -1.6) scale(.523)"><circle cx="15" cy="10" r="4.4"/><path d="M8.500 16.500H21.500V31H18.700V46H15.900V33H14.100V46H11.300V31H8.500Z"/><circle cx="37" cy="10" r="4.400"/><path d="M33.500 16.500H40.500L46 34H41.200V46H38.200V34H35.800V46H32.800V34H28Z"/><path d="M25.200 5H26.800V47H25.200Z"/></g>',
  pass:stroke('M1.500 5H22.500V19H1.500ZM1.500 9.800H22.500M5.500 14.800H12')
};
// Everything that can be switched on or off: name, group, English, Arabic, on in the standard map
const LAYERS=[
  ['train','logos','Train stations','محطات القطار',1],['toilet','logos','Toilets','دورات المياه',0],['pass','logos','Pass offices','مكاتب الاشتراكات',0],
  ['zones','map','Fare zones','مناطق الاشتراك',1],['marks','map','Landmarks','المعالم',1],['nile','map','Nile','نهر النيل',1],['links','map','Monorail and LRT connections','وصلات المونوريل والقطار الخفيف',1],['stops','map','All monorail and LRT stops','كل محطات المونوريل والقطار الخفيف',0],['prices','map','Prices','الأسعار',1],['legend','map','Legend','مفتاح الخريطة',1]
];
const ZONES=[
  ['#f3efe2','M0 170H880V1295L905 1300V1430H400V1560L360 1600H0Z'],['#e4e8ec','M0 1600H360L400 1560V1430H640V1610H790V2130H0Z'],['#e4e8ec','M880 170H1250V950L1165 1035V1103H1097L905 1295H880Z'],['#f3efe2','M1250 170H1590V722H1250Z'],['#f6e6d8','M1250 722H1590V1000L1487 1103H1165V1035L1250 950Z'],['#e4e8ec','M1590 170H2120V955H1590Z'],['#f3efe2','M1340 1103H1487L1590 1000V955H2120V1290H1560L1420 1430H1200V1330L1340 1190Z'],['#f6e6d8','M790 1610H860L900 1650H1430V2015H790Z'],['#f3efe2','M790 2015H1430V2395H1020L790 2165Z'],['#e4e8ec','M1020 2395H1540V2880H1060V2600L1020 2560Z'],['#fff3bf','M905 1295L1097 1103H1340V1190L1200 1330V1430H1290V1560L1200 1650H900L860 1610H640V1430H905Z']];
const LINES=[[G,'M380 640L428 688Q440 700 440 718V962Q440 980 452 992L808 1348Q820 1360 838 1360H1282Q1300 1360 1312 1348L1498 1162Q1510 1150 1528 1150H1672Q1690 1150 1702 1138L1718 1122Q1730 1110 1730 1092V733Q1730 715 1742 703L2025 420'],[G,'M560 1100H418Q400 1100 388 1112L332 1168Q320 1180 320 1198V1602Q320 1620 332 1632L400 1700'],[R,'M1140 584V1447Q1140 1465 1128 1477L1097 1508Q1085 1520 1067 1520H538Q520 1520 508 1532L412 1628Q400 1640 400 1658V1842Q400 1860 412 1872L575 2035'],[B,'M1360 352V892Q1360 910 1348 922L952 1318Q940 1330 940 1348V2132Q940 2150 952 2162L1243 2453Q1255 2465 1255 2483V2770']];
const NILE=[[84,'butt','M690 160V440Q690 470 711 491L784 564Q805 585 805 615V1110'],[60,'round','M805 1090V1960'],[34,'round','M805 1080L655 1230Q637 1248 637 1274V1574Q637 1600 655 1618L790 1753'],[16,'round','M820 1730L862 1772Q872 1782 872 1796V1886Q872 1900 862 1910L820 1952'],[84,'butt','M805 1920V2130Q805 2160 826 2181L979 2334Q1000 2355 1000 2385V2530Q1000 2560 1015 2575L1045 2605Q1060 2620 1060 2650V3000']];
const BADGES=[[1343,308,'M1',B],[1238,2814,'M1',B],[1157,540,'M2',R],[610,2074,'M2',R],[2076,445,'M3',G],[397,596,'M3',G]];

// The full monorail and LRT, drawn when every stop is shown. The map is then wider, with the new cities on the right.
const FULL={
  monorail:'M1670 1150L1778 1258Q1790 1270 1808 1270H2230Q2260 1270 2260 1300V1962Q2260 1980 2272 1992Q2290 2010 2308 2010H2832Q2850 2010 2862 2022L3030 2190',
  lrt:['M2025 420L2063 382Q2075 370 2093 370H2738Q2750 370 2762 358L2880 240','M2750 370L2788 408Q2800 420 2800 438V2200']};

// ---------- drawing ----------
const ctx=document.createElement('canvas').getContext('2d');
let st;
// The language setting: 'both' is English first, 'both-ar' is Arabic first, 'en' and 'ar' show one language.
const LANGS=['both','both-ar','en','ar'];
const showEn=()=>st.lang!=='ar',showAr=()=>st.lang!=='en',two=()=>showEn()&&showAr();
const widthOf=s=>s.stops?WIDE:W; // how wide the map is with these settings
const arLeads=()=>st.lang==='ar'||st.lang==='both-ar'; // Arabic comes first, and the legend and prices run right to left
const EN="'Fira Sans Condensed',sans-serif", AR="Cairo,'Fira Sans Condensed',sans-serif";
const esc=t=>String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;');
// Arabic is wrapped in right-to-left marks so that mixed digits keep their order.
const rtl=t=>'\u2067'+t+'\u2069';
// Latin names inside Arabic, such as R1, in the Latin font.
const latin=t=>t.replace(/[A-Z]+\d*/g,`<tspan font-family="${EN}" font-weight="500">$&</tspan>`);
const weight=(a,b,l)=>a?(b?800:l?500:600):(b?700:l?400:500);
const wide=(t,f,b,a)=>{ctx.font=`${weight(a,b)} ${f}px ${a?AR:EN}`;return ctx.measureText(t).width};
const text=(x,y,t,f,{b=0,l=0,a=0,at='start',c=K,x2=''}={})=>`<text x="${x}" y="${y}" font-family="${a?AR:EN}" font-weight="${weight(a,b,l)}" font-size="${f}" text-anchor="${at}" fill="${c}"${x2}>${a?rtl(latin(esc(t))):esc(t)}</text>`;
// The lines of a two-language label that the current setting shows, in its order.
const pair=(en,ar)=>{const e=showEn()?en.split('\n').map(t=>[t,0]):[],a=showAr()?ar.split('\n').map(t=>[t,1]):[];return arLeads()?[...a,...e]:[...e,...a]};
// A stack of lines, centred on cy.
const stack=(x,cy,ls,f,lh,o)=>ls.map(([t,a],i)=>text(x,cy-ls.length*lh/2+(i+.5)*lh+f*.34,t,f,{...o,a})).join('');
const logo=(k,x,cy,s=34)=>`<g transform="translate(${x} ${cy-s/2})"><rect width="${s}" height="${s}" rx="6" fill="${K}"/><g transform="translate(${s/8} ${s/8}) scale(${s/32})">${GLYPH[k]}</g></g>`;
const brown=(d,x,y)=>`<g transform="translate(${x} ${y})"><rect width="46" height="46" rx="8" fill="#7a4a21"/><g transform="translate(6.76 6.76) scale(1.353)"><path d="${d}" fill="none" stroke="#fff" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"/></g></g>`;
const badge=(x,y,n,c,w=58,h=42,f=28)=>`<rect x="${x-w/2}" y="${y-h/2}" width="${w}" height="${h}" rx="7" fill="${c}"/>`+text(x,y+f*.35,n,f,{b:1,at:'middle',c:'#fff'});
const rail=d=>`<path d="${d}" fill="none" stroke="#6b7177" stroke-width="7"/><path d="${d}" fill="none" stroke="#fff" stroke-width="2.5"/>`;
// With every stop shown, the monorail is a solid line and the LRT an open one.
const thick=(d,open)=>`<path d="${d}" fill="none" stroke="#6b7177" stroke-width="11" stroke-linejoin="round"/>`+(open?`<path d="${d}" fill="none" stroke="#fff" stroke-width="4.5" stroke-linejoin="round"/>`:'');

// metro: false for a monorail or LRT stop, which has a grey outline and no logos.
const station=({en,ar:full,mapAr,at:[x,y],label:p,shift:[dx,dy]=[0,0],kind},metro=true)=>{
  const ar=mapAr||full,big=kind==='change',term=kind==='end',jn=kind==='branch',strong=big||term||jn,f=strong?22:19,lh=f*1.08,ls=pair(en,ar),h=ls.length*lh;
  const w=big?38:term||jn?26:metro?11:17,b=big?6:term||jn?5:metro?0:4,rad=big?19:term?5:jn?13:metro?2:4;
  let o=`<rect x="${x-w/2+b/2}" y="${y-w/2+b/2}" width="${w-b}" height="${w-b}" rx="${Math.max(1,rad-b/2)}" fill="#fff"${b?` stroke="${metro||strong?K:'#6b7177'}" stroke-width="${b}"`:''}/>`;
  const lx=x+dx+({r:20,l:-20,a:0,b:0}[p]),cy=y+dy+(p==='a'?-16-h/2:p==='b'?15+h/2:0),lw=Math.max(...ls.map(([t,a])=>wide(t,f,strong,a)));
  o+=stack(lx,cy,ls,f,lh,{b:strong,at:{r:'start',l:'end',a:'middle',b:'middle'}[p]});
  let ix=p==='l'?lx-lw-9-34:p==='r'?lx+lw+9:lx+lw/2+9;
  if(metro)for(const g of['train','toilet','pass'])if(st[g]&&METRO.logos[g].includes(en)){o+=logo(g,ix,cy);ix+=p==='l'?-39:39}
  return o;
};
const landmark=({at:[x,y],icon:i,en,ar,side:p})=>{
  const ls=pair(en,ar),o={c:'#5e3512'};
  if(p==='b'){const h=49+ls.length*20;return brown(I[i],x-23,y-h/2)+stack(x,y-h/2+49+ls.length*10,ls,17,20,{...o,at:'middle'})}
  return brown(I[i],x,y-23)+stack(x+55,y,ls,17,20,o);
};
// English sits on the left and Arabic on the right, where each is read first. With Arabic first, the English is smaller.
const head=(x,y,w,en,ar,f=32)=>pair(en,ar).map(([t,a])=>text(a?x+w:x,y,t,!a&&arLeads()?f*.8:f,{b:1,a,at:a?'end':'start'})).join('')+`<path d="M${x} ${y+23}H${x+w}" stroke="${K}" stroke-width="5"/>`;

const{M1,M2,M3}=METRO.lines,count={M1:M1.length,M2:M2.length,M3:new Set([...M3.trunk,...M3.north,...M3.south]).size};
const legend=()=>{
  const x=70,w=720,r=arLeads(),side={at:r?'end':'start'};let y=2246,o=head(x,y,w,'Lines','الخطوط',34);y+=72;
  for(const[n,c,en,ar,k]of[['M1',B,'Helwan – New El Marg','حلوان – المرج الجديدة',count.M1],['M2',R,'El Mounib – Shubra El Kheima','المنيب – شبرا الخيمة',count.M2],['M3',G,'Adly Mansour – Rod El Farag Corridor / Cairo University','عدلي منصور – محور روض الفرج / جامعة القاهرة',count.M3]]){
    o+=badge(r?x+w-36:x+36,y,n,c,72,54,34)+stack(r?x+w-92:x+92,y,pair(en,ar),21,27,side)+stack(r?x:x+w,y,pair(k+' stations',k+' محطة'),20,26,{at:r?'start':'end'});y+=76}
  const it=[['Interchange','محطة تبادلية',(a,b)=>`<circle cx="${a+23}" cy="${b}" r="15" fill="#fff" stroke="${K}" stroke-width="6"/>`],['Station','محطة',(a,b)=>`<rect x="${a}" y="${b-9.5}" width="46" height="19" fill="${B}"/><rect x="${a+17.5}" y="${b-5.5}" width="11" height="11" rx="2" fill="#fff"/>`]];
  if(st.train)it.push(['Train station','محطة قطار',(a,b)=>logo('train',a+6,b)]);
  if(st.toilet)it.push(['Toilet (where known)','دورة مياه (حسب المتاح)',(a,b)=>logo('toilet',a+6,b)]);
  if(st.pass)it.push(['Pass office','مكتب اشتراكات',(a,b)=>logo('pass',a+6,b)]);
  if(st.marks)it.push(['Landmark','معلم',(a,b)=>brown(I.mus,a,b-23)]);
  if(st.links&&!st.stops)it.push(['Monorail or LRT link','مونوريل أو قطار خفيف',(a,b)=>rail(`M${a} ${b}H${a+46}`)]);
  y+=14;it.forEach(([en,ar,d],i)=>{const c=(i%2)*372,a=r?x+w-46-c:x+c,b=y+Math.floor(i/2)*66;o+=d(a,b)+stack(r?a-16:a+62,b,pair(en,ar),21,26,side)});
  return o;
};
// The key for the monorail and LRT, under their lines.
const railKey=()=>{
  const x=2350,w=840,r=arLeads(),side={at:r?'end':'start'},{monorail:m,lrt:l}=METRO.rail;let y=2420,o=head(x,y,w,'Monorail and LRT','المونوريل والقطار الخفيف',34);y+=72;
  for(const[q,open,en,ar]of[[m,0,'Cairo Stadium – Justice City','استاد القاهرة – مدينة العدالة'],[l,1,'Adly Mansour – Knowledge City / Strategic Command','عدلي منصور – مدينة المعرفة / القيادة الاستراتيجية']]){
    const a=r?x+w-72:x,ls=[...pair(q.en,q.ar).map(t=>[...t,1]),...pair(en,ar).map(t=>[...t,0])],h=ls.length*27;
    o+=thick(`M${a} ${y-h/2+h/4+13}H${a+72}`,open)+ls.map(([t,z,b],i)=>text(r?x+w-92:x+92,y-h/2+i*27+34,t,21,{a:z,b,...side})).join('')+stack(r?x:x+w,y-h/2+h/4+13,pair(q.count+' stops',q.count+' محطة'),20,26,{at:r?'start':'end'});y+=h+24}
  const say=pair('Separate tickets and prices from the metro.\nNativity Cathedral and Strategic Command: trial service.','بتذاكر وأسعار منفصلة عن المترو.\nكاتدرائية الميلاد والقيادة الاستراتيجية: تشغيل تجريبي.');
  return o+say.map(([t,a],i)=>text(r?x+w:x,y+i*30,t,a?19:20,{a,l:1,...side})).join('');
};
const prices=()=>{
  const x=1580,w=470,r=arLeads();let y=1515,o=head(x,y,w,'Single ticket','التذكرة');y+=78;
  const row=(en,ar,p)=>{const m=r?[`${p} جنيه`,1]:[`EGP ${p}`,0];o+=stack(r?x+w:x,y,pair(en,ar),27,34,{at:r?'end':'start'})+text(r?x:x+w,y+13,m[0],38,{b:1,a:m[1],at:r?'start':'end'});y+=93};
  const zone={1:['1 zone','منطقة واحدة'],2:['2 zones','منطقتان'],4:['3 or 4 zones','3 أو 4 مناطق'],6:['5 or 6 zones','5 أو 6 مناطق']};
  for(const t of METRO.tickets)row(`Up to ${t.upTo} stations`,`حتى ${t.upTo} ${t.upTo<11?'محطات':'محطة'}`,t.public);
  y+=30;o+=head(x,y,w,'Monthly pass','الاشتراك الشهري');y+=78;
  for(const p of METRO.passes.prices)row(...zone[p.zones],p.public);
  const say=[()=>{for(const t of['Zones set the price of a pass. Count every','zone you ride through, including the first.','Single tickets go by number of stations.']){o+=text(x,y,t,25,{l:1});y+=35}},
    ()=>{for(const t of['المناطق تحدد سعر الاشتراك: احسب كل منطقة','تمر بها، بما فيها منطقة الركوب.','أما التذكرة فتُحسب بعدد المحطات.']){o+=text(x+w,y,t,22,{a:1,l:1,at:'end'});y+=38}}];
  if(!r)say[0]();if(showAr()){if(!r||!showEn())y+=14;say[1]()}if(r&&showEn()){y+=6;say[0]()}
  return o;
};
const draw=()=>{
  const W=widthOf(st),{monorail,lrt}=METRO.rail;
  let o=`<rect width="${W}" height="${H}" fill="#fff"/>`;
  if(st.zones)o+=`<g stroke="#fff" stroke-width="7" stroke-linejoin="round">${ZONES.map(([c,d])=>`<path fill="${c}" d="${d}"/>`).join('')}</g>`;
  if(st.nile)o+=`<g fill="none" stroke="#9fd2ee" stroke-linejoin="round">${NILE.map(([w,c,d])=>`<path stroke-width="${w}" stroke-linecap="${c}" d="${d}"/>`).join('')}</g><path d="M805 700Q832 722 832 760V850Q832 888 805 910Q778 888 778 850V760Q778 722 805 700Z" fill="${st.zones?'#f3efe2':'#fff'}"/>`;
  if(st.stops)o+=thick(FULL.monorail)+FULL.lrt.map(d=>thick(d,1)).join('');
  else if(st.links)o+=rail('M1670 1150L1790 1270H2120')+rail('M2025 420L2075 370V170');
  o+=`<g fill="none" stroke-width="19" stroke-linejoin="round" stroke-linecap="round">${LINES.map(([c,d])=>`<path stroke="${c}" d="${d}"/>`).join('')}</g>`;
  o+=`<rect width="${W}" height="158" fill="#12284c"/><rect y="158" width="${W}" height="12" fill="${R}"/>`;
  const sub=st.zones?['Network map with fare zones','خريطة الشبكة ومناطق الاشتراك']:['Network map','خريطة الشبكة'];
  const lead=st.lang==='both-ar'; // the title that comes first is clearly the larger one
  if(showEn())o+=text(70,lead?99:107,'Cairo Metro',lead?58:84,{b:1,c:'#fff'});
  if(showAr())o+=text(W-70,lead?109:106,'مترو القاهرة',lead?88:76,{b:1,a:1,at:'end',c:'#fff'});
  o+=stack(two()?W/2:arLeads()?70:W-70,79,pair(...sub),27,37,{c:'#fff',at:two()?'middle':arLeads()?'start':'end'});
  o+=`<path d="M92 217L112 271L92 259L72 271Z" fill="${K}"/>`+stack(128,245,pair('North','شمال'),24,28,{b:1});
  if(st.zones)for(const[n,[x,y]]of Object.entries(METRO.zoneNumbers))o+=text(x,y+51,n,60,{b:1,c:'#5b6168'})+stack(x+wide(String(n),60,1,0)+12,y+30,pair('Zone','منطقة'),18,22,{c:'#5b6168'});
  if(st.nile)for(const[x,y]of[[805,1010],[1060,2790]]){const t=pair('Nile','نهر النيل');o+=`<g transform="translate(${x} ${y}) rotate(-90)">${t.length>1?t.map(([s,a],i)=>text(i?8:-8,10,s,a?26:28,{b:!a||!i&&arLeads(),a,at:i?'start':'end',c:'#0a5680'})).join(''):text(0,10,t[0][0],28,{b:1,a:t[0][1],at:'middle',c:'#0a5680'})}</g>`}
  if(st.stops)o+=stack(2292,1240,pair(monorail.en,monorail.ar),24,29,{b:1,c:'#41474d'})+stack(2140,246,pair(lrt.en,lrt.ar),24,29,{b:1,c:'#41474d'});
  else if(st.links){const m=pair(monorail.en,monorail.ar);o+=stack(1812,1238,[m[0]],18,21,{c:'#41474d'});if(m[1])o+=text(arLeads()?1826+wide(m[0][0],18,0,1):1960,1244,m[1][0],arLeads()?18:17,{a:m[1][1],c:'#41474d'});o+=stack(2055,240,pair('LRT to New Capital','القطار الكهربائي الخفيف'),18,23,{at:'end',c:'#41474d'})}
  if(st.marks)o+=METRO.landmarks.map(landmark).join('');
  if(st.stops)o+=[...monorail.stops,...lrt.stops].map(s=>station(s,false)).join('');
  o+=METRO.stations.map(s=>station(s)).join('')+BADGES.map(b=>badge(...b)).join('');
  if(st.legend)o+=legend()+(st.stops?railKey():'');if(st.prices)o+=prices();
  const a=arLeads(),note=[a?'خريطة غير رسمية وليست بمقياس رسم.'+(st.prices?` أسعار الجمهور حتى ${METRO.checked.ar}.`:''):'Unofficial schematic, not to scale.'+(st.prices?` Public fares as of ${METRO.checked.en}.`:'')];
  if(st.toilet)note.push(a?'دورات المياه: فقط ما ذكره مصدر رسمي، والباقي غير معروف.':'Toilets: only stations named by an official source. Others are unknown.');
  if(st.pass)note.push(a?'مكاتب الاشتراك ربع السنوي، من موقع مترو القاهرة.':'Pass offices: 3-month passes, from cairometro.gov.eg.');
  note.forEach((t,i)=>o+=text(a?2050:1580,2908+i*24-(note.length-1)*12,t,17,{l:1,c:'#4b5157',a:a?1:0,at:a?'end':'start'}));
  return o;
};
const full=(size='')=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${widthOf(st)} ${H}"${size}><style>${FONT_CSS}</style>${draw()}</svg>`;


const settings=(d={})=>{const o={...Object.fromEntries(LAYERS.map(l=>[l[0],!!l[4]])),lang:'both'};for(const k in o)if(k==='lang'?LANGS.includes(d?.[k]):typeof d?.[k]==='boolean')o[k]=d[k];if(o.stops)o.links=true;return o};
if(!document.getElementById('map-fonts'))document.head.append(Object.assign(document.createElement('style'),{id:'map-fonts',textContent:FONT_CSS}));
const ready=Promise.all([400,500,700].map(w=>document.fonts.load(w+' 20px "Fira Sans Condensed"','A')).concat([500,600,800].flatMap(w=>['م','5'].map(t=>document.fonts.load(w+' 20px Cairo',t))))).catch(()=>{});
return{W,H,widthOf,LAYERS,settings,ready,logo,draw:s=>{st=s;return draw()},file:(s,k=1)=>{st=s;return full(` width="${Math.round(widthOf(s)*k)}" height="${Math.round(H*k)}"`)}};
};
