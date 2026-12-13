/* =========================================================
   מאגר המילים – משחק זיכרון: תמונה ומילה
   ---------------------------------------------------------
   כל רשומה:
     word      – המילה בניקוד מלא
     emoji     – התמונה
     vowels    – קבוצות התנועה שמופיעות במילה
                 "a" = קָמָץ / פַּתָּח     "e" = צֵירֵה / סֶגּוֹל
                 "i" = חִירִיק           "o" = חוֹלָם
                 "u" = קֻבּוּץ / שׁוּרוּק     "shva" = שְׁוָא
     main      – קבוצת התנועה הראשית (של ההברה הראשונה)
     syllables – מספר ההברות
   ========================================================= */

const WORD_BANK = [
  /* ---------- תנועה ראשית: a (קָמָץ / פַּתָּח) ---------- */
  { word: "דָּג",      emoji: "🐟", vowels: ["a"],              main: "a", syllables: 1 },
  { word: "צָב",      emoji: "🐢", vowels: ["a"],              main: "a", syllables: 1 },
  { word: "יָד",      emoji: "✋", vowels: ["a"],              main: "a", syllables: 1 },
  { word: "חָתוּל",    emoji: "🐱", vowels: ["a", "u"],         main: "a", syllables: 2 },
  { word: "בַּיִת",    emoji: "🏠", vowels: ["a", "i"],         main: "a", syllables: 2 },
  { word: "פַּרְפַּר",  emoji: "🦋", vowels: ["a", "shva"],      main: "a", syllables: 2 },
  { word: "שָׁעוֹן",   emoji: "⏰", vowels: ["a", "o"],         main: "a", syllables: 2 },
  { word: "בָּלוֹן",   emoji: "🎈", vowels: ["a", "o"],         main: "a", syllables: 2 },
  { word: "מָטוֹס",   emoji: "✈️", vowels: ["a", "o"],         main: "a", syllables: 2 },
  { word: "נָחָשׁ",    emoji: "🐍", vowels: ["a"],              main: "a", syllables: 2 },
  { word: "פָּרָה",    emoji: "🐄", vowels: ["a"],              main: "a", syllables: 2 },
  { word: "גָּמָל",    emoji: "🐪", vowels: ["a"],              main: "a", syllables: 2 },
  { word: "חָלָב",    emoji: "🥛", vowels: ["a"],              main: "a", syllables: 2 },
  { word: "אַרְנָב",   emoji: "🐰", vowels: ["a", "shva"],      main: "a", syllables: 2 },
  { word: "עַכְבָּר",  emoji: "🐭", vowels: ["a", "shva"],      main: "a", syllables: 2 },
  { word: "אַרְיֵה",   emoji: "🦁", vowels: ["a", "shva", "e"], main: "a", syllables: 2 },
  { word: "יָרֵחַ",    emoji: "🌙", vowels: ["a", "e"],         main: "a", syllables: 2 },
  { word: "תַּפּוּחַ",  emoji: "🍎", vowels: ["a", "u"],         main: "a", syllables: 2 },
  { word: "כַּדּוּר",   emoji: "⚽", vowels: ["a", "u"],         main: "a", syllables: 2 },
  { word: "יַנְשׁוּף",  emoji: "🦉", vowels: ["a", "shva", "u"], main: "a", syllables: 2 },
  { word: "תַּנִּין",   emoji: "🐊", vowels: ["a", "i"],         main: "a", syllables: 2 },
  { word: "כָּרִישׁ",   emoji: "🦈", vowels: ["a", "i"],         main: "a", syllables: 2 },
  { word: "מַפְתֵּחַ",  emoji: "🔑", vowels: ["a", "shva", "e"], main: "a", syllables: 2 },
  { word: "בָּנָנָה",   emoji: "🍌", vowels: ["a"],              main: "a", syllables: 3 },

  /* ---------- תנועה ראשית: e (צֵירֵה / סֶגּוֹל) ---------- */
  { word: "עֵץ",      emoji: "🌳", vowels: ["e"],              main: "e", syllables: 1 },
  { word: "נֵר",      emoji: "🕯️", vowels: ["e"],              main: "e", syllables: 1 },
  { word: "שֵׁן",      emoji: "🦷", vowels: ["e"],              main: "e", syllables: 1 },
  { word: "לֵב",      emoji: "❤️", vowels: ["e"],              main: "e", syllables: 1 },
  { word: "שֶׁמֶשׁ",    emoji: "☀️", vowels: ["e"],              main: "e", syllables: 2 },
  { word: "כֶּלֶב",    emoji: "🐶", vowels: ["e"],              main: "e", syllables: 2 },
  { word: "לֶחֶם",    emoji: "🍞", vowels: ["e"],              main: "e", syllables: 2 },
  { word: "פֶּרַח",    emoji: "🌸", vowels: ["e", "a"],         main: "e", syllables: 2 },
  { word: "בֵּיצָה",   emoji: "🥚", vowels: ["e", "a"],         main: "e", syllables: 2 },
  { word: "כֶּבֶשׂ",    emoji: "🐑", vowels: ["e"],              main: "e", syllables: 2 },
  { word: "סֵפֶר",    emoji: "📖", vowels: ["e"],              main: "e", syllables: 2 },
  { word: "גֶּזֶר",    emoji: "🥕", vowels: ["e"],              main: "e", syllables: 2 },
  { word: "דֶּלֶת",    emoji: "🚪", vowels: ["e"],              main: "e", syllables: 2 },
  { word: "רֶגֶל",    emoji: "🦵", vowels: ["e"],              main: "e", syllables: 2 },

  /* ---------- תנועה ראשית: i (חִירִיק) ---------- */
  { word: "פִּיל",     emoji: "🐘", vowels: ["i"],              main: "i", syllables: 1 },
  { word: "צִפּוֹר",   emoji: "🐦", vowels: ["i", "o"],         main: "i", syllables: 2 },
  { word: "כִּסֵּא",    emoji: "🪑", vowels: ["i", "e"],         main: "i", syllables: 2 },
  { word: "לִימוֹן",   emoji: "🍋", vowels: ["i", "o"],         main: "i", syllables: 2 },
  { word: "פִּיצָה",   emoji: "🍕", vowels: ["i", "a"],         main: "i", syllables: 2 },
  { word: "מִטָּה",    emoji: "🛏️", vowels: ["i", "a"],         main: "i", syllables: 2 },
  { word: "קִפּוֹד",   emoji: "🦔", vowels: ["i", "o"],         main: "i", syllables: 2 },
  { word: "עִפָּרוֹן",  emoji: "✏️", vowels: ["i", "a", "o"],    main: "i", syllables: 3 },

  /* ---------- תנועה ראשית: o (חוֹלָם) ---------- */
  { word: "דֹּב",      emoji: "🐻", vowels: ["o"],              main: "o", syllables: 1 },
  { word: "קוֹף",     emoji: "🐒", vowels: ["o"],              main: "o", syllables: 1 },
  { word: "תֹּף",      emoji: "🥁", vowels: ["o"],              main: "o", syllables: 1 },
  { word: "כּוֹכָב",   emoji: "⭐", vowels: ["o", "a"],         main: "o", syllables: 2 },
  { word: "אֹזֶן",     emoji: "👂", vowels: ["o", "e"],         main: "o", syllables: 2 },
  { word: "כּוֹבַע",   emoji: "🧢", vowels: ["o", "a"],         main: "o", syllables: 2 },
  { word: "אוֹטוֹבּוּס", emoji: "🚌", vowels: ["o", "u"],         main: "o", syllables: 3 },

  /* ---------- תנועה ראשית: u (קֻבּוּץ / שׁוּרוּק) ---------- */
  { word: "סוּס",     emoji: "🐴", vowels: ["u"],              main: "u", syllables: 1 },
  { word: "תּוּת",     emoji: "🍓", vowels: ["u"],              main: "u", syllables: 1 },
  { word: "עוּגָה",    emoji: "🎂", vowels: ["u", "a"],         main: "u", syllables: 2 },
  { word: "דֻּבִּי",    emoji: "🧸", vowels: ["u", "i"],         main: "u", syllables: 2 },
  { word: "חֻלְצָה",   emoji: "👕", vowels: ["u", "shva", "a"], main: "u", syllables: 2 },
  { word: "שׁוּעָל",   emoji: "🦊", vowels: ["u", "a"],         main: "u", syllables: 2 },
  { word: "דֻּבְדְּבָן", emoji: "🍒", vowels: ["u", "shva", "a"], main: "u", syllables: 3 },

  /* ---------- תנועה ראשית: shva (שְׁוָא) ---------- */
  { word: "דְּבַשׁ",    emoji: "🍯", vowels: ["shva", "a"],      main: "shva", syllables: 2 },
  { word: "מְעִיל",    emoji: "🧥", vowels: ["shva", "i"],      main: "shva", syllables: 2 },
  { word: "דְּבוֹרָה",  emoji: "🐝", vowels: ["shva", "o", "a"], main: "shva", syllables: 3 },
  { word: "גְּלִידָה",  emoji: "🍦", vowels: ["shva", "i", "a"], main: "shva", syllables: 3 },
  { word: "גְּבִינָה",  emoji: "🧀", vowels: ["shva", "i", "a"], main: "shva", syllables: 3 },
  { word: "מְכוֹנִית", emoji: "🚗", vowels: ["shva", "o", "i"], main: "shva", syllables: 3 },
  { word: "נְמָלָה",   emoji: "🐜", vowels: ["shva", "a"],      main: "shva", syllables: 3 },
  { word: "תְּמָנוּן",  emoji: "🐙", vowels: ["shva", "a", "u"], main: "shva", syllables: 3 }
];
