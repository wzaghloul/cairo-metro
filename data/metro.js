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
  // LRT: the operator says 24 minutes for the 5 stops from Adly Mansour to Badr. Monorail (MR): about 65 minutes for all 21.
  // systemChange is our own guess for leaving one system, buying a ticket and entering the next.
  times: { perStop: { M1: 2.3, M2: 2, M3: 2, MR: 3.1, LRT: 4.8 }, change: 5, systemChange: 10 },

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
  // at     position on the map, in map units (2120 wide, 3000 high; 3260 wide with the monorail and LRT stops)
  // label  side the name goes on: r right, l left, a above, b below
  // shift  nudges the name, right and down
  // kind   change (interchange), end (last station), branch (where Line 3 splits)
  // words  extra words that find the station in the planner's search
  // mapAr  shorter Arabic name for the map
  // `at` is the place on the drawn map. `geo` is the real latitude and longitude,
  // © OpenStreetMap contributors (openstreetmap.org/copyright, ODbL), from the metro line relations, December 2026.
  // The same goes for the monorail and LRT stops below.
  stations: [
    // Line 1
    { en: 'Helwan', ar: 'حلوان', zone: 9, at: [1255, 2770], geo: [29.8499, 31.3341], label: 'r', kind: 'end' },
    { en: 'Ain Helwan', ar: 'عين حلوان', zone: 9, at: [1255, 2705], geo: [29.8626, 31.3250], label: 'r' },
    { en: 'Helwan University', ar: 'جامعة حلوان', zone: 9, at: [1255, 2640], geo: [29.8690, 31.3204], label: 'r' },
    { en: 'Wadi Hof', ar: 'وادي حوف', zone: 9, at: [1255, 2575], geo: [29.8794, 31.3134], label: 'r' },
    { en: 'Hadayek Helwan', ar: 'حدائق حلوان', zone: 9, at: [1255, 2510], geo: [29.8972, 31.3040], label: 'r', words: 'helwan gardens' },
    { en: 'El Maasara', ar: 'المعصرة', zone: 9, at: [1225, 2435], geo: [29.9061, 31.2997], label: 'r', shift: [7, -21] },
    { en: 'Tora El Asmant', ar: 'طرة الأسمنت', zone: 7, at: [1165, 2375], geo: [29.9258, 31.2877], label: 'r', shift: [9, -19], words: 'tora cement' },
    { en: 'Kozzika', ar: 'كوتسيكا', zone: 7, at: [1105, 2315], geo: [29.9361, 31.2817], label: 'r', shift: [9, -19], words: 'kotsika cozzika' },
    { en: 'Tora El Balad', ar: 'طرة البلد', zone: 7, at: [1045, 2255], geo: [29.9463, 31.2736], label: 'r', shift: [7, -21] },
    { en: 'Sakanat El Maadi', ar: 'ثكنات المعادي', zone: 7, at: [985, 2195], geo: [29.9528, 31.2634], label: 'r', shift: [9, -23], words: 'maadi barracks thakanat' },
    { en: 'Maadi', ar: 'المعادي', zone: 7, at: [940, 2120], geo: [29.9598, 31.2581], label: 'r' },
    { en: 'Hadayek El Maadi', ar: 'حدائق المعادي', zone: 7, at: [940, 2050], geo: [29.9701, 31.2507], label: 'r', words: 'maadi gardens' },
    { en: 'Dar El Salam', ar: 'دار السلام', zone: 2, at: [940, 1980], geo: [29.9820, 31.2422], label: 'r' },
    { en: 'El Zahraa', ar: 'الزهراء', zone: 2, at: [940, 1910], geo: [29.9954, 31.2313], label: 'r' },
    { en: 'Mar Girgis', ar: 'مار جرجس', zone: 2, at: [940, 1840], geo: [30.0058, 31.2295], label: 'r', words: 'st george coptic cairo hanging church old cairo مصر القديمة' },
    { en: 'El Malek El Saleh', ar: 'الملك الصالح', zone: 2, at: [940, 1765], geo: [30.0177, 31.2312], label: 'r' },
    { en: 'El Sayeda Zeinab', ar: 'السيدة زينب', zone: 2, at: [940, 1690], geo: [30.0293, 31.2353], label: 'r' },
    { en: 'Saad Zaghloul', ar: 'سعد زغلول', zone: 1, at: [940, 1610], geo: [30.0366, 31.2381], label: 'r' },
    { en: 'Sadat', ar: 'السادات', zone: 1, at: [940, 1520], geo: [30.0441, 31.2351], label: 'l', shift: [-2, 36], kind: 'change', words: 'tahrir square egyptian museum التحرير المتحف المصري' },
    { en: 'Nasser', ar: 'جمال عبد الناصر', mapAr: 'ناصر', zone: 1, at: [940, 1360], geo: [30.0535, 31.2388], label: 'r', shift: [6, 36], kind: 'change', words: 'gamal abdel nasser downtown isaaf ناصر الإسعاف' },
    { en: 'Orabi', ar: 'عرابي', zone: 1, at: [1040, 1230], geo: [30.0574, 31.2427], label: 'r', shift: [6, 20], words: 'ahmed orabi' },
    { en: 'Al Shohadaa', ar: 'الشهداء', zone: 1, at: [1140, 1130], geo: [30.0618, 31.2463], label: 'r', shift: [14, 14], kind: 'change', words: 'ramses square station mubarak martyrs رمسيس محطة مصر' },
    { en: 'Ghamra', ar: 'غمرة', zone: 5, at: [1210, 1060], geo: [30.0690, 31.2647], label: 'r', shift: [8, 16] },
    { en: 'El Demerdash', ar: 'الدمرداش', zone: 5, at: [1275, 995], geo: [30.0773, 31.2778], label: 'r', shift: [8, 16], words: 'ain shams university' },
    { en: 'Manshiet El Sadr', ar: 'منشية الصدر', zone: 5, at: [1340, 930], geo: [30.0822, 31.2878], label: 'r', shift: [10, 12] },
    { en: 'Kobri El Qobba', ar: 'كوبري القبة', zone: 5, at: [1360, 865], geo: [30.0870, 31.2938], label: 'r', words: 'kubri' },
    { en: 'Hammamat El Qobba', ar: 'حمامات القبة', zone: 5, at: [1360, 808], geo: [30.0904, 31.2981], label: 'r' },
    { en: 'Saray El Qobba', ar: 'سراي القبة', zone: 5, at: [1360, 751], geo: [30.0981, 31.3047], label: 'r' },
    { en: 'Hadayek El Zaitoun', ar: 'حدائق الزيتون', zone: 8, at: [1360, 694], geo: [30.1052, 31.3099], label: 'r' },
    { en: 'Helmeyet El Zaitoun', ar: 'حلمية الزيتون', zone: 8, at: [1360, 637], geo: [30.1143, 31.3139], label: 'r' },
    { en: 'El Matareya', ar: 'المطرية', zone: 8, at: [1360, 580], geo: [30.1214, 31.3139], label: 'r', words: 'obelisk المسلة' },
    { en: 'Ain Shams', ar: 'عين شمس', zone: 8, at: [1360, 523], geo: [30.1310, 31.3190], label: 'r' },
    { en: 'Ezbet El Nakhl', ar: 'عزبة النخل', zone: 8, at: [1360, 466], geo: [30.1393, 31.3245], label: 'r' },
    { en: 'El Marg', ar: 'المرج', zone: 8, at: [1360, 409], geo: [30.1521, 31.3357], label: 'r' },
    { en: 'New El Marg', ar: 'المرج الجديدة', zone: 8, at: [1360, 352], geo: [30.1636, 31.3382], label: 'r', kind: 'end', words: 'el marg el gedida' },
    // Line 2
    { en: 'El Mounib', ar: 'المنيب', zone: 3, at: [575, 2035], geo: [29.9812, 31.2120], label: 'l', shift: [-12, 16], kind: 'end', words: 'moneeb' },
    { en: 'Sakiat Mekky', ar: 'ساقية مكي', zone: 3, at: [510, 1970], geo: [29.9955, 31.2086], label: 'l', shift: [-8, 18] },
    { en: 'Omm El Masryeen', ar: 'أم المصريين', zone: 3, at: [445, 1905], geo: [30.0051, 31.2080], label: 'l', shift: [-12, 18], words: 'giza suburbs ضواحي الجيزة' },
    { en: 'Giza', ar: 'الجيزة', zone: 3, at: [400, 1830], geo: [30.0106, 31.2071], label: 'l', words: 'pyramids haram grand egyptian museum gem الهرم الأهرامات المتحف الكبير' },
    { en: 'Faisal', ar: 'فيصل', zone: 3, at: [400, 1765], geo: [30.0173, 31.2041], label: 'l' },
    { en: 'Cairo University', ar: 'جامعة القاهرة', zone: 3, at: [400, 1700], geo: [30.0255, 31.2013], label: 'l', shift: [-12, 16], kind: 'change' },
    { en: 'El Bohouth', ar: 'البحوث', zone: 3, at: [460, 1580], geo: [30.0357, 31.2003], label: 'r', shift: [8, 16], words: 'behoos' },
    { en: 'Dokki', ar: 'الدقي', zone: 3, at: [560, 1520], geo: [30.0382, 31.2120], label: 'a', shift: [0, -6] },
    { en: 'Opera', ar: 'الأوبرا', zone: 1, at: [715, 1520], geo: [30.0420, 31.2252], label: 'b', words: 'gezira zamalek cairo tower الجزيرة برج القاهرة' },
    { en: 'Mohamed Naguib', ar: 'محمد نجيب', zone: 1, at: [1040, 1520], geo: [30.0454, 31.2444], label: 'b', shift: [34, 0], words: 'abdeen عابدين' },
    { en: 'Attaba', ar: 'العتبة', zone: 1, at: [1140, 1360], geo: [30.0526, 31.2481], label: 'r', shift: [4, -38], kind: 'change', words: 'khan el khalili azhar الأزهر خان الخليلي' },
    { en: 'Masarra', ar: 'مسرة', zone: 6, at: [1140, 986], geo: [30.0710, 31.2450], label: 'l' },
    { en: 'Rod El Farag', ar: 'روض الفرج', zone: 6, at: [1140, 919], geo: [30.0806, 31.2454], label: 'l' },
    { en: 'St. Teresa', ar: 'سانت تريزا', zone: 6, at: [1140, 852], geo: [30.0883, 31.2454], label: 'l', words: 'saint' },
    { en: 'Khalafawy', ar: 'الخلفاوي', zone: 6, at: [1140, 785], geo: [30.0978, 31.2455], label: 'l' },
    { en: 'Mezallat', ar: 'المظلات', zone: 6, at: [1140, 718], geo: [30.1041, 31.2462], label: 'l' },
    { en: 'Kolleyet El Zeraa', ar: 'كلية الزراعة', zone: 6, at: [1140, 651], geo: [30.1138, 31.2487], label: 'l', words: 'faculty of agriculture' },
    { en: 'Shubra El Kheima', ar: 'شبرا الخيمة', zone: 6, at: [1140, 584], geo: [30.1241, 31.2435], label: 'l', kind: 'end', words: 'shobra' },
    // Line 3
    { en: 'Adly Mansour', ar: 'عدلي منصور', zone: 10, at: [2025, 420], geo: [30.1469, 31.4216], label: 'l', shift: [-12, -23], kind: 'end', words: 'lrt salam السلام' },
    { en: 'El Haykestep', ar: 'الهايكستب', zone: 10, at: [1973, 472], geo: [30.1439, 31.4049], label: 'l', shift: [-8, -19] },
    { en: 'Omar Ibn El Khattab', ar: 'عمر بن الخطاب', zone: 10, at: [1921, 524], geo: [30.1404, 31.3945], label: 'l', shift: [-10, -17] },
    { en: 'Qobaa', ar: 'قباء', zone: 10, at: [1869, 576], geo: [30.1347, 31.3841], label: 'l', shift: [-10, -17] },
    { en: 'Hesham Barakat', ar: 'هشام بركات', zone: 10, at: [1817, 628], geo: [30.1309, 31.3731], label: 'l', shift: [-8, -21] },
    { en: 'El Nozha', ar: 'النزهة', zone: 10, at: [1765, 680], geo: [30.1281, 31.3605], label: 'l', shift: [-10, -17] },
    { en: 'El Shams Club', ar: 'نادي الشمس', zone: 10, at: [1730, 745], geo: [30.1223, 31.3440], label: 'r', words: 'sun club' },
    { en: 'Alf Maskan', ar: 'ألف مسكن', zone: 10, at: [1730, 805], geo: [30.1181, 31.3399], label: 'r' },
    { en: 'Heliopolis', ar: 'هليوبوليس', zone: 10, at: [1730, 865], geo: [30.1080, 31.3382], label: 'r', words: 'masr el gedida مصر الجديدة' },
    { en: 'Haroun', ar: 'هارون', zone: 10, at: [1730, 925], geo: [30.1011, 31.3328], label: 'r' },
    { en: 'Al Ahram', ar: 'الأهرام', zone: 4, at: [1730, 985], geo: [30.0913, 31.3265], label: 'r', words: 'korba baron palace الكوربة' },
    { en: 'Koleyet El Banat', ar: 'كلية البنات', zone: 4, at: [1730, 1050], geo: [30.0837, 31.3288], label: 'r', words: 'girls college' },
    { en: 'Stadium', ar: 'الاستاد', zone: 4, at: [1660, 1150], geo: [30.0729, 31.3174], label: 'a', shift: [-4, -6], words: 'cairo stadium monorail استاد القاهرة مونوريل' },
    { en: 'Fair Zone', ar: 'أرض المعارض', zone: 4, at: [1565, 1150], geo: [30.0733, 31.3011], label: 'a', shift: [-8, -6], words: 'exhibition' },
    { en: 'Abbassia', ar: 'العباسية', zone: 4, at: [1480, 1180], geo: [30.0728, 31.2841], label: 'r', shift: [8, 18] },
    { en: 'Abdou Pasha', ar: 'عبده باشا', zone: 4, at: [1415, 1245], geo: [30.0654, 31.2765], label: 'r', shift: [8, 18] },
    { en: 'El Geish', ar: 'الجيش', zone: 4, at: [1350, 1310], geo: [30.0622, 31.2680], label: 'r', shift: [8, 18] },
    { en: 'Bab El Shaaria', ar: 'باب الشعرية', zone: 4, at: [1250, 1360], geo: [30.0537, 31.2559], label: 'b', shift: [20, 0] },
    { en: 'Maspero', ar: 'ماسبيرو', zone: 11, at: [860, 1360], geo: [30.0555, 31.2322], label: 'b', shift: [4, 0] },
    { en: 'Safaa Hegazy', ar: 'صفاء حجازي', zone: 11, at: [715, 1255], geo: [30.0624, 31.2225], label: 'r', shift: [10, -22], words: 'zamalek الزمالك' },
    { en: 'Kit Kat', ar: 'الكيت كات', zone: 11, at: [560, 1100], geo: [30.0668, 31.2130], label: 'r', shift: [4, -26], kind: 'branch' },
    // Line 3, north branch
    { en: 'Sudan', ar: 'السودان', zone: 11, at: [500, 1040], geo: [30.0698, 31.2053], label: 'l', shift: [-10, 14] },
    { en: 'Imbaba', ar: 'إمبابة', zone: 11, at: [440, 925], geo: [30.0760, 31.2076], label: 'l', words: 'embaba' },
    { en: 'El Bohy', ar: 'البوهي', zone: 11, at: [440, 860], geo: [30.0821, 31.2105], label: 'l' },
    { en: 'El Qawmia', ar: 'القومية', zone: 11, at: [440, 795], geo: [30.0932, 31.2089], label: 'l' },
    { en: 'Ring Road', ar: 'الطريق الدائري', zone: 11, at: [440, 730], geo: [30.0964, 31.1996], label: 'l', shift: [0, 8] },
    { en: 'Rod El Farag Corridor', ar: 'محور روض الفرج', zone: 11, at: [380, 640], geo: [30.1019, 31.1841], label: 'l', kind: 'end' },
    // Line 3, south branch
    { en: 'El Tawfikia', ar: 'التوفيقية', zone: 11, at: [450, 1100], geo: [30.0650, 31.2022], label: 'b', shift: [2, 2], words: 'agouza العجوزة' },
    { en: 'Wadi El Nile', ar: 'وادي النيل', zone: 11, at: [320, 1230], geo: [30.0585, 31.2010], label: 'l', words: 'mohandeseen mohandessin المهندسين' },
    { en: 'Gamaet El Dowal', ar: 'جامعة الدول العربية', zone: 11, at: [320, 1350], geo: [30.0510, 31.1997], label: 'l', words: 'arab league mohandeseen mohandessin المهندسين' },
    { en: 'Boulak El Dakrour', ar: 'بولاق الدكرور', zone: 11, at: [320, 1490], geo: [30.0375, 31.1955], label: 'l' }
  ],

  // The East Nile Monorail and the LRT (Capital Train), open stops only, in riding order. They have their own tickets and
  // passes, and no fare zones. The planner uses them, and the map maker draws them when "All monorail and LRT stops" is on.
  // The first stop of each is a metro station, listed above: Stadium and Adly Mansour.
  // name, nameAr  the name in the planner, where the map's name would be mistaken for a metro station
  // tickets, passes  by number of stations, counting the first. Only prices that a source names: the planner uses the public
  //        price for everyone else. The monorail pass lasts 60 days or 60 trips. The LRT trip limit is our assumption.
  // trial  opened in March 2026 as a trial service with passengers
  // Checked in December 2026: Ministry of Transport lists as reported by Al-Ahram, Youm7 and Cairo 24, and cairo.gov.eg.
  // Not open yet, so not listed: the West Nile Monorail, and the rest of LRT phases 3 and 4.
  rail: {
    monorail: {
      en: 'East Nile Monorail', ar: 'مونوريل شرق النيل', from: 'Stadium', count: 22,
      tickets: [
        { upTo: 5, public: 20, senior: 10, disability: 10 }, { upTo: 10, public: 40, senior: 20, disability: 20 },
        { upTo: 15, public: 55, senior: 30, disability: 30 }, { upTo: 22, public: 80, senior: 40, disability: 40 }
      ],
      passes: { months: 2, trips: 60, prices: [{ upTo: 5, public: 600 }, { upTo: 10, public: 1200 }, { upTo: 15, public: 1650 }, { upTo: 22, public: 2400 }] },
      stops: [
        { en: 'Hesham Barakat', name: 'Hesham Barakat (Monorail)', ar: 'هشام بركات', nameAr: 'هشام بركات (مونوريل)', at: [1848, 1270], geo: [30.0635, 31.3218], label: 'b' },
        { en: 'Al Azhar University', ar: 'جامعة الأزهر', words: 'nouri khattab نوري خطاب nasr city مدينة نصر', at: [2003, 1270], geo: [30.0537, 31.3248], label: 'b' },
        { en: 'Seventh District', ar: 'الحي السابع', words: 'nasr city مدينة نصر', at: [2164, 1270], geo: [30.0438, 31.3309], label: 'b' },
        { en: 'Marshal Ahmed Ismail', ar: 'المشير أحمد إسماعيل', at: [2260, 1350], geo: [30.0455, 31.3464], label: 'r', words: 'zaker hussein ذاكر حسين' },
        { en: 'Jehan El Sadat', ar: 'جيهان السادات', at: [2260, 1408], geo: [30.0392, 31.3555], label: 'r', words: 'free zone المنطقة الحرة' },
        { en: 'Marshal Tantawi', ar: 'المشير طنطاوي', words: 'new cairo التجمع القاهرة الجديدة mosheer moshir', at: [2260, 1466], geo: [30.0192, 31.3833], label: 'r' },
        { en: 'One Ninety', ar: 'وان ناينتي', words: 'cairo festival كايرو فيستيفال new cairo التجمع القاهرة الجديدة 90', at: [2260, 1524], geo: [30.0162, 31.4090], label: 'r' },
        { en: 'Air Force Hospital', ar: 'المستشفى الجوي', words: 'new cairo التجمع الخامس tagamoa', at: [2260, 1582], geo: [30.0163, 31.4339], label: 'r' },
        { en: 'El Narges', ar: 'النرجس', words: 'new cairo التجمع الخامس tagamoa', at: [2260, 1640], geo: [30.0255, 31.4599], label: 'r' },
        { en: 'Investors', ar: 'المستثمرين', words: 'american university auc الجامعة الامريكية new cairo التجمع الخامس tagamoa mostathmereen', at: [2260, 1698], geo: [30.0254, 31.4907], label: 'r' },
        { en: 'El Lotus', ar: 'اللوتس', words: 'emaar اعمار new cairo التجمع الخامس tagamoa', at: [2260, 1756], geo: [30.0132, 31.5196], label: 'r' },
        { en: 'Golden Square', ar: 'جولدن سكوير', words: 'nafoura النافورة new cairo التجمع الخامس tagamoa', at: [2260, 1814], geo: [30.0270, 31.5332], label: 'r' },
        { en: 'Beit El Watan', ar: 'بيت الوطن', words: 'rabwa الربوة new cairo التجمع الخامس tagamoa', at: [2260, 1872], geo: [30.0269, 31.5606], label: 'r' },
        { en: 'El Fattah El Aleem Mosque', ar: 'مسجد الفتاح العليم', at: [2260, 1930], geo: [30.0247, 31.5988], label: 'r', shift: [4, -4] },
        { en: 'R1 District', ar: 'الحي R1', words: 'mohamed bin zayed new capital العاصمة الادارية', at: [2400, 2010], geo: [30.0170, 31.6310], label: 'b' },
        { en: 'R2 District', ar: 'الحي R2', words: 'central park الحدائق المركزية new capital العاصمة الادارية', at: [2520, 2010], geo: [30.0183, 31.6634], label: 'b' },
        { en: 'Business District', ar: 'حي المال والأعمال', words: 'البرج الايقوني cbd iconic tower new capital العاصمة الادارية', at: [2660, 2010], geo: [30.0173, 31.6892], label: 'b' },
        { en: 'Arts and Culture City', ar: 'مدينة الفنون والثقافة', words: 'masa hotel الماسة new capital العاصمة الادارية opera', at: [2800, 2010], geo: [30.0081, 31.7256], label: 'l', shift: [-4, -40], kind: 'change' },
        { en: 'Government District', ar: 'الحي الحكومي', words: 'ministries الوزارات new capital العاصمة الادارية', at: [2910, 2070], geo: [30.0080, 31.7448], label: 'r', shift: [4, -20] },
        { en: 'Misr Mosque', ar: 'مسجد مصر', words: 'new capital العاصمة الادارية', at: [2970, 2130], geo: [29.9953, 31.7501], label: 'r', shift: [4, -20] },
        { en: 'Justice City', ar: 'مدينة العدالة', words: 'new capital العاصمة الادارية', at: [3030, 2190], geo: [30.0060, 31.7701], label: 'r', kind: 'end' }
      ]
    },
    lrt: {
      en: 'LRT (Capital Train)', ar: 'القطار الكهربائي الخفيف (قطار العاصمة)', from: 'Adly Mansour', count: 14,
      tickets: [{ upTo: 3, public: 10 }, { upTo: 7, public: 15 }, { upTo: 14, public: 20 }],
      passes: { months: 1, trips: 60, prices: [{ upTo: 3, public: 300 }, { upTo: 7, public: 500 }, { upTo: 14, public: 600 }] },
      // Two services that meet at Badr: the main line, and a separate train to Knowledge City. Most main line trains end at `end`.
      end: 'Arts and Culture City',
      services: [
        ['Adly Mansour', 'El Obour', 'El Mostakbal', 'El Shorouk', 'New Heliopolis', 'Badr', 'El Robaiky', 'Capital Gardens',
          'Capital Airport', 'Arts and Culture City', 'Nativity Cathedral', 'Strategic Command'],
        ['Badr', 'Industrial Zone', 'Knowledge City']
      ],
      stops: [
        { en: 'El Obour', ar: 'العبور', at: [2190, 370], geo: [30.1629, 31.4816], label: 'a' },
        { en: 'El Mostakbal', ar: 'المستقبل', words: 'future city', at: [2320, 370], geo: [30.1731, 31.5541], label: 'a' },
        { en: 'El Shorouk', ar: 'الشروق', at: [2450, 370], geo: [30.1796, 31.6058], label: 'a' },
        { en: 'New Heliopolis', ar: 'هليوبوليس الجديدة', at: [2595, 370], geo: [30.1837, 31.6527], label: 'a' },
        { en: 'Badr', ar: 'بدر', at: [2750, 370], geo: [30.1752, 31.7160], label: 'a', shift: [-16, -4], kind: 'branch' },
        // North, to 10th of Ramadan City
        { en: 'Industrial Zone', ar: 'المنطقة الصناعية', words: '10th of ramadan العاشر من رمضان', at: [2815, 305], geo: [30.2040, 31.7156], label: 'r', shift: [6, 18] },
        { en: 'Knowledge City', ar: 'مدينة المعرفة', words: '10th of ramadan العاشر من رمضان', at: [2880, 240], geo: [30.2307, 31.6916], label: 'r', kind: 'end' },
        // South, to the New Capital. It meets the monorail at Arts and Culture City, listed above.
        { en: 'El Robaiky', ar: 'الروبيكي', at: [2800, 720], geo: [30.1665, 31.7525], label: 'r' },
        { en: 'Capital Gardens', ar: 'حدائق العاصمة', words: 'new badr', at: [2800, 1120], geo: [30.1367, 31.8068], label: 'r' },
        { en: 'Capital Airport', ar: 'مطار العاصمة', words: 'new capital العاصمة الادارية', at: [2800, 1600], geo: [30.0759, 31.7825], label: 'r' },
        { en: 'Nativity Cathedral', ar: 'كاتدرائية الميلاد', words: 'new capital العاصمة الادارية', at: [2800, 2130], geo: [29.9793, 31.7157], label: 'l', trial: true },
        { en: 'Strategic Command', ar: 'القيادة الاستراتيجية', words: 'octagon الاوكتاجون new capital العاصمة الادارية', at: [2800, 2200], geo: [29.9587, 31.6873], label: 'l', kind: 'end', trial: true }
      ]
    }
  },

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
