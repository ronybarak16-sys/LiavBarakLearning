/* =========================================================
   זהה את הניקוד – מאגר המילים
   כל מילה "טהורה": יש בה צליל תנועה אחד בלבד.
   אין במאגר שמות של סימני ניקוד.
   בלי שווא, בלי חטפים, בלי קמץ קטן ובלי פתח גנובה.
   ========================================================= */

/* כל מילה: word – מה שמוצג (ניקוד מלא), speak – מה שנשלח להקראה.
   מנועי הקראה מתעלמים לעיתים מהניקוד, לכן ב-speak אפשר לכתוב כתיב מלא
   (למשל "דוב" במקום "דֹּב"). מילים שקשה להבטיח שיוקראו נכון הוצאו מהמאגר. */
const wordEntry = (word, speak = word) => ({ word, speak });

const WORD_BANK = {
  /* אָה – קָמָץ / פַּתָּח */
  A: [
    wordEntry("גַּן"), wordEntry("דָּג"), wordEntry("סַל"), wordEntry("יָד"), wordEntry("פָּרָה"), wordEntry("בָּנָנָה"), wordEntry("מַתָּנָה"), wordEntry("חָלָב"),
    wordEntry("גָּמָל"), wordEntry("נָחָשׁ"), wordEntry("עָנָן"), wordEntry("זָנָב"), wordEntry("שַׁבָּת"), wordEntry("סַפָּה"), wordEntry("מַפָּה"), wordEntry("צַלַּחַת"),
    wordEntry("גַּג"), wordEntry("כַּף"), wordEntry("חַג"), wordEntry("יָם"), wordEntry("אַבָּא"), wordEntry("סַבָּא"), wordEntry("צָב"), wordEntry("חַלָּה")
  ],

  /* אִי – חִירִיק */
  I: [
    wordEntry("פִּיל"), wordEntry("פִּילִים"), wordEntry("שִׁיר"), wordEntry("שִׁירִים"), wordEntry("קִיר"), wordEntry("מִיץ"), wordEntry("מִיצִים"), wordEntry("סִיר"),
    wordEntry("סִירִים"), wordEntry("תִּיק"), wordEntry("תִּיקִים"), wordEntry("כִּיס"), wordEntry("כִּיסִים"), wordEntry("עִיר"), wordEntry("גִּיר"), wordEntry("טִיל"),
    wordEntry("טִילִים"), wordEntry("דִּיג"), wordEntry("אִישׁ"), wordEntry("מִי"), wordEntry("כִּי"), wordEntry("שִׂיחִים")
  ],

  /* אוֹ – חוֹלָם */
  O: [
    wordEntry("שׁוֹר"), wordEntry("אוֹר"), wordEntry("כּוֹס"), wordEntry("יוֹם"), wordEntry("חוֹל"), wordEntry("קוֹף"), wordEntry("דֹּב", "דוב"), wordEntry("סוֹף"),
    wordEntry("טוֹב"), wordEntry("עוֹף"), wordEntry("תּוֹף"), wordEntry("קוֹל"), wordEntry("חוֹם"), wordEntry("דּוֹד"), wordEntry("שׁוֹקוֹ"), wordEntry("יוֹיוֹ"),
    wordEntry("בּוֹר"), wordEntry("תּוֹר"), wordEntry("סוֹד"), wordEntry("לֹא", "לא"), wordEntry("חוֹלוֹת"), wordEntry("אוֹטוֹ"), wordEntry("רוֹבּוֹט")
  ],

  /* אוּ – קֻבּוּץ / שׁוּרוּק */
  U: [
    wordEntry("סוּס"), wordEntry("תּוּת"), wordEntry("חוּט"), wordEntry("גּוּר"), wordEntry("בּוּל"), wordEntry("שׁוּק"), wordEntry("זוּג"), wordEntry("שׁוּם"),
    wordEntry("בּוּץ"), wordEntry("צוּק"), wordEntry("קוּם"), wordEntry("רוּץ"), wordEntry("זוּז"), wordEntry("גּוּף"), wordEntry("פּוּל"), wordEntry("קוּקוּ"),
    wordEntry("צוּר"), wordEntry("חוּג"), wordEntry("לוּל"), wordEntry("שׁוּב"), wordEntry("בּוּם")
  ],

  /* אֵה – צֵירֵה / סֶגּוֹל */
  E: [
    wordEntry("נֵר"), wordEntry("עֵץ"), wordEntry("לֵב"), wordEntry("כֶּלֶב"), wordEntry("גֶּשֶׁם"), wordEntry("שֶׁמֶשׁ"), wordEntry("דֶּגֶל"), wordEntry("יֶלֶד"),
    wordEntry("שֵׁן"), wordEntry("דֶּשֶׁא"), wordEntry("תֵּה"), wordEntry("שֶׁלֶג"), wordEntry("חֶדֶר"), wordEntry("כֶּסֶף"), wordEntry("דֶּלֶת"), wordEntry("גֶּשֶׁר"),
    wordEntry("קֵן"), wordEntry("בֵּן"), wordEntry("רֶגֶל"), wordEntry("אֶרֶץ"), wordEntry("קֶשֶׁת"), wordEntry("לֶחֶם"), wordEntry("שֶׁקֶט")
  ]
};

/* שמות סימני הניקוד ומונחים קשורים – אסור שיופיעו כמילה בשאלה
   (אחרת הילד פשוט לוחץ על הכפתור עם אותו שם). נבדק אחרי הסרת הניקוד. */
