/* =========================================================
   משפחת המרובעים – הגדרות הצורות ומאגרי השאלות
   זהו "מקור האמת" היחיד: כל משחק, תשובה ומשוב נגזרים מכאן.
   ========================================================= */

/* ---------- סוגי המרובעים (שם, צורת "ל..." , מין דקדוקי וצבעים) ---------- */
const SHAPE_TYPES = [
  { id: "square",         name: "ריבוע",            to: "לריבוע",            gender: "m", fill: "#ffd6e8", stroke: "#d95c94" },
  { id: "rectangle",      name: "מלבן",             to: "למלבן",             gender: "m", fill: "#d3ecff", stroke: "#4a8fd0" },
  { id: "rhombus",        name: "מעוין",            to: "למעוין",            gender: "m", fill: "#e2d4ff", stroke: "#7d5fd6" },
  { id: "parallelogram",  name: "מקבילית",          to: "למקבילית",          gender: "f", fill: "#c8f2d6", stroke: "#3c9f63" },
  { id: "trapezoid",      name: "טרפז",             to: "לטרפז",             gender: "m", fill: "#fff0a8", stroke: "#c99a12" },
  { id: "isoTrapezoid",   name: "טרפז שווה שוקיים", to: "לטרפז שווה שוקיים", gender: "m", fill: "#ffdcc6", stroke: "#d97a45" },
  { id: "rightTrapezoid", name: "טרפז ישר זווית",   to: "לטרפז ישר זווית",   gender: "m", fill: "#e7f5b3", stroke: "#7f9e22" },
  { id: "kite",           name: "דלתון",            to: "לדלתון",            gender: "m", fill: "#c4eef2", stroke: "#2a9aa3" },
  { id: "general",        name: "מרובע כללי",       to: "למרובע כללי",       gender: "m", fill: "#e6e2f0", stroke: "#857ca6" },
];

/* ---------- התכונות ----------
   text   – הניסוח המדויק שמוצג במשחק
   has    – משפט אחרי "ל<צורה>" כשיש לה את התכונה
   hasNot – משפט כשאין לה (במקרים מסוימים script.js בוחר ניסוח מדויק יותר)
   topic  – sides / angles / parallel / diagonals (לרמזים ולהסברים)          */
const PROPERTIES = {
  A: { text: "כל הצלעות שוות",                    has: "כל הצלעות שוות",                    hasNot: "לא כל הצלעות שוות",                 topic: "sides" },
  B: { text: "כל זוג צלעות נגדיות שוות",          has: "כל זוג צלעות נגדיות שוות",          hasNot: "לא כל זוג צלעות נגדיות שוות",       topic: "sides" },
  C: { text: "כל הזוויות ישרות",                  has: "כל הזוויות ישרות",                  hasNot: "לא כל הזוויות ישרות",               topic: "angles" },
  D: { text: "יש לפחות זווית ישרה אחת",           has: "יש לפחות זווית ישרה אחת",           hasNot: "אין אף זווית ישרה",                 topic: "angles" },
  E: { text: "שני זוגות של צלעות מקבילות",        has: "יש שני זוגות של צלעות מקבילות",     hasNot: "אין שני זוגות של צלעות מקבילות",    topic: "parallel" },
  F: { text: "זוג אחד בדיוק של צלעות מקבילות",    has: "יש זוג אחד בדיוק של צלעות מקבילות", hasNot: "אין זוג אחד בדיוק של צלעות מקבילות", topic: "parallel" },
  G: { text: "האלכסונים מאונכים זה לזה",          has: "האלכסונים מאונכים זה לזה",          hasNot: "האלכסונים לא מאונכים זה לזה",       topic: "diagonals" },
  H: { text: "האלכסונים שווים באורכם",            has: "האלכסונים שווים באורכם",            hasNot: "האלכסונים לא שווים באורכם",         topic: "diagonals" },
  I: { text: "שני זוגות של צלעות סמוכות שוות",    has: "יש שני זוגות של צלעות סמוכות שוות", hasNot: "אין שני זוגות של צלעות סמוכות שוות", topic: "sides" },
  J: { text: "אין אף זווית ישרה",                 has: "אין אף זווית ישרה",                 hasNot: "יש זווית ישרה",                     topic: "angles" },
  K: { text: "אין אף זוג של צלעות מקבילות",       has: "אין אף זוג של צלעות מקבילות",       hasNot: "יש צלעות מקבילות",                  topic: "parallel" },
};
const PROPERTY_IDS = Object.keys(PROPERTIES);
const DIAGONAL_PROPS = ["G", "H"];

