// Everything the site knows about the Cairo Metro. The planner, the map and the map maker all read this file.
// After changing it, run:  node tools/check.mjs   and then   node tools/export-map.mjs
const METRO = {
  // When prices were last checked. Shown on every page.
  checked: { en: 'December 2026', ar: 'ديسمبر 2026' },

  // Single tickets, by number of stations. Prices in EGP.
  tickets: [
    { upTo: 9, public: 10, senior: 5, military: 5, disability: 5 },
    { upTo: 16, public: 12, senior: 6, military: 6, disability: 5 },
    { upTo: 23, public: 15, senior: 8, military: 8, disability: 5 },
    { upTo: 39, public: 20, senior: 10, military: 10, disability: 5 }
  ],

  // Passes, by number of zones. A month is 30 days and allows 60 trips.
  // Riders with a disability have no monthly pass, so theirs is the 3-month price.
  passes: {
    tripsPerMonth: 60,
    months: { public: 1, senior: 1, military: 1, disability: 3 },
    prices: [
      { zones: 1, public: 390, senior: 275, military: 300, disability: 150 },
      { zones: 2, public: 440, senior: 350, military: 360, disability: 200 },
      { zones: 4, public: 510, senior: 415, military: 450, disability: 250 },
      { zones: 6, public: 600, senior: 470, military: 600, disability: 300 }
    ]
  },

  // Travel time in minutes, used for estimates. Waiting for the first train is not included.
  // M1: the operator's Line 1 page says 79 minutes for 34 stops. M2: its Line 2 page says 38 for 19.
  // M3 and the change: from the operator's trip planner, which uses round figures.
  times: { perStop: { M1: 2.3, M2: 2, M3: 2 }, change: 5 },

  // Stations in riding order. The English name is the key used everywhere else in this file.
  lines: {
    M1: [
      'Helwan', 'Ain Helwan', 'Helwan University', 'Wadi Hof', 'Hadayek Helwan', 'El Maasara', 'Tora El Asmant',
      'Kozzika', 'Tora El Balad', 'Sakanat El Maadi', 'Maadi', 'Hadayek El Maadi', 'Dar El Salam', 'El Zahraa',
      'Mar Girgis', 'El Malek El Saleh', 'El Sayeda Zeinab', 'Saad Zaghloul', 'Sadat', 'Nasser', 'Orabi',
      'Al Shohadaa', 'Ghamra', 'El Demerdash', 'Manshiet El Sadr', 'Kobri El Qobba', 'Hammamat El Qobba',
      'Saray El Qobba', 'Hadayek El Zaitoun', 'Helmeyet El Zaitoun', 'El Matareya', 'Ain Shams', 'Ezbet El Nakhl',
      'El Marg', 'New El Marg'
    ],
    M2: [
      'El Mounib', 'Sakiat Mekky', 'Omm El Masryeen', 'Giza', 'Faisal', 'Cairo University', 'El Bohouth', 'Dokki',
      'Opera', 'Sadat', 'Mohamed Naguib', 'Attaba', 'Al Shohadaa', 'Masarra', 'Rod El Farag', 'St. Teresa',
      'Khalafawy', 'Mezallat', 'Kolleyet El Zeraa', 'Shubra El Kheima'
    ],
    // Line 3 splits at Kit Kat into a north and a south branch.
    M3: {
      trunk: [
        'Adly Mansour', 'El Haykestep', 'Omar Ibn El Khattab', 'Qobaa', 'Hesham Barakat', 'El Nozha',
        'El Shams Club', 'Alf Maskan', 'Heliopolis', 'Haroun', 'Al Ahram', 'Koleyet El Banat', 'Stadium',
        'Fair Zone', 'Abbassia', 'Abdou Pasha', 'El Geish', 'Bab El Shaaria', 'Attaba', 'Nasser', 'Maspero',
        'Safaa Hegazy', 'Kit Kat'
      ],
      north: [
        'Sudan', 'Imbaba', 'El Bohy', 'El Qawmia', 'Ring Road', 'Rod El Farag Corridor'
      ],
      south: [
        'El Tawfikia', 'Wadi El Nile', 'Gamaet El Dowal', 'Boulak El Dakrour', 'Cairo University'
      ]
    }
  },

  // zone   fare zone for passes
  // at     position on the map, in map units (2120 wide, 3000 high)
  // label  side the name goes on: r right, l left, a above, b below
  // shift  nudges the name, right and down
  // kind   change (interchange), end (last station), branch (where Line 3 splits)
  // words  extra words that find the station in the planner's search
  // mapAr  shorter Arabic name for the map
  stations: [
    // Line 1
    { en: 'Helwan', ar: 'حلوان', zone: 9, at: [1255, 2770], label: 'r', kind: 'end' },
    { en: 'Ain Helwan', ar: 'عين حلوان', zone: 9, at: [1255, 2705], label: 'r' },
    { en: 'Helwan University', ar: 'جامعة حلوان', zone: 9, at: [1255, 2640], label: 'r' },
    { en: 'Wadi Hof', ar: 'وادي حوف', zone: 9, at: [1255, 2575], label: 'r' },
    { en: 'Hadayek Helwan', ar: 'حدائق حلوان', zone: 9, at: [1255, 2510], label: 'r', words: 'helwan gardens' },
    { en: 'El Maasara', ar: 'المعصرة', zone: 9, at: [1225, 2435], label: 'r', shift: [7, -21] },
    { en: 'Tora El Asmant', ar: 'طرة الأسمنت', zone: 7, at: [1165, 2375], label: 'r', shift: [9, -19], words: 'tora cement' },
    { en: 'Kozzika', ar: 'كوتسيكا', zone: 7, at: [1105, 2315], label: 'r', shift: [9, -19], words: 'kotsika cozzika' },
    { en: 'Tora El Balad', ar: 'طرة البلد', zone: 7, at: [1045, 2255], label: 'r', shift: [7, -21] },
    { en: 'Sakanat El Maadi', ar: 'ثكنات المعادي', zone: 7, at: [985, 2195], label: 'r', shift: [9, -23], words: 'maadi barracks thakanat' },
    { en: 'Maadi', ar: 'المعادي', zone: 7, at: [940, 2120], label: 'r' },
    { en: 'Hadayek El Maadi', ar: 'حدائق المعادي', zone: 7, at: [940, 2050], label: 'r', words: 'maadi gardens' },
    { en: 'Dar El Salam', ar: 'دار السلام', zone: 2, at: [940, 1980], label: 'r' },
    { en: 'El Zahraa', ar: 'الزهراء', zone: 2, at: [940, 1910], label: 'r' },
    { en: 'Mar Girgis', ar: 'مار جرجس', zone: 2, at: [940, 1840], label: 'r', words: 'st george coptic cairo hanging church old cairo مصر القديمة' },
    { en: 'El Malek El Saleh', ar: 'الملك الصالح', zone: 2, at: [940, 1765], label: 'r' },
    { en: 'El Sayeda Zeinab', ar: 'السيدة زينب', zone: 2, at: [940, 1690], label: 'r' },
    { en: 'Saad Zaghloul', ar: 'سعد زغلول', zone: 1, at: [940, 1610], label: 'r' },
    { en: 'Sadat', ar: 'السادات', zone: 1, at: [940, 1520], label: 'l', shift: [-2, 36], kind: 'change', words: 'tahrir square egyptian museum التحرير المتحف المصري' },
    { en: 'Nasser', ar: 'جمال عبد الناصر', mapAr: 'ناصر', zone: 1, at: [940, 1360], label: 'r', shift: [6, 36], kind: 'change', words: 'gamal abdel nasser downtown isaaf ناصر الإسعاف' },
    { en: 'Orabi', ar: 'عرابي', zone: 1, at: [1040, 1230], label: 'r', shift: [6, 20], words: 'ahmed orabi' },
    { en: 'Al Shohadaa', ar: 'الشهداء', zone: 1, at: [1140, 1130], label: 'r', shift: [14, 14], kind: 'change', words: 'ramses square station mubarak martyrs رمسيس محطة مصر' },
    { en: 'Ghamra', ar: 'غمرة', zone: 5, at: [1210, 1060], label: 'r', shift: [8, 16] },
    { en: 'El Demerdash', ar: 'الدمرداش', zone: 5, at: [1275, 995], label: 'r', shift: [8, 16], words: 'ain shams university' },
    { en: 'Manshiet El Sadr', ar: 'منشية الصدر', zone: 5, at: [1340, 930], label: 'r', shift: [10, 12] },
    { en: 'Kobri El Qobba', ar: 'كوبري القبة', zone: 5, at: [1360, 865], label: 'r', words: 'kubri' },
    { en: 'Hammamat El Qobba', ar: 'حمامات القبة', zone: 5, at: [1360, 808], label: 'r' },
    { en: 'Saray El Qobba', ar: 'سراي القبة', zone: 5, at: [1360, 751], label: 'r' },
    { en: 'Hadayek El Zaitoun', ar: 'حدائق الزيتون', zone: 8, at: [1360, 694], label: 'r' },
    { en: 'Helmeyet El Zaitoun', ar: 'حلمية الزيتون', zone: 8, at: [1360, 637], label: 'r' },
    { en: 'El Matareya', ar: 'المطرية', zone: 8, at: [1360, 580], label: 'r', words: 'obelisk المسلة' },
    { en: 'Ain Shams', ar: 'عين شمس', zone: 8, at: [1360, 523], label: 'r' },
    { en: 'Ezbet El Nakhl', ar: 'عزبة النخل', zone: 8, at: [1360, 466], label: 'r' },
    { en: 'El Marg', ar: 'المرج', zone: 8, at: [1360, 409], label: 'r' },
    { en: 'New El Marg', ar: 'المرج الجديدة', zone: 8, at: [1360, 352], label: 'r', kind: 'end', words: 'el marg el gedida' },
    // Line 2
    { en: 'El Mounib', ar: 'المنيب', zone: 3, at: [575, 2035], label: 'l', shift: [-12, 16], kind: 'end', words: 'moneeb' },
    { en: 'Sakiat Mekky', ar: 'ساقية مكي', zone: 3, at: [510, 1970], label: 'l', shift: [-8, 18] },
    { en: 'Omm El Masryeen', ar: 'أم المصريين', zone: 3, at: [445, 1905], label: 'l', shift: [-8, 16], words: 'giza suburbs ضواحي الجيزة' },
    { en: 'Giza', ar: 'الجيزة', zone: 3, at: [400, 1830], label: 'l', words: 'pyramids haram grand egyptian museum gem الهرم الأهرامات المتحف الكبير' },
    { en: 'Faisal', ar: 'فيصل', zone: 3, at: [400, 1765], label: 'l' },
    { en: 'Cairo University', ar: 'جامعة القاهرة', zone: 3, at: [400, 1700], label: 'l', shift: [-12, 16], kind: 'change' },
    { en: 'El Bohouth', ar: 'البحوث', zone: 3, at: [460, 1580], label: 'r', shift: [8, 16], words: 'behoos' },
    { en: 'Dokki', ar: 'الدقي', zone: 3, at: [560, 1520], label: 'a', shift: [0, -6] },
    { en: 'Opera', ar: 'الأوبرا', zone: 1, at: [715, 1520], label: 'b', words: 'gezira zamalek cairo tower الجزيرة برج القاهرة' },
    { en: 'Mohamed Naguib', ar: 'محمد نجيب', zone: 1, at: [1040, 1520], label: 'b', shift: [34, 0], words: 'abdeen عابدين' },
    { en: 'Attaba', ar: 'العتبة', zone: 1, at: [1140, 1360], label: 'r', shift: [4, -38], kind: 'change', words: 'khan el khalili azhar الأزهر خان الخليلي' },
    { en: 'Masarra', ar: 'مسرة', zone: 6, at: [1140, 986], label: 'l' },
    { en: 'Rod El Farag', ar: 'روض الفرج', zone: 6, at: [1140, 919], label: 'l' },
    { en: 'St. Teresa', ar: 'سانت تريزا', zone: 6, at: [1140, 852], label: 'l', words: 'saint' },
    { en: 'Khalafawy', ar: 'الخلفاوي', zone: 6, at: [1140, 785], label: 'l' },
    { en: 'Mezallat', ar: 'المظلات', zone: 6, at: [1140, 718], label: 'l' },
    { en: 'Kolleyet El Zeraa', ar: 'كلية الزراعة', zone: 6, at: [1140, 651], label: 'l', words: 'faculty of agriculture' },
    { en: 'Shubra El Kheima', ar: 'شبرا الخيمة', zone: 6, at: [1140, 584], label: 'l', kind: 'end', words: 'shobra' },
    // Line 3
    { en: 'Adly Mansour', ar: 'عدلي منصور', zone: 10, at: [2025, 420], label: 'l', shift: [-12, -23], kind: 'end', words: 'lrt salam السلام' },
    { en: 'El Haykestep', ar: 'الهايكستب', zone: 10, at: [1973, 472], label: 'l', shift: [-8, -19] },
    { en: 'Omar Ibn El Khattab', ar: 'عمر بن الخطاب', zone: 10, at: [1921, 524], label: 'l', shift: [-10, -17] },
    { en: 'Qobaa', ar: 'قباء', zone: 10, at: [1869, 576], label: 'l', shift: [-10, -17] },
    { en: 'Hesham Barakat', ar: 'هشام بركات', zone: 10, at: [1817, 628], label: 'l', shift: [-8, -21] },
    { en: 'El Nozha', ar: 'النزهة', zone: 10, at: [1765, 680], label: 'l', shift: [-10, -17] },
    { en: 'El Shams Club', ar: 'نادي الشمس', zone: 10, at: [1730, 745], label: 'r', words: 'sun club' },
    { en: 'Alf Maskan', ar: 'ألف مسكن', zone: 10, at: [1730, 805], label: 'r' },
    { en: 'Heliopolis', ar: 'هليوبوليس', zone: 10, at: [1730, 865], label: 'r', words: 'masr el gedida مصر الجديدة' },
    { en: 'Haroun', ar: 'هارون', zone: 10, at: [1730, 925], label: 'r' },
    { en: 'Al Ahram', ar: 'الأهرام', zone: 4, at: [1730, 985], label: 'r', words: 'korba baron palace الكوربة' },
    { en: 'Koleyet El Banat', ar: 'كلية البنات', zone: 4, at: [1730, 1050], label: 'r', words: 'girls college' },
    { en: 'Stadium', ar: 'الاستاد', zone: 4, at: [1660, 1150], label: 'a', shift: [-4, -6], words: 'cairo stadium monorail استاد القاهرة مونوريل' },
    { en: 'Fair Zone', ar: 'أرض المعارض', zone: 4, at: [1565, 1150], label: 'a', shift: [-8, -6], words: 'exhibition' },
    { en: 'Abbassia', ar: 'العباسية', zone: 4, at: [1480, 1180], label: 'r', shift: [8, 18] },
    { en: 'Abdou Pasha', ar: 'عبده باشا', zone: 4, at: [1415, 1245], label: 'r', shift: [8, 18] },
    { en: 'El Geish', ar: 'الجيش', zone: 4, at: [1350, 1310], label: 'r', shift: [8, 18] },
    { en: 'Bab El Shaaria', ar: 'باب الشعرية', zone: 4, at: [1250, 1360], label: 'b', shift: [20, 0] },
    { en: 'Maspero', ar: 'ماسبيرو', zone: 11, at: [860, 1360], label: 'b', shift: [4, 0] },
    { en: 'Safaa Hegazy', ar: 'صفاء حجازي', zone: 11, at: [715, 1255], label: 'r', shift: [10, -22], words: 'zamalek الزمالك' },
    { en: 'Kit Kat', ar: 'الكيت كات', zone: 11, at: [560, 1100], label: 'r', shift: [4, -26], kind: 'branch' },
    // Line 3, north branch
    { en: 'Sudan', ar: 'السودان', zone: 11, at: [500, 1040], label: 'l', shift: [-10, 14] },
    { en: 'Imbaba', ar: 'إمبابة', zone: 11, at: [440, 925], label: 'l', words: 'embaba' },
    { en: 'El Bohy', ar: 'البوهي', zone: 11, at: [440, 860], label: 'l' },
    { en: 'El Qawmia', ar: 'القومية', zone: 11, at: [440, 795], label: 'l' },
    { en: 'Ring Road', ar: 'الطريق الدائري', zone: 11, at: [440, 730], label: 'l', shift: [0, 8] },
    { en: 'Rod El Farag Corridor', ar: 'محور روض الفرج', zone: 11, at: [380, 640], label: 'l', kind: 'end' },
    // Line 3, south branch
    { en: 'El Tawfikia', ar: 'التوفيقية', zone: 11, at: [450, 1100], label: 'b', shift: [2, 2], words: 'agouza العجوزة' },
    { en: 'Wadi El Nile', ar: 'وادي النيل', zone: 11, at: [320, 1230], label: 'l', words: 'mohandeseen mohandessin المهندسين' },
    { en: 'Gamaet El Dowal', ar: 'جامعة الدول العربية', zone: 11, at: [320, 1350], label: 'l', words: 'arab league mohandeseen mohandessin المهندسين' },
    { en: 'Boulak El Dakrour', ar: 'بولاق الدكرور', zone: 11, at: [320, 1490], label: 'l' }
  ],

  // Zones 10 (from El Nozha on) and 11 come from a transport news site, not from the operator.
  zonesToConfirm: [
    'Adly Mansour', 'El Haykestep', 'Omar Ibn El Khattab', 'Qobaa', 'Hesham Barakat', 'El Nozha', 'Maspero',
    'Safaa Hegazy', 'Kit Kat', 'Sudan', 'Imbaba', 'El Bohy', 'El Qawmia', 'Ring Road', 'Rod El Farag Corridor',
    'El Tawfikia', 'Wadi El Nile', 'Gamaet El Dowal', 'Boulak El Dakrour'
  ],

  // Which stations get which logo.
  logos: {
    // Beside a mainline (Egyptian National Railways) station
    train: ['Al Shohadaa', 'Shubra El Kheima', 'Giza', 'Adly Mansour'],
    // Named by an official source as having toilets. See ROADMAP.md.
    toilet: ['Nasser', 'Saray El Qobba', 'Helmeyet El Zaitoun'],
    // Offices for 3-month passes, from cairometro.gov.eg
    pass: [
      'Helwan', 'Ain Helwan', 'Helwan University', 'Maadi', 'Dar El Salam', 'El Zahraa', 'Al Shohadaa',
      'Hadayek El Zaitoun', 'Ain Shams', 'Ezbet El Nakhl', 'El Marg', 'New El Marg', 'Kolleyet El Zeraa', 'Mezallat',
      'Rod El Farag', 'Masarra', 'Attaba', 'Dokki', 'Cairo University', 'Giza', 'El Mounib', 'Abbassia',
      'Heliopolis', 'Adly Mansour'
    ]
  },

  // icon: a drawing in map-maker/draw.js. side: where the text goes, r right or b below.
  landmarks: [
    { en: 'Pyramids of Giza', ar: 'أهرامات الجيزة', icon: 'pyr', at: [90, 1935], side: 'r' },
    { en: 'Grand Egyptian\nMuseum', ar: 'المتحف المصري الكبير', icon: 'mus', at: [90, 1645], side: 'r' },
    { en: 'University\ndome', ar: 'قبة الجامعة', icon: 'uni', at: [440, 1700], side: 'r' },
    { en: 'Cairo Tower', ar: 'برج القاهرة', icon: 'tow', at: [715, 1420], side: 'b' },
    { en: 'Egyptian\nMuseum', ar: 'المتحف\nالمصري', icon: 'mus', at: [960, 1462], side: 'r' },
    { en: 'Ramses\nStation', ar: 'محطة مصر', icon: 'tra', at: [1164, 1202], side: 'r' },
    { en: 'Obelisk', ar: 'المسلة', icon: 'obe', at: [1476, 580], side: 'r' },
    { en: 'Cairo Airport', ar: 'مطار القاهرة', icon: 'air', at: [1885, 735], side: 'r' },
    { en: 'Baron Empain\nPalace', ar: 'قصر البارون', icon: 'pal', at: [1890, 1010], side: 'r' },
    { en: 'Cairo Stadium', ar: 'استاد القاهرة', icon: 'sta', at: [1775, 1170], side: 'r' },
    { en: 'Al-Azhar and\nKhan el-Khalili', ar: 'الأزهر وخان الخليلي', icon: 'mos', at: [1310, 1530], side: 'r' },
    { en: 'Citadel', ar: 'قلعة صلاح الدين', icon: 'cit', at: [1210, 1775], side: 'r' },
    { en: 'Coptic Cairo', ar: 'مصر القديمة', icon: 'chu', at: [1080, 1840], side: 'r' },
    { en: 'Museum of\nCivilization', ar: 'متحف الحضارة', icon: 'civ', at: [1210, 1930], side: 'r' },
    { en: 'Japanese\nGarden', ar: 'الحديقة اليابانية', icon: 'gar', at: [1320, 2826], side: 'r' }
  ],

  // Where each zone number sits on the map.
  zoneNumbers: { 1: [1165, 1470], 2: [1290, 1668], 3: [90, 2040], 4: [1960, 1060], 5: [1440, 1030], 6: [920, 480], 7: [1270, 2060], 8: [1450, 260], 9: [1390, 2430], 10: [1640, 260], 11: [90, 900] }
};
if (typeof module !== 'undefined') module.exports = METRO;