const FORBIDDEN_WORDS = [
  "קמץ", "קמצים", "פתח", "פתחים", "חיריק", "חירק", "חולם", "חלם", "שורוק", "שורק",
  "קובוץ", "קבוץ", "קיבוץ", "צירה", "צרה", "צירי", "סגול", "סגל", "שווא", "שוא", "דגש", "דגשים", "ניקוד", "נקוד"
];

/* מסיר את סימני הניקוד ממילה */
function stripNiqqud(word) {
  return word.normalize("NFC").replace(/[\u0591-\u05C7]/g, "");
}

/* האם המילה היא שם של סימן ניקוד או מונח קשור (בכל כתיב) */
function isForbiddenWord(word) {
  const plain = stripNiqqud(word);
  return FORBIDDEN_WORDS.some((f) => plain === f || plain.includes(f));
}

/* מחפש את טקסט ההקראה של מילה מהמאגר (אם אינה במאגר – המילה עצמה) */
function speakTextOf(word) {
  for (const s in WORD_BANK) {
    const entry = WORD_BANK[s].find((e) => e.word === word);
    if (entry) return entry.speak;
  }
  return word;
}

/* ---------------- זיהוי צלילי התנועה לפי תווי הניקוד ---------------- */

const NIQQUD = {
  SHVA: "ְ",
  HATAF: ["ֱ", "ֲ", "ֳ"],
  HIRIQ: "ִ",
  TSERE: "ֵ",
  SEGOL: "ֶ",
  PATACH: "ַ",
  KAMATZ: "ָ",
  HOLAM: ["ֹ", "ֺ"],
  KUBUTZ: "ֻ",
  DAGESH: "ּ",
  KAMATZ_KATAN: "ׇ"
};

/* מפרק מילה לאותיות, ולכל אות – רשימת סימני הניקוד שעליה */
function splitLetters(word) {
  const letters = [];
  for (const ch of word.normalize("NFC")) {
    const code = ch.codePointAt(0);
    const isMark = code >= 0x0591 && code <= 0x05C7 && ch !== "־" && ch !== "׀" && ch !== "׃" && ch !== "׆";
    if (isMark && letters.length) letters[letters.length - 1].marks.push(ch);
    else letters.push({ letter: ch, marks: [] });
  }
  return letters;
}

/* מחזיר את רשימת צלילי התנועה (A/I/O/U/E) שיש במילה, בלי כפילויות */
function getVowelSounds(word) {
  const sounds = new Set();
  for (const { letter, marks } of splitLetters(word)) {
    const has = (m) => marks.includes(m);
    if (has(NIQQUD.KAMATZ) || has(NIQQUD.PATACH)) sounds.add("A");
    if (has(NIQQUD.HIRIQ)) sounds.add("I");
    if (NIQQUD.HOLAM.some(has)) sounds.add("O");
    if (has(NIQQUD.KUBUTZ)) sounds.add("U");
    if (has(NIQQUD.TSERE) || has(NIQQUD.SEGOL)) sounds.add("E");
    // שׁוּרוּק: ו עם דגש ובלי שום תנועה אחרת עליה
    const vowelMarks = marks.filter((m) => m >= "ְ" && m <= "ֻ" || m === NIQQUD.KAMATZ_KATAN);
    if (letter === "ו" && has(NIQQUD.DAGESH) && vowelMarks.length === 0) sounds.add("U");
  }
  return [...sounds];
}

/* בודק אם במילה יש סימן אסור במאגר: שווא, חטף, קמץ קטן או פתח גנובה.
   מחזיר תיאור הבעיה, או null אם הכול תקין. */
function findForbiddenMark(word) {
  if (word.includes(NIQQUD.SHVA)) return "שווא";
  if (NIQQUD.HATAF.some((m) => word.includes(m))) return "חטף";
  if (word.includes(NIQQUD.KAMATZ_KATAN)) return "קמץ קטן";
  // פתח גנובה: פתח תחת ח/ע/הּ בסוף המילה, אחרי תנועה שאינה אָה
  const letters = splitLetters(word);
  const last = letters[letters.length - 1];
  if (last && "חעה".includes(last.letter) && last.marks.includes(NIQQUD.PATACH)) {
    const before = getVowelSounds(letters.slice(0, -1).map((l) => l.letter + l.marks.join("")).join(""));
    if (before.some((s) => s !== "A")) return "פתח גנובה";
  }
  return null;
}

/* מחזיר את שמות סימני הניקוד שמופיעים בפועל במילה (למשובים) */
function getSignKeysInWord(word) {
  const keys = [];
  const add = (k) => { if (!keys.includes(k)) keys.push(k); };
  for (const { letter, marks } of splitLetters(word)) {
    if (marks.includes(NIQQUD.KAMATZ)) add("kamatz");
    if (marks.includes(NIQQUD.PATACH)) add("patach");
    if (marks.includes(NIQQUD.HIRIQ)) add("hiriq");
    if (NIQQUD.HOLAM.some((m) => marks.includes(m))) add(letter === "ו" ? "holamMale" : "holam");
    if (marks.includes(NIQQUD.KUBUTZ)) add("kubutz");
    if (letter === "ו" && marks.includes(NIQQUD.DAGESH) && !marks.some((m) => m >= "ְ" && m <= "ֻ")) add("shuruk");
    if (marks.includes(NIQQUD.TSERE)) add("tsere");
    if (marks.includes(NIQQUD.SEGOL)) add("segol");
  }
  return keys;
}