/* ---------- טבלת התכונות (Y = יש, N = אין) – בסדר A..K ---------- */
const TABLE_ROWS = {
  //                A B C D E F G H I J K
  square:         "Y Y Y Y Y N Y Y Y N N",
  rectangle:      "N Y Y Y Y N N Y N N N",
  rhombus:        "Y Y N N Y N Y N Y Y N",
  parallelogram:  "N Y N N Y N N N N Y N",
  trapezoid:      "N N N N N Y N N N Y N",
  isoTrapezoid:   "N N N N N Y N Y N Y N",
  rightTrapezoid: "N N N Y N Y N N N N N",
  kite:           "N N N N N N Y N Y Y Y",
  general:        "N N N N N N N N N Y Y",
};
const PROPERTY_TABLE = {};
for (const [shape, row] of Object.entries(TABLE_ROWS)) {
  const cells = row.split(" ");
  PROPERTY_TABLE[shape] = {};
  PROPERTY_IDS.forEach((p, i) => { PROPERTY_TABLE[shape][p] = cells[i] === "Y"; });
}

/* ---------- יחסי משפחה (הגדרות "מכילות") ----------
   X הוא גם Y אם יש ל-X את כל התכונות שמגדירות את Y.
   משמשים רק בטענות של "נכון או לא נכון".                              */
const FAMILY_DEFS = {
  square:        ["A", "C"], // ריבוע = כל הצלעות שוות וכל הזוויות ישרות
  rectangle:     ["C"],      // מלבן = כל הזוויות ישרות
  rhombus:       ["A"],      // מעוין = כל הצלעות שוות
  parallelogram: ["E"],      // מקבילית = שני זוגות של צלעות מקבילות
};

/* נושאים שבהם ספרי הלימוד חלוקים – אסור לשאול עליהם */
const CONTROVERSIAL = [
  { subjects: ["square", "rectangle", "rhombus", "parallelogram"], claims: ["trapezoid", "isoTrapezoid", "rightTrapezoid"] }, // מקבילית = טרפז?
  { subjects: ["square", "rhombus"], claims: ["kite"] },                                                                    // מעוין = דלתון?
];

/* גרירות גיאומטריות אמיתיות – כדי לא לתת שני רמזים שאחד מהם מיותר */
const IMPLIES = {
  A: ["B", "E", "G", "I"],
  C: ["B", "D", "E", "H"],
  B: ["E"],
  E: ["B"],
  I: ["G"],
};

/* תכונות מפתח לכל סוג (לכרטיס התזכורת ולהסברים). הבדיקה העצמית מוודאת שכולן Y בטבלה. */
const KEY_PROPS = {
  square:         ["A", "C"],
  rectangle:      ["C", "B"],
  rhombus:        ["A", "E"],
  parallelogram:  ["E", "B"],
  trapezoid:      ["F"],
  isoTrapezoid:   ["F", "H"],
  rightTrapezoid: ["F", "D"],
  kite:           ["I", "K"],
  general:        ["K", "J"],
};
/* הצורות בכרטיס התזכורת שבמסך הסיכום */
const REMINDER_SHAPES = ["square", "rectangle", "rhombus", "parallelogram", "trapezoid", "kite"];
const REMINDER_NOTES = {
  trapezoid: "יש גם טרפז שווה שוקיים וטרפז ישר זווית",
};

/* =========================================================
   שרטוטים: לכל סוג כמה גרסאות (פרופורציות, גדלים וסיבובים שונים).
   הקודקודים בסדר עם כיוון השעון; צלע i היא מקודקוד i לקודקוד i+1.
   marks: ticks  – [מספר קווים, [צלעות]]
          right  – קודקודים עם זווית ישרה
          par    – [מספר חיצים, [זוג צלעות מקבילות]]
   ========================================================= */

