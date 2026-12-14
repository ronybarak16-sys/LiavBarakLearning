/* =========================================================
   ענן שם המספר – מאגר הפריטים (עם ניקוד מלא)
   ---------------------------------------------------------
   singular – שם העצם ביחיד, מנוקד
   plural   – שם העצם ברבים, מנוקד
   gender   – "m" (זכר) או "f" (נקבה)
   emoji    – אימוג'י שמראה פריט אחד בלבד
              (במקום אימוג'י אפשר svg: "sock" – ציור מתוך SVG_ICONS ב-script.js)
   category – animals / school / dishes / clothes / nature / toys / home / food
   tricky   – true למילים "מבלבלות":
              • זכר שהרבים שלו נגמר ב-ות (חַלּוֹן ← חַלּוֹנוֹת)
              • נקבה שהרבים שלה נגמר ב-ים (בֵּיצָה ← בֵּיצִים)
              • מילים שהרבה ילדים טועים במין שלהן (כּוֹס, גֶּרֶב, עֵץ, דֶּלֶת...)
   הקוד משווה מילים בלי ניקוד (stripNiqqud), כך שהניקוד לא משפיע על הבדיקות.
   ========================================================= */

const ITEMS = [
  /* ---------- זכר ---------- */
  { singular: "כַּדּוּר",    plural: "כַּדּוּרִים",    gender: "m", emoji: "⚽",  category: "toys",    tricky: false },
  { singular: "סֵפֶר",      plural: "סְפָרִים",      gender: "m", emoji: "📕", category: "school",  tricky: false },
  { singular: "עִפָּרוֹן",   plural: "עֶפְרוֹנוֹת",   gender: "m", emoji: "✏️", category: "school",  tricky: true },
  { singular: "תִּיק",      plural: "תִּיקִים",      gender: "m", emoji: "🎒", category: "school",  tricky: false },
  { singular: "חַלּוֹן",     plural: "חַלּוֹנוֹת",     gender: "m", emoji: "🪟", category: "home",    tricky: true },
  { singular: "כִּסֵּא",     plural: "כִּסְאוֹת",     gender: "m", emoji: "🪑", category: "home",    tricky: true },
  { singular: "מַפְתֵּחַ",   plural: "מַפְתְּחוֹת",   gender: "m", emoji: "🔑", category: "home",    tricky: true },
  { singular: "נֵר",        plural: "נֵרוֹת",        gender: "m", emoji: "🕯️", category: "home",    tricky: true },
  { singular: "שָׁעוֹן",     plural: "שְׁעוֹנִים",     gender: "m", emoji: "⏰", category: "home",    tricky: false },
  { singular: "סֵפֶל",      plural: "סְפָלִים",      gender: "m", emoji: "☕", category: "dishes",  tricky: false },
  { singular: "גֶּרֶב",      plural: "גַּרְבַּיִם",     gender: "m", svg: "sock", category: "clothes", tricky: true },
  { singular: "כּוֹבַע",     plural: "כּוֹבָעִים",     gender: "m", emoji: "🧢", category: "clothes", tricky: false },
  { singular: "מְעִיל",     plural: "מְעִילִים",     gender: "m", emoji: "🧥", category: "clothes", tricky: false },
  { singular: "עֵץ",        plural: "עֵצִים",        gender: "m", emoji: "🌳", category: "nature",  tricky: true },
  { singular: "פֶּרַח",      plural: "פְּרָחִים",      gender: "m", emoji: "🌷", category: "nature",  tricky: false },
  { singular: "חִלָּזוֹן",   plural: "חֶלְזוֹנוֹת",   gender: "m", emoji: "🐌", category: "animals", tricky: true },
  { singular: "כֶּלֶב",      plural: "כְּלָבִים",      gender: "m", emoji: "🐶", category: "animals", tricky: false },
  { singular: "דָּג",       plural: "דָּגִים",       gender: "m", emoji: "🐟", category: "animals", tricky: false },
  { singular: "פַּרְפַּר",    plural: "פַּרְפָּרִים",    gender: "m", emoji: "🦋", category: "animals", tricky: false },
  { singular: "דֹּב",       plural: "דֻּבִּים",       gender: "m", emoji: "🐻", category: "animals", tricky: false },
  { singular: "בָּלוֹן",     plural: "בָּלוֹנִים",     gender: "m", emoji: "🎈", category: "toys",    tricky: false },
  { singular: "תַּפּוּחַ",    plural: "תַּפּוּחִים",    gender: "m", emoji: "🍎", category: "food",    tricky: false },
  { singular: "לִימוֹן",    plural: "לִימוֹנִים",    gender: "m", emoji: "🍋", category: "food",    tricky: false },

  /* ---------- נקבה ---------- */
  { singular: "מַחְבֶּרֶת",   plural: "מַחְבָּרוֹת",   gender: "f", emoji: "📓", category: "school",  tricky: true },
  { singular: "דֶּלֶת",      plural: "דְּלָתוֹת",     gender: "f", emoji: "🚪", category: "home",    tricky: true },
  { singular: "מִטָּה",      plural: "מִטּוֹת",       gender: "f", emoji: "🛏️", category: "home",    tricky: true },
  { singular: "מִטְרִיָּה",   plural: "מִטְרִיּוֹת",    gender: "f", emoji: "☂️", category: "home",    tricky: false },
  { singular: "כּוֹס",       plural: "כּוֹסוֹת",      gender: "f", emoji: "🥤", category: "dishes",  tricky: true },
  { singular: "כַּפִּית",     plural: "כַּפִּיּוֹת",     gender: "f", emoji: "🥄", category: "dishes",  tricky: false },
  { singular: "קְעָרָה",     plural: "קְעָרוֹת",      gender: "f", emoji: "🥣", category: "dishes",  tricky: false },
  { singular: "חֻלְצָה",     plural: "חֻלְצוֹת",      gender: "f", emoji: "👕", category: "clothes", tricky: false },
  { singular: "שִׂמְלָה",     plural: "שְׂמָלוֹת",      gender: "f", emoji: "👗", category: "clothes", tricky: false },
  { singular: "אֶבֶן",       plural: "אֲבָנִים",      gender: "f", emoji: "🪨", category: "nature",  tricky: true },
  { singular: "בֵּיצָה",     plural: "בֵּיצִים",      gender: "f", emoji: "🥚", category: "food",    tricky: true },
  { singular: "נְמָלָה",     plural: "נְמָלִים",      gender: "f", emoji: "🐜", category: "animals", tricky: true },
  { singular: "דְּבוֹרָה",    plural: "דְּבוֹרִים",     gender: "f", emoji: "🐝", category: "animals", tricky: true },
  { singular: "צִפּוֹר",     plural: "צִפּוֹרִים",     gender: "f", emoji: "🐦", category: "animals", tricky: true },
  { singular: "כִּבְשָׂה",    plural: "כְּבָשִׂים",     gender: "f", emoji: "🐑", category: "animals", tricky: true },
  { singular: "צְפַרְדֵּעַ",  plural: "צְפַרְדְּעִים",  gender: "f", emoji: "🐸", category: "animals", tricky: true },
  { singular: "יוֹנָה",      plural: "יוֹנִים",       gender: "f", emoji: "🕊️", category: "animals", tricky: true },
  { singular: "פָּרָה",      plural: "פָּרוֹת",       gender: "f", emoji: "🐄", category: "animals", tricky: false },
  { singular: "מְכוֹנִית",   plural: "מְכוֹנִיּוֹת",   gender: "f", emoji: "🚗", category: "toys",    tricky: false },
  { singular: "קֻבִּיָּה",    plural: "קֻבִּיּוֹת",     gender: "f", emoji: "🎲", category: "toys",    tricky: false },
  { singular: "עוּגָה",      plural: "עוּגוֹת",       gender: "f", emoji: "🎂", category: "food",    tricky: false },
  { singular: "בָּנָנָה",     plural: "בָּנָנוֹת",      gender: "f", emoji: "🍌", category: "food",    tricky: false },
  { singular: "עַגְבָנִיָּה", plural: "עַגְבָנִיּוֹת",  gender: "f", emoji: "🍅", category: "food",    tricky: false },
];