const MARKS = {
  square:     { ticks: [[1, [0, 1, 2, 3]]],      right: [0, 1, 2, 3], par: [[1, [0, 2]], [2, [1, 3]]] },
  rectangle:  { ticks: [[1, [0, 2]], [2, [1, 3]]], right: [0, 1, 2, 3], par: [[1, [0, 2]], [2, [1, 3]]] },
  rhombus:    { ticks: [[1, [0, 1, 2, 3]]],      right: [],           par: [[1, [0, 2]], [2, [1, 3]]] },
  parallelo:  { ticks: [[1, [0, 2]], [2, [1, 3]]], right: [],           par: [[1, [0, 2]], [2, [1, 3]]] },
  trapezoid:  { ticks: [],                        right: [],           par: [[1, [0, 2]]] },
  isoTrap:    { ticks: [[1, [1, 3]]],             right: [],           par: [[1, [0, 2]]] },
  rightTrapL: { ticks: [],                        right: [0, 3],       par: [[1, [0, 2]]] },
  rightTrapR: { ticks: [],                        right: [1, 2],       par: [[1, [0, 2]]] },
  kite:       { ticks: [[1, [0, 3]], [2, [1, 2]]], right: [],           par: [] },
  none:       { ticks: [],                        right: [],           par: [] },
};

/* בוני נקודות */
function rhombusPts(deg) {
  const r = (deg * Math.PI) / 180;
  return [[0, 0], [1, 0], [1 + Math.cos(r), Math.sin(r)], [Math.cos(r), Math.sin(r)]];
}
function parallelogramPts(a, b, deg) {
  const r = (deg * Math.PI) / 180;
  const dx = b * Math.cos(r), dy = b * Math.sin(r);
  return [[0, 0], [a, 0], [a + dx, dy], [dx, dy]];
}
function kitePts(w, top, bottom) {
  return [[0, -top], [w, 0], [0, bottom], [-w, 0]];
}

/* גרסה: נקודות בסיס, סיבוב (מעלות), גודל יחסי (0–1), סימונים */
function ver(pts, rot, size, marks) {
  return { pts, rot, size, marks };
}

const SHAPE_VERSIONS = {
  square: [
    ver([[0, 0], [1, 0], [1, 1], [0, 1]], 0, 0.8, MARKS.square),
    ver([[0, 0], [1, 0], [1, 1], [0, 1]], 45, 1, MARKS.square),   // ריבוע "עומד על הפינה"
    ver([[0, 0], [1, 0], [1, 1], [0, 1]], 18, 0.85, MARKS.square),
    ver([[0, 0], [1, 0], [1, 1], [0, 1]], -30, 0.72, MARKS.square),
  ],
  rectangle: [
    ver([[0, 0], [1.8, 0], [1.8, 1], [0, 1]], 0, 1, MARKS.rectangle),
    ver([[0, 0], [1, 0], [1, 2], [0, 2]], 0, 0.92, MARKS.rectangle),     // מלבן עומד
    ver([[0, 0], [2.2, 0], [2.2, 1], [0, 1]], 25, 1, MARKS.rectangle),
    ver([[0, 0], [1.7, 0], [1.7, 1], [0, 1]], -60, 0.85, MARKS.rectangle),
  ],
  rhombus: [
    ver(kitePts(1, 0.6, 0.6), 0, 1, MARKS.rhombus),       // מעוין שוכב
    ver(kitePts(0.55, 1, 1), 0, 0.95, MARKS.rhombus),     // מעוין גבוה
    ver(rhombusPts(60), 0, 0.92, MARKS.rhombus),          // מעוין "נוטה"
    ver(rhombusPts(55), 30, 0.88, MARKS.rhombus),
  ],
  parallelogram: [
    ver(parallelogramPts(1.6, 1, 60), 0, 1, MARKS.parallelo),
    ver(parallelogramPts(1.5, 0.9, 120), 0, 0.92, MARKS.parallelo),  // נוטה לצד השני
    ver(parallelogramPts(1, 1.7, 65), 0, 0.95, MARKS.parallelo),     // מקבילית גבוהה
    ver(parallelogramPts(1.8, 1, 58), 200, 0.88, MARKS.parallelo),   // כמעט הפוכה
  ],
  trapezoid: [
    ver([[0.45, 0], [1.35, 0], [2.2, 1], [0, 1]], 0, 1, MARKS.trapezoid),
    ver([[0.45, 0], [1.35, 0], [2.2, 1], [0, 1]], 180, 0.9, MARKS.trapezoid), // הפוך
    ver([[-0.4, 0], [1, 0], [1.8, 1], [0, 1]], 0, 0.95, MARKS.trapezoid),
    ver([[-0.4, 0], [1, 0], [1.8, 1], [0, 1]], -90, 0.85, MARKS.trapezoid),  // הבסיסים עומדים
  ],
  isoTrapezoid: [
    ver([[0.6, 0], [1.4, 0], [2, 1.1], [0, 1.1]], 0, 0.95, MARKS.isoTrap),
    ver([[0.6, 0], [1.4, 0], [2, 1.1], [0, 1.1]], 180, 0.85, MARKS.isoTrap), // הפוך
    ver([[0.7, 0], [1.9, 0], [2.6, 0.8], [0, 0.8]], 0, 1, MARKS.isoTrap),
    ver([[0.6, 0], [1.4, 0], [2, 1.1], [0, 1.1]], 90, 0.85, MARKS.isoTrap),
  ],
  rightTrapezoid: [
    ver([[0, 0], [1, 0], [2, 1.15], [0, 1.15]], 0, 1, MARKS.rightTrapL),
    ver([[0.9, 0], [1.9, 0], [1.9, 0.85], [0, 0.85]], 0, 0.95, MARKS.rightTrapR),
    ver([[0, 0], [1, 0], [2, 1.15], [0, 1.15]], 180, 0.85, MARKS.rightTrapL),
    ver([[0.9, 0], [1.9, 0], [1.9, 0.85], [0, 0.85]], 90, 0.85, MARKS.rightTrapR),
  ],
  kite: [
    ver(kitePts(1, 1.3, 2), 0, 1, MARKS.kite),
    ver(kitePts(1, 1.5, 2.2), 180, 0.95, MARKS.kite),   // הפוך
    ver(kitePts(1, 1.3, 2), 90, 0.9, MARKS.kite),       // שוכב
    ver(kitePts(1, 1.5, 2.2), -35, 0.9, MARKS.kite),
  ],
  general: [
    ver([[0.6, 0], [1.9, 0.3], [2.1, 0.9], [0, 0.95]], 0, 1, MARKS.none),
    ver([[0.05, 0], [1.15, 0.65], [1.45, 1.35], [0, 0.9]], 0, 0.95, MARKS.none),
    ver([[0.75, 0], [1.2, 0.5], [1.25, 1.6], [0, 1.3]], 20, 0.9, MARKS.none),
    ver([[0.6, 0], [1.9, 0.3], [2.1, 0.9], [0, 0.95]], 160, 0.9, MARKS.none),
  ],
};

/* =========================================================
   משחק 1 – בלש המרובעים: מאגר צירופי רמזים כתובים ביד
   (בנוסף נוצרים צירופים אוטומטית מהטבלה; כל צירוף נבדק בבדיקה העצמית)
   ========================================================= */
const GAME1_BANK = [
  { target: "square",         clues: ["A", "C"] },
  { target: "square",         clues: ["A", "D"] },
  { target: "square",         clues: ["D", "I"] },
  { target: "square",         clues: ["C", "I"] },
  { target: "square",         clues: ["C", "G"] },
  { target: "square",         clues: ["A", "H"] },
  { target: "rectangle",      clues: ["D", "E"] },
  { target: "rectangle",      clues: ["B", "D"] },
  { target: "rectangle",      clues: ["E", "H"] },
  { target: "rectangle",      clues: ["B", "H"] },
  { target: "rectangle",      clues: ["D", "E", "H"] },
  { target: "rhombus",        clues: ["A", "J"] },
  { target: "rhombus",        clues: ["I", "E", "J"] },
  { target: "rhombus",        clues: ["B", "I", "J"] },
  { target: "rhombus",        clues: ["G", "E", "J"] },
  { target: "parallelogram",  clues: ["E", "J"] },
  { target: "parallelogram",  clues: ["B", "J"] },
  { target: "trapezoid",      clues: ["F", "J"] },
  { target: "isoTrapezoid",   clues: ["F", "H"] },
  { target: "isoTrapezoid",   clues: ["H", "J"] },
  { target: "isoTrapezoid",   clues: ["F", "H", "J"] },
  { target: "rightTrapezoid", clues: ["D", "F"] },
  { target: "kite",           clues: ["I", "K"] },
  { target: "kite",           clues: ["I", "J"] },
  { target: "kite",           clues: ["G", "K"] },
  { target: "kite",           clues: ["G", "J"] },
  { target: "general",        clues: ["J", "K"] },
];

/* =========================================================
   משחק 3 – נכון או לא נכון: מאגר הטענות
   kind: drawn    – על הצורה המשורטטת (השם מוצג)
         identity – "הצורה הזו היא..." (השם מוסתר)
         type     – על סוג צורה
         family   – יחסי משפחה
   answer – התשובה שנכתבה ביד; הבדיקה העצמית משווה אותה לטבלה
   version – (לא חובה) איזו גרסת שרטוט להציג
   ========================================================= */
const GAME3_STATEMENTS = [
  // ---- על הצורה המשורטטת ----
  { id: "d1",  kind: "drawn", shape: "square",         prop: "C", answer: true,  text: "לצורה הזו יש 4 זוויות ישרות" },
  { id: "d2",  kind: "drawn", shape: "rhombus",        prop: "C", answer: false, text: "לצורה הזו יש 4 זוויות ישרות" },
  { id: "d3",  kind: "drawn", shape: "rhombus",        prop: "A", answer: true,  text: "לצורה הזו כל הצלעות שוות" },
  { id: "d4",  kind: "drawn", shape: "rectangle",      prop: "A", answer: false, text: "לצורה הזו כל הצלעות שוות" },
  { id: "d5",  kind: "drawn", shape: "parallelogram",  prop: "E", answer: true,  text: "לצורה הזו יש שני זוגות של צלעות מקבילות" },
  { id: "d6",  kind: "drawn", shape: "trapezoid",      prop: "E", answer: false, text: "לצורה הזו יש שני זוגות של צלעות מקבילות" },
  { id: "d7",  kind: "drawn", shape: "trapezoid",      prop: "F", answer: true,  text: "לצורה הזו יש זוג אחד בדיוק של צלעות מקבילות" },
  { id: "d8",  kind: "drawn", shape: "rightTrapezoid", prop: "D", answer: true,  text: "לצורה הזו יש לפחות זווית ישרה אחת" },
  { id: "d9",  kind: "drawn", shape: "kite",           prop: "K", answer: true,  text: "לצורה הזו אין אף זוג של צלעות מקבילות" },
  { id: "d10", kind: "drawn", shape: "kite",           prop: "A", answer: false, text: "לצורה הזו כל הצלעות שוות" },
  { id: "d11", kind: "drawn", shape: "general",        prop: "J", answer: true,  text: "לצורה הזו אין אף זווית ישרה" },
  { id: "d12", kind: "drawn", shape: "rectangle",      prop: "B", answer: true,  text: "לצורה הזו כל זוג צלעות נגדיות שוות" },
  { id: "d13", kind: "drawn", shape: "parallelogram",  prop: "C", answer: false, text: "לצורה הזו כל הזוויות ישרות" },
  { id: "d14", kind: "drawn", shape: "isoTrapezoid",   prop: "B", answer: false, text: "לצורה הזו כל זוג צלעות נגדיות שוות" },
  { id: "d15", kind: "drawn", shape: "rhombus",        prop: "G", answer: true,  text: "האלכסונים של הצורה הזו מאונכים זה לזה" },
  { id: "d16", kind: "drawn", shape: "rectangle",      prop: "G", answer: false, text: "האלכסונים של הצורה הזו מאונכים זה לזה" },
  { id: "d17", kind: "drawn", shape: "isoTrapezoid",   prop: "H", answer: true,  text: "האלכסונים של הצורה הזו שווים באורכם" },
  { id: "d18", kind: "drawn", shape: "rightTrapezoid", prop: "C", answer: false, text: "לצורה הזו כל הזוויות ישרות" },
  { id: "d19", kind: "drawn", shape: "kite",           prop: "I", answer: true,  text: "לצורה הזו יש שני זוגות של צלעות סמוכות שוות" },
  { id: "d20", kind: "drawn", shape: "square",         prop: "J", answer: false, text: "לצורה הזו אין אף זווית ישרה", version: 1 },

  // ---- זיהוי הצורה (השם מוסתר) ----
  { id: "i1",  kind: "identity", shape: "parallelogram",  claim: "parallelogram",  answer: true,  text: "הצורה הזו היא מקבילית" },
  { id: "i2",  kind: "identity", shape: "parallelogram",  claim: "rectangle",      answer: false, text: "הצורה הזו היא מלבן" },
  { id: "i3",  kind: "identity", shape: "rhombus",        claim: "square",         answer: false, text: "הצורה הזו היא ריבוע" },
  { id: "i4",  kind: "identity", shape: "kite",           claim: "kite",           answer: true,  text: "הצורה הזו היא דלתון" },
  { id: "i5",  kind: "identity", shape: "isoTrapezoid",   claim: "isoTrapezoid",   answer: true,  text: "הצורה הזו היא טרפז שווה שוקיים" },
  { id: "i6",  kind: "identity", shape: "rightTrapezoid", claim: "rectangle",      answer: false, text: "הצורה הזו היא מלבן" },
  { id: "i7",  kind: "identity", shape: "square",         claim: "square",         answer: true,  text: "הצורה הזו היא ריבוע", version: 1 },
  { id: "i8",  kind: "identity", shape: "trapezoid",      claim: "parallelogram",  answer: false, text: "הצורה הזו היא מקבילית" },
  { id: "i9",  kind: "identity", shape: "general",        claim: "kite",           answer: false, text: "הצורה הזו היא דלתון" },
  { id: "i10", kind: "identity", shape: "rectangle",      claim: "rectangle",      answer: true,  text: "הצורה הזו היא מלבן", version: 1 },

  // ---- על סוג צורה ----
  { id: "t1",  kind: "type", shape: "rectangle",      prop: "A", answer: false, text: "למלבן כל הצלעות שוות" },
  { id: "t2",  kind: "type", shape: "square",         prop: "A", answer: true,  text: "לריבוע כל הצלעות שוות" },
  { id: "t3",  kind: "type", shape: "rhombus",        prop: "J", answer: true,  text: "למעוין אין אף זווית ישרה" },
  { id: "t4",  kind: "type", shape: "parallelogram",  prop: "B", answer: true,  text: "במקבילית כל זוג צלעות נגדיות שוות" },
  { id: "t5",  kind: "type", shape: "trapezoid",      prop: "E", answer: false, text: "לטרפז יש שני זוגות של צלעות מקבילות" },
  { id: "t6",  kind: "type", shape: "kite",           prop: "E", answer: false, text: "לדלתון יש שני זוגות של צלעות מקבילות" },
  { id: "t7",  kind: "type", shape: "rightTrapezoid", prop: "D", answer: true,  text: "לטרפז ישר זווית יש לפחות זווית ישרה אחת" },
  { id: "t8",  kind: "type", shape: "rectangle",      prop: "C", answer: true,  text: "למלבן כל הזוויות ישרות" },
  { id: "t9",  kind: "type", shape: "general",        prop: "A", answer: false, text: "למרובע כללי כל הצלעות שוות" },
  { id: "t10", kind: "type", shape: "isoTrapezoid",   prop: "J", answer: true,  text: "לטרפז שווה שוקיים אין אף זווית ישרה" },
  { id: "t11", kind: "type", shape: "square",         prop: "F", answer: false, text: "לריבוע יש זוג אחד בדיוק של צלעות מקבילות" },
  { id: "t12", kind: "type", shape: "kite",           prop: "G", answer: true,  text: "האלכסונים של הדלתון מאונכים זה לזה" },
  { id: "t13", kind: "type", shape: "parallelogram",  prop: "H", answer: false, text: "האלכסונים של המקבילית שווים באורכם" },
  { id: "t14", kind: "type", shape: "rhombus",        prop: "I", answer: true,  text: "למעוין יש שני זוגות של צלעות סמוכות שוות" },
  { id: "t15", kind: "type", shape: "trapezoid",      prop: "K", answer: false, text: "לטרפז אין אף זוג של צלעות מקבילות" },

  // ---- יחסי משפחה ----
  { id: "f1",  kind: "family", shape: "square",        claim: "rectangle",     answer: true,  text: "כל ריבוע הוא גם מלבן" },
  { id: "f2",  kind: "family", shape: "square",        claim: "rhombus",       answer: true,  text: "כל ריבוע הוא גם מעוין" },
  { id: "f3",  kind: "family", shape: "rectangle",     claim: "square",        answer: false, text: "כל מלבן הוא ריבוע" },
  { id: "f4",  kind: "family", shape: "rhombus",       claim: "parallelogram", answer: true,  text: "מעוין הוא סוג של מקבילית" },
  { id: "f5",  kind: "family", shape: "rhombus",       claim: "square",        answer: false, text: "כל מעוין הוא ריבוע" },
  { id: "f6",  kind: "family", shape: "rectangle",     claim: "parallelogram", answer: true,  text: "כל מלבן הוא גם מקבילית" },
  { id: "f7",  kind: "family", shape: "parallelogram", claim: "rectangle",     answer: false, text: "כל מקבילית היא מלבן" },
  { id: "f8",  kind: "family", shape: "parallelogram", claim: "rhombus",       answer: false, text: "כל מקבילית היא מעוין" },
  { id: "f9",  kind: "family", shape: "square",        claim: "parallelogram", answer: true,  text: "ריבוע הוא סוג של מקבילית" },
  { id: "f10", kind: "family", shape: "rectangle",     claim: "rhombus",       answer: false, text: "כל מלבן הוא גם מעוין" },
  { id: "f11", kind: "family", shape: "rhombus",       claim: "rectangle",     answer: false, text: "כל מעוין הוא גם מלבן" },
  { id: "f12", kind: "family", shape: "parallelogram", claim: "square",        answer: false, text: "כל מקבילית היא ריבוע" },
];

/* =========================================================
   טיפים לכפתור הרמז
   ========================================================= */
const TOPIC_TIPS = {
  sides:     "חפשו בשרטוט: קווים קטנים על הצלעות = צלעות שוות. אותו מספר קווים = אותו אורך 📏",
  angles:    "ריבוע קטן בפינה = זווית ישרה. ספרו כמה ריבועים קטנים יש בשרטוט 📐",
  parallel:  "חיצים על הצלעות = צלעות מקבילות. אותו מספר חיצים = זוג צלעות מקבילות ➡️",
  diagonals: "אלכסון מחבר שתי פינות נגדיות. מאונכים = נפגשים בזווית ישרה, כמו הסימן + ✏️",
};
const GENERAL_TIPS = [
  "חפשו בשרטוט: קווים קטנים על הצלעות = צלעות שוות 📏",
  "ריבוע קטן בפינה = זווית ישרה 📐",
  "חיצים על הצלעות = צלעות מקבילות ➡️",
];
const GAME1_TIP = "התחילו מהרמז הראשון ופסלו צורות שלא מתאימות לו 🔍";
const FAMILY_TIP = "ריבוע: כל הצלעות שוות וכל הזוויות ישרות. מלבן: כל הזוויות ישרות. מעוין: כל הצלעות שוות. מקבילית: שני זוגות של צלעות מקבילות. בדקו אם לצורה הראשונה יש את מה שצריך כדי להיות השנייה 👪";
