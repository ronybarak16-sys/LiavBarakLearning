/* =========================================================
   גלגל הניקוד – לוגיקת המשחק
   ========================================================= */
"use strict";

/* ---------------- קבועים ---------------- */

const TOTAL_ROUNDS = 10;
const OPTION_COUNT = 4;
const WRONG_LIMIT = 3;            // אחרי 3 טעויות – מדגישים את התשובה הנכונה
const SEGMENT_COUNT = 12;
const SEGMENT_ANGLE = 360 / SEGMENT_COUNT;
const LANDING_MARGIN = 6;         // החץ נעצר לפחות 6° מגבול בין פלחים

const CATEGORY_ORDER = ["a", "i", "o", "u", "e", "shva"];
const WHEEL_ORDER = CATEGORY_ORDER.concat(CATEGORY_ORDER); // 12 פלחים לסירוגין

/* פרטי כל קטגוריית ניקוד */
const CATEGORIES = {
  a: {
    title: "קָמָץ / פַּתָּח", signs: "מָ / מַ",
    wheelLines: ["קָמָץ", "פַּתָּח"],
    name: "קמץ / פתח", ask: "קמץ או פתח",
    shape: "קמץ – קו קטן ונקודה מתחת לאות, פתח – קו קטן מתחת לאות",
    sound: "אַ", example: "מָ", color: "#ffd3df", edge: "#f1a3ba"
  },
  i: {
    title: "חִירִיק", signs: "מִ",
    wheelLines: ["חִירִיק"],
    name: "חיריק", ask: "חיריק",
    shape: "נקודה מתחת לאות",
    sound: "אִי", example: "מִ", color: "#fff1a8", edge: "#e8cf5f"
  },
  o: {
    title: "חוֹלָם", signs: "מֹ",
    wheelLines: ["חוֹלָם"],
    name: "חולם", ask: "חולם",
    shape: "נקודה למעלה, משמאל לאות (או מעל ו – וֹ)",
    sound: "אוֹ", example: "מֹ", color: "#ccf2d4", edge: "#7fcf92"
  },
  u: {
    title: "שׁוּרוּק / קֻבּוּץ", signs: "מוּ / מֻ",
    wheelLines: ["שׁוּרוּק", "קֻבּוּץ"],
    name: "שורוק / קובוץ", ask: "שורוק או קובוץ",
    shape: "שורוק – ו עם נקודה באמצע (וּ), קובוץ – שלוש נקודות באלכסון מתחת לאות",
    sound: "אוּ", example: "מוּ", color: "#d2e9ff", edge: "#88bdf0"
  },
  e: {
    title: "צֵירֵה / סֶגּוֹל", signs: "מֵ / מֶ",
    wheelLines: ["צֵירֵה", "סֶגּוֹל"],
    name: "צירה / סגול", ask: "צירה או סגול",
    shape: "צירה – שתי נקודות זו ליד זו מתחת לאות, סגול – שלוש נקודות במשולש מתחת לאות",
    sound: "אֶ", example: "מֶ", color: "#e7dcff", edge: "#b59ff0"
  },
  shva: {
    title: "שְׁוָא", signs: "מְ",
    wheelLines: ["שְׁוָא"],
    name: "שווא", ask: "שווא",
    shape: "שתי נקודות זו מעל זו מתחת לאות",
    sound: "קצר ומהיר", example: "מְ", color: "#ffdcc4", edge: "#f0aa7c"
  }
};

/* ---------------- ניתוח ניקוד (Unicode) ---------------- */

const MARK = {
  SHVA: 0x05B0, HATAF_SEGOL: 0x05B1, HATAF_PATAH: 0x05B2, HATAF_QAMATS: 0x05B3,
  HIRIQ: 0x05B4, TSERE: 0x05B5, SEGOL: 0x05B6, PATAH: 0x05B7, QAMATS: 0x05B8,
  HOLAM: 0x05B9, HOLAM_HASER_VAV: 0x05BA, QUBUTS: 0x05BB, DAGESH: 0x05BC,
  SHIN_DOT: 0x05C1, SIN_DOT: 0x05C2, QAMATS_QATAN: 0x05C7
};
const VOWEL_MARKS = [0x05B0, 0x05B1, 0x05B2, 0x05B3, 0x05B4, 0x05B5, 0x05B6,
  0x05B7, 0x05B8, 0x05B9, 0x05BA, 0x05BB, 0x05C7];

const isHebrewLetter = (cp) => cp >= 0x05D0 && cp <= 0x05EA;
const isNiqqudMark = (cp) => cp >= 0x0591 && cp <= 0x05C7 && cp !== 0x05BE && cp !== 0x05C0 && cp !== 0x05C3 && cp !== 0x05C6;

/* מפרק מילה ל"אשכולות": אות + הסימנים שעליה */
function splitClusters(word) {
  const clusters = [];
  for (const ch of word) {
    const cp = ch.codePointAt(0);
    if (isHebrewLetter(cp)) {
      clusters.push({ letter: ch, marks: new Set() });
    } else if (isNiqqudMark(cp) && clusters.length) {
      clusters[clusters.length - 1].marks.add(cp);
    }
  }
  return clusters;
}

function clusterHasVowel(cluster) {
  return VOWEL_MARKS.some((m) => cluster.marks.has(m));
}

/* שורוק: ו עם דגש ובלי סימן תנועה אחר */
function isShuruk(cluster) {
  return cluster.letter === "ו" && cluster.marks.has(MARK.DAGESH) && !clusterHasVowel(cluster);
}

/* מחשב את קטגוריות התנועה של מילה מתוך תווי הניקוד עצמם */
function getVowelCategories(word) {
  const cats = new Set();
  for (const c of splitClusters(word)) {
    const m = c.marks;
    if (m.has(MARK.QAMATS) || m.has(MARK.PATAH) || m.has(MARK.HATAF_PATAH)) cats.add("a");
    if (m.has(MARK.HIRIQ)) cats.add("i");
    if (m.has(MARK.HOLAM) || m.has(MARK.HOLAM_HASER_VAV) || m.has(MARK.HATAF_QAMATS) || m.has(MARK.QAMATS_QATAN)) cats.add("o");
    if (m.has(MARK.QUBUTS) || isShuruk(c)) cats.add("u");
    if (m.has(MARK.TSERE) || m.has(MARK.SEGOL) || m.has(MARK.HATAF_SEGOL)) cats.add("e");
    // חטף = שווא + תנועה, לכן נחשב גם כשווא (זהירות: לא יופיע כמסיח בסיבוב שווא)
    if (m.has(MARK.SHVA) || m.has(MARK.HATAF_PATAH) || m.has(MARK.HATAF_SEGOL) || m.has(MARK.HATAF_QAMATS)) cats.add("shva");
  }
  return cats;
}

/* מוצא בעיות שאסורות במילה "טהורה": שווא, חטף, קמץ קטן, פתח גנובה */
function getNiqqudIssues(word) {
  const issues = [];
  const cl = splitClusters(word);
  const has = (cp) => cl.some((c) => c.marks.has(cp));
  if (has(MARK.SHVA)) issues.push("שווא");
  if (has(MARK.HATAF_PATAH) || has(MARK.HATAF_SEGOL) || has(MARK.HATAF_QAMATS)) issues.push("חטף");
  // קמץ קטן: תו מפורש, או קמץ לפני שווא/חטף-קמץ
  const katan = has(MARK.QAMATS_QATAN) || cl.some((c, i) =>
    c.marks.has(MARK.QAMATS) && cl[i + 1] &&
    (cl[i + 1].marks.has(MARK.SHVA) || cl[i + 1].marks.has(MARK.HATAF_QAMATS)));
  if (katan) issues.push("קמץ קטן");
  // פתח גנובה: פתח על ח / ע / הּ בסוף המילה
  const last = cl[cl.length - 1];
  if (last && last.marks.has(MARK.PATAH) &&
      (last.letter === "ח" || last.letter === "ע" || (last.letter === "ה" && last.marks.has(MARK.DAGESH)))) {
    issues.push("פתח גנובה");
  }
  return issues;
}

/* שמות התנועות המדויקים שיש במילה, מתוך קטגוריה מסוימת – למשוב */
function specificVowelNames(word, cat) {
  const cl = splitClusters(word);
  const has = (cp) => cl.some((c) => c.marks.has(cp));
  const names = [];
  if (cat === "a") {
    if (has(MARK.QAMATS)) names.push("קמץ");
    if (has(MARK.PATAH)) names.push("פתח");
  } else if (cat === "u") {
    if (cl.some(isShuruk)) names.push("שורוק");
    if (has(MARK.QUBUTS)) names.push("קובוץ");
  } else if (cat === "e") {
    if (has(MARK.TSERE)) names.push("צירה");
    if (has(MARK.SEGOL)) names.push("סגול");
  }
  if (!names.length) return CATEGORIES[cat].name;
  return names.length === 2 ? `${names[0]} ו${names[1]}` : names[0];
}

/* ---------------- מאגר המילים ---------------- */

const ALL_WORDS = [];             // [{ word, cat }]
const WORD_CATEGORY = new Map();  // מילה -> הקטגוריה הידנית
const VOWEL_CACHE = new Map();    // מילה -> קטגוריות מחושבות

function prepareWordBank() {
  ALL_WORDS.length = 0;
  for (const cat of CATEGORY_ORDER) {
    for (const word of WORD_BANK[cat] || []) {
      ALL_WORDS.push({ word, cat });
      if (!WORD_CATEGORY.has(word)) WORD_CATEGORY.set(word, cat);
      VOWEL_CACHE.set(word, getVowelCategories(word));
    }
  }
}

function vowelsOf(word) {
  if (!VOWEL_CACHE.has(word)) VOWEL_CACHE.set(word, getVowelCategories(word));
  return VOWEL_CACHE.get(word);
}

/* ---------------- כלי עזר ---------------- */

const mod = (n, m) => ((n % m) + m) % m;

function shuffle(list, rand = Math.random) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function pickRandom(list, rand = Math.random) {
  return list[Math.floor(rand() * list.length)];
}

/* ---------------- בחירת מילים לסיבוב ---------------- */

/* מילה נכונה אחת מהקטגוריה + 3 מסיחים שאין בהם את הניקוד הזה כלל */
function pickRoundWords(cat, used = new Set(), rand = Math.random) {
  const own = WORD_BANK[cat].filter((w) => vowelsOf(w).has(cat));
  const freshOwn = own.filter((w) => !used.has(w));
  const correct = pickRandom(freshOwn.length ? freshOwn : own, rand);

  // מסיחים: כל מילה במאגר שאין בה את הקטגוריה הנבחרת (לפי הניקוד בפועל)
  const pool = ALL_WORDS.filter((e) => e.word !== correct && !vowelsOf(e.word).has(cat));
  const fresh = pool.filter((e) => !used.has(e.word));
  const source = fresh.length >= OPTION_COUNT - 1 ? fresh : pool;

  // מפזרים את המסיחים בין קטגוריות שונות ככל האפשר
  const byCat = {};
  for (const e of shuffle(source, rand)) (byCat[e.cat] = byCat[e.cat] || []).push(e.word);
  const distractors = [];
  const catKeys = shuffle(Object.keys(byCat), rand);
  for (const k of catKeys) {
    if (distractors.length < OPTION_COUNT - 1) distractors.push(byCat[k].shift());
  }
  for (const e of shuffle(source, rand)) {
    if (distractors.length >= OPTION_COUNT - 1) break;
    if (!distractors.includes(e.word)) distractors.push(e.word);
  }

  return { correct, options: shuffle([correct, ...distractors], rand) };
}

/* ---------------- חישובי הגלגל ---------------- */

/* בוחר פלח אקראי; אם אותה קטגוריה יצאה פעמיים ברצף – לא תצא בפעם השלישית */
function chooseSegment(recentCats, rand = Math.random) {
  let seg = Math.floor(rand() * SEGMENT_COUNT);
  const n = recentCats.length;
  if (n >= 2 && recentCats[n - 1] === recentCats[n - 2] && WHEEL_ORDER[seg] === recentCats[n - 1]) {
    const allowed = [];
    WHEEL_ORDER.forEach((c, i) => { if (c !== recentCats[n - 1]) allowed.push(i); });
    seg = pickRandom(allowed, rand);
  }
  return seg;
}

/* הזווית (על הגלגל) שנמצאת מתחת לחץ, כשהגלגל מסובב ב-rotation מעלות עם כיוון השעון */
function angleUnderPointer(rotation) {
  return mod(-rotation, 360);
}
function segmentAtPointer(rotation) {
  return Math.floor(angleUnderPointer(rotation) / SEGMENT_ANGLE) % SEGMENT_COUNT;
}
function distanceToBorder(rotation) {
  const a = mod(angleUnderPointer(rotation), SEGMENT_ANGLE);
  return Math.min(a, SEGMENT_ANGLE - a);
}

/* זווית הסיבוב הסופית: כמה סיבובים מלאים + עצירה באזור האמצעי של הפלח */
function computeTargetRotation(current, segIndex, turns, rand = Math.random) {
  const jitter = (rand() * 2 - 1) * (SEGMENT_ANGLE / 2 - LANDING_MARGIN);
  const targetAngle = segIndex * SEGMENT_ANGLE + SEGMENT_ANGLE / 2 + jitter;
  const delta = mod(mod(-targetAngle, 360) - mod(current, 360), 360);
  return current + turns * 360 + delta; // תמיד קדימה – הגלגל לא "קופץ" אחורה
}

/* =========================================================
   ממשק המשתמש (רק בדפדפן)
   ========================================================= */

const $ = (id) => document.getElementById(id);
const reducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const state = {
  round: 0,              // מספר הסיבוב הנוכחי (1..10)
  firstTry: 0,           // סיבובים שנענו נכון בניסיון הראשון
  used: new Set(),       // מילים שכבר הופיעו במשחק
  recentCats: [],
  results: [],           // [{ word, cat, firstTry }]
  rotation: 0,
  spinning: false,
  spinToken: 0,
  awaiting: false,       // מחכים לתשובה נכונה
  currentCat: null,
  correct: null,
  wrongCount: 0,
  timers: []
};

/* ---------- יצירת הגלגל (SVG) ---------- */

const SVG_NS = "http://www.w3.org/2000/svg";
const C = 200;      // מרכז
const R = 188;      // רדיוס הפלחים

function polar(r, deg) {
  const rad = (deg * Math.PI) / 180;
  return [C + r * Math.sin(rad), C - r * Math.cos(rad)];
}

function svgEl(tag, attrs, text) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const k in attrs) el.setAttribute(k, attrs[k]);
  if (text != null) el.textContent = text;
  return el;
}

/* מיקום שמות הניקוד בפלח: מרחק מהמרכז (כל שורה) וגודל גופן בסיסי.
   השם ממורכז במרכז הכובד של הטבעת שבין המרכז (r=66) לשפה (r=188), שם הפלח רחב יותר. */
const WHEEL_LABEL = {
  single: { radii: [140], size: 28 },
  double: { radii: [158, 124], size: 25 }
};
const HUB_R = 66;
const LABEL_MARGIN = 5; // מרווח מינימלי מקו הגבול של הפלח (ביחידות SVG)

/* האם שורת טקסט נמצאת כולה בתוך הפלח שלה (בדיקת ארבע פינות התיבה שלה) */
function labelFits(t) {
  const b = t.getBBox();
  const corners = [[b.x, b.y], [b.x + b.width, b.y], [b.x, b.y + b.height], [b.x + b.width, b.y + b.height]];
  return corners.every(([x, y]) => {
    const dx = x - C, dy = C - y;
    const ang = (Math.atan2(Math.abs(dx), dy) * 180) / Math.PI;
    const dist = Math.hypot(dx, dy);
    const fromBorder = dist * Math.sin(((SEGMENT_ANGLE / 2 - ang) * Math.PI) / 180); // מרחק מקו הגבול
    return fromBorder >= LABEL_MARGIN - 0.5 && dist >= HUB_R && dist <= R;
  });
}

/* מקטין שם רק אם הוא לא נכנס לפלח – כל השורות של אותו שם באותו גודל */
function fitWheelText() {
  document.querySelectorAll("#rotor .wheel-label").forEach((g) => {
    const texts = [...g.querySelectorAll("text")];
    let size = Number(g.dataset.size);
    const apply = () => texts.forEach((t) => t.setAttribute("font-size", size.toFixed(2)));
    apply();
    for (let k = 0; k < 40 && !texts.every(labelFits); k++) {
      size *= 0.97;
      apply();
    }
  });
}

/* בדיקה: כל שם נמצא כולו בתוך הפלח שלו (לא חורג לשכן, לא נכנס למרכז ולא יוצא מהשפה) */
function checkWheelLabels() {
  const problems = [];
  document.querySelectorAll("#rotor .wheel-label text").forEach((t) => {
    if (!labelFits(t)) problems.push(`השם "${t.textContent}" חורג מהפלח`);
  });
  return problems;
}

function buildWheel() {
  const svg = $("rotor"); // קבוצת ה-SVG שמסתובבת
  svg.textContent = "";
  svg.append(svgEl("circle", { cx: C, cy: C, r: 197, class: "wheel-rim" }));

  WHEEL_ORDER.forEach((cat, i) => {
    const info = CATEGORIES[cat];
    const start = i * SEGMENT_ANGLE;
    const end = start + SEGMENT_ANGLE;
    const [x0, y0] = polar(R, start);
    const [x1, y1] = polar(R, end);
    svg.append(svgEl("path", {
      d: `M${C} ${C} L${x0.toFixed(2)} ${y0.toFixed(2)} A${R} ${R} 0 0 1 ${x1.toFixed(2)} ${y1.toFixed(2)} Z`,
      fill: info.color, class: "wheel-seg", "data-cat": cat, "data-index": i
    }));

    // שם הניקוד, ממורכז בפלח (שם ארוך – בשתי שורות)
    const mid = start + SEGMENT_ANGLE / 2;
    const layout = WHEEL_LABEL[info.wheelLines.length === 1 ? "single" : "double"];
    const g = svgEl("g", { transform: `rotate(${mid} ${C} ${C})`, class: "wheel-label", "data-size": layout.size });
    info.wheelLines.forEach((line, k) => {
      const r = layout.radii[k];
      g.append(svgEl("text", { x: C, y: C - r, class: "wheel-name", "data-r": r, "font-size": layout.size }, line));
    });
    svg.append(g);
  });

  // קווי הפרדה ויתדות קטנות על השפה
  for (let i = 0; i < SEGMENT_COUNT; i++) {
    const [x, y] = polar(R, i * SEGMENT_ANGLE);
    svg.append(svgEl("line", { x1: C, y1: C, x2: x.toFixed(2), y2: y.toFixed(2), class: "wheel-line" }));
    const [px, py] = polar(193, i * SEGMENT_ANGLE);
    svg.append(svgEl("circle", { cx: px.toFixed(2), cy: py.toFixed(2), r: 4.5, class: "wheel-peg" }));
  }
  svg.append(svgEl("circle", { cx: C, cy: C, r: 66, class: "wheel-hub" }));
}

/* ---------- מעבר בין מסכים ---------- */

function showScreen(id) {
  document.querySelectorAll(".screen").forEach((s) => s.classList.toggle("active", s.id === id));
}

/* ---------- טקסט עם מילים מנוקדות ---------- */

/* בונה פסקה מחלקים: מחרוזת רגילה או { nq: "מילה" } */
function setRich(el, parts) {
  el.textContent = "";
  for (const p of parts) {
    if (typeof p === "string") el.append(document.createTextNode(p));
    else {
      const span = document.createElement("span");
      span.className = "nq";
      span.textContent = p.nq;
      el.append(span);
    }
  }
}

/* ---------- ניהול המשחק ---------- */

function clearTimers() {
  state.timers.forEach(clearTimeout);
  state.timers = [];
}

function startGame() {
  stopSpin();
  clearTimers();
  clearConfetti();
  closeHint();
  Object.assign(state, {
    round: 0, firstTry: 0, used: new Set(), recentCats: [], results: [],
    awaiting: false, currentCat: null, correct: null, wrongCount: 0
  });
  $("answer-area").hidden = true;
  $("answer-idle").hidden = false;
  setFeedback("", "");
  updateHud();
  $("btn-spin").disabled = false;
  showScreen("screen-game");
}

function goHome() {
  stopSpin();
  clearTimers();
  clearConfetti();
  closeHint();
  state.awaiting = false;
  showScreen("screen-welcome");
}

function updateHud() {
  $("hud-round").textContent = Math.max(1, Math.min(state.round || 1, TOTAL_ROUNDS));
  $("hud-stars").textContent = state.firstTry;
}

function setFeedback(kind, parts) {
  const el = $("feedback");
  el.className = "feedback" + (kind ? " " + kind : "");
  if (!parts) { el.textContent = ""; return; }
  setRich(el, parts);
}

/* ---------- סיבוב הגלגל ---------- */

function readRotorAngle() {
  const tr = getComputedStyle($("rotor")).transform;
  if (!tr || tr === "none") return 0;
  const m = new DOMMatrixReadOnly(tr);
  return (Math.atan2(m.b, m.a) * 180) / Math.PI;
}

function onSpin() {
  if (state.spinning || state.awaiting || state.round >= TOTAL_ROUNDS) return;
  getAudio();
  state.round++;
  state.spinning = true;
  state.currentCat = null;
  $("btn-spin").disabled = true;
  updateHud();
  setFeedback("", "");
  $("answer-area").hidden = true;
  $("answer-idle").hidden = false;
  $("idle-text").textContent = "הגלגל מסתובב… 🎡";

  const seg = chooseSegment(state.recentCats);
  const reduce = reducedMotion();
  const turns = reduce ? 1 : 4 + Math.floor(Math.random() * 2);
  const duration = reduce ? 1200 : 3400 + Math.floor(Math.random() * 500);
  const target = computeTargetRotation(state.rotation, seg, turns);
  state.rotation = target;

  const rotor = $("rotor");
  rotor.style.transition = `transform ${duration}ms ${reduce ? "ease-out" : "cubic-bezier(0.15, 0.6, 0.2, 1)"}`;
  rotor.style.transform = `rotate(${target}deg)`;

  const token = ++state.spinToken;
  startTicking(token);
  state.timers.push(setTimeout(() => onSpinEnd(token, seg), duration + 120));
}

/* תקתוק עדין בכל פעם שגבול בין פלחים עובר מתחת לחץ */
function startTicking(token) {
  let lastSeg = null;
  let lastTick = 0;
  const loop = (t) => {
    if (!state.spinning || token !== state.spinToken) return;
    const s = Math.floor(mod(readRotorAngle(), 360) / SEGMENT_ANGLE);
    if (lastSeg !== null && s !== lastSeg && t - lastTick > 45) {
      playSfx("tick");
      lastTick = t;
    }
    lastSeg = s;
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

/* עצירת סיבוב באמצע (משחק חדש / חזרה לפתיחה) – בלי קפיצה אחורה */
function stopSpin() {
  if (!state.spinning) return;
  const ang = readRotorAngle();
  state.spinToken++;
  state.spinning = false;
  const rotor = $("rotor");
  rotor.style.transition = "none";
  state.rotation = state.rotation - mod(state.rotation - ang, 360); // אותה זווית, בלי "לחזור"
  rotor.style.transform = `rotate(${state.rotation}deg)`;
}

function onSpinEnd(token, seg) {
  if (token !== state.spinToken) return;
  state.spinning = false;
  const cat = WHEEL_ORDER[seg];
  state.recentCats.push(cat);
  state.currentCat = cat;
  state.wrongCount = 0;
  state.awaiting = true;

  const { correct, options } = pickRoundWords(cat, state.used);
  state.correct = correct;
  options.forEach((w) => state.used.add(w));
  renderRound(cat, options);
  playSfx("land");
}

/* ---------- הצגת הסיבוב ---------- */

function renderRound(cat, options) {
  const info = CATEGORIES[cat];
  $("answer-idle").hidden = true;
  const area = $("answer-area");
  area.hidden = false;
  area.style.setProperty("--cat-color", info.color);
  area.style.setProperty("--cat-edge", info.edge);

  const sel = $("selected");
  sel.textContent = "";
  const name = document.createElement("span");
  name.className = "nq sel-name";
  name.textContent = info.title;
  const sign = document.createElement("span");
  sign.className = "nq sel-sign";
  sign.textContent = `( ${info.signs} )`;
  sel.append(name, " ", sign);
  sel.classList.remove("pop-in");
  void sel.offsetWidth;
  sel.classList.add("pop-in");

  $("question").textContent = `באיזו מילה יש ${info.ask}?`;

  const box = $("options");
  box.textContent = "";
  options.forEach((word, i) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `option opt-${i}`;
    btn.dataset.word = word;
    const span = document.createElement("span");
    span.className = "nq";
    span.textContent = word;
    btn.append(span);
    btn.addEventListener("click", () => onAnswer(btn, word));
    box.append(btn);
  });
  setFeedback("", "");
}

/* ---------- בדיקת תשובה ---------- */

function onAnswer(btn, word) {
  if (!state.awaiting || btn.disabled) return;
  const cat = state.currentCat;
  const info = CATEGORIES[cat];

  if (word === state.correct) {
    state.awaiting = false;
    btn.classList.remove("hint-glow");
    btn.classList.add("correct");
    document.querySelectorAll("#options .option").forEach((b) => { b.disabled = true; });
    const firstTry = state.wrongCount === 0;
    if (firstTry) state.firstTry++;
    state.results.push({ word, cat, firstTry });
    updateHud();
    if (firstTry) bumpStars();
    playSfx("correct");
    setFeedback("good", ["כל הכבוד! במילה ", { nq: word }, ` יש ${specificVowelNames(word, cat)} 🎉`]);

    if (state.round >= TOTAL_ROUNDS) {
      state.timers.push(setTimeout(showSummary, 2200));
    } else {
      $("btn-spin").disabled = false;
    }
    return;
  }

  // תשובה שגויה – רועד בעדינות, נצבע כתום רך, והילד ממשיך לבחור
  state.wrongCount++;
  btn.disabled = true;
  btn.classList.add("wrong");
  playSfx("wrong");
  const wordCat = WORD_CATEGORY.get(word);
  const parts = wordCat && wordCat !== "shva"
    ? ["במילה ", { nq: word }, ` יש ${specificVowelNames(word, wordCat)} – חפש מילה עם ${info.ask} 🔍`]
    : ["במילה ", { nq: word }, ` אין ${info.ask} – חפש מילה עם ${info.ask} 🔍`];
  if (state.wrongCount >= WRONG_LIMIT) {
    const good = document.querySelector(`#options .option[data-word="${CSS.escape(state.correct)}"]`);
    if (good) good.classList.add("hint-glow");
    parts.push(" המילה הנכונה זוהרת – לחצו עליה ✨");
  }
  setFeedback("try", parts);
}

function bumpStars() {
  const pill = $("pill-stars");
  pill.classList.remove("bump");
  void pill.offsetWidth;
  pill.classList.add("bump");
}

/* ---------- מסך סיכום ---------- */

function showSummary() {
  const n = state.firstTry;
  let stars, title;
  if (n >= 9) { stars = "⭐⭐⭐"; title = "אלוף הניקוד! 🏆"; }
  else if (n >= 6) { stars = "⭐⭐"; title = "מצוין! אתה קורא נהדר!"; }
  else if (n >= 3) { stars = "⭐"; title = "יפה מאוד! עוד קצת תרגול ויהיה מושלם!"; }
  else { stars = "💪"; title = "כל הכבוד שסיימת! נתרגל שוב ונשתפר!"; }

  $("sum-stars").textContent = stars;
  $("sum-title").textContent = title;
  $("sum-count").textContent = n;
  $("sum-total").textContent = TOTAL_ROUNDS;

  const list = $("sum-words");
  list.textContent = "";
  state.results.forEach((r) => {
    const chip = document.createElement("div");
    chip.className = "sum-chip" + (r.firstTry ? " first" : "");
    chip.style.setProperty("--chip", CATEGORIES[r.cat].color);
    chip.style.setProperty("--chip-edge", CATEGORIES[r.cat].edge);
    const w = document.createElement("span");
    w.className = "nq sum-word";
    w.textContent = r.word;
    const c = document.createElement("span");
    c.className = "sum-cat";
    c.textContent = CATEGORIES[r.cat].name;
    chip.append(w, c);
    list.append(chip);
  });

  showScreen("screen-summary");
  playSfx("end");
  if (n >= 9) launchConfetti();
}

/* ---------- רמז ---------- */

function openHint() {
  const body = $("hint-body");
  body.textContent = "";
  const cat = !state.spinning ? state.currentCat : null;

  if (cat) {
    const info = CATEGORIES[cat];
    const row = hintRow(cat, true);
    body.append(row);
    const p = document.createElement("p");
    p.className = "hint-sentence";
    setRich(p, [`${info.name} – ${info.shape}, הצליל: `, { nq: info.sound }, " (כמו ", { nq: info.example }, ")"]);
    body.append(p);
    $("hint-card").classList.add("single");
  } else {
    const grid = document.createElement("div");
    grid.className = "hint-grid";
    CATEGORY_ORDER.forEach((c) => grid.append(hintRow(c, false)));
    body.append(grid);
    $("hint-card").classList.remove("single");
  }
  $("hint-overlay").hidden = false;
  $("btn-hint-close").focus();
}

function hintRow(cat, big) {
  const info = CATEGORIES[cat];
  const row = document.createElement("div");
  row.className = "hint-row" + (big ? " big" : "");
  row.style.setProperty("--cat-color", info.color);
  row.style.setProperty("--cat-edge", info.edge);
  const sign = document.createElement("span");
  sign.className = "nq hint-sign";
  sign.textContent = info.signs;
  const text = document.createElement("div");
  text.className = "hint-text";
  const name = document.createElement("strong");
  name.className = "nq";
  name.textContent = info.title;
  const shape = document.createElement("span");
  shape.className = "hint-shape";
  shape.textContent = info.shape;
  const sound = document.createElement("span");
  sound.className = "hint-sound";
  setRich(sound, ["הצליל: ", { nq: info.sound }]);
  text.append(name, shape, sound);
  row.append(sign, text);
  return row;
}

function closeHint() {
  const ov = $("hint-overlay");
  if (ov) ov.hidden = true;
}

/* ---------- קונפטי עדין ---------- */

function launchConfetti() {
  const box = $("confetti");
  clearConfetti();
  const colors = ["#ff8fc8", "#ffd23f", "#8ee59a", "#7cc6ff", "#b58cff", "#ffad5c"];
  const count = reducedMotion() ? 25 : 70;
  for (let i = 0; i < count; i++) {
    const piece = document.createElement("div");
    piece.className = "confetti-piece";
    piece.style.left = Math.random() * 100 + "vw";
    piece.style.background = colors[i % colors.length];
    piece.style.animationDuration = 3 + Math.random() * 2.5 + "s";
    piece.style.animationDelay = Math.random() * 1.5 + "s";
    piece.style.setProperty("--dx", (Math.random() * 160 - 80).toFixed(0) + "px");
    piece.style.setProperty("--rot", (Math.random() * 720 - 360).toFixed(0) + "deg");
    if (i % 3 === 0) piece.style.borderRadius = "50%";
    box.appendChild(piece);
  }
  state.timers.push(setTimeout(clearConfetti, 7500));
}
function clearConfetti() {
  const box = $("confetti");
  if (box) box.textContent = "";
}

/* ---------- צלילים (Web Audio API) ---------- */

let audioCtx = null;
let muted = false;

function getAudio() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    audioCtx = new Ctx();
  }
  if (audioCtx.state === "suspended") audioCtx.resume();
  return audioCtx;
}

/* צליל קצר ורך */
function tone(freq, start, duration, type = "sine", volume = 0.1, endFreq = null) {
  const ctx = getAudio();
  if (!ctx) return;
  const t = ctx.currentTime + start;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, t + duration);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(volume, t + Math.min(0.02, duration / 3));
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + duration + 0.05);
}

function playSfx(name) {
  if (muted) return;
  if (name === "tick") {
    tone(1500, 0, 0.035, "triangle", 0.04, 900);
  } else if (name === "land") {
    tone(520, 0, 0.12, "sine", 0.07, 700);
  } else if (name === "correct") {
    tone(660, 0, 0.16, "sine", 0.11);
    tone(880, 0.12, 0.28, "sine", 0.11);
  } else if (name === "wrong") {
    tone(330, 0, 0.18, "sine", 0.07, 290);
    tone(277, 0.15, 0.26, "sine", 0.06);
  } else if (name === "end") {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.14, 0.32, "triangle", 0.09));
    tone(1319, 0.6, 0.5, "sine", 0.06);
  }
}

function toggleMute() {
  muted = !muted;
  const btn = $("mute-btn");
  btn.textContent = muted ? "🔇" : "🔊";
  btn.setAttribute("aria-label", muted ? "הפעלת צלילים" : "השתקת צלילים");
  try { localStorage.setItem("niqqud-wheel-muted", muted ? "1" : "0"); } catch (e) { /* לא חשוב */ }
}

/* =========================================================
   בדיקה עצמית – רצה בטעינת הדף, התוצאות בקונסול
   ========================================================= */

function selfTest() {
  const failures = [];
  let checks = 0;
  const check = (ok, msg) => { checks++; if (!ok) failures.push(msg); };
  const vowelCats = ["a", "i", "o", "u", "e"];
  const BGDKPT = "בגדכפת";

  // 1. ניקוד, כפילויות, שׁ/שׂ, דגש בתחילת מילה
  const seen = new Map();
  for (const cat of CATEGORY_ORDER) {
    for (const w of WORD_BANK[cat] || []) {
      check([...w].some((ch) => isNiqqudMark(ch.codePointAt(0))), `אין ניקוד במילה ${w}`);
      check(!seen.has(w), `המילה ${w} מופיעה פעמיים (${seen.get(w)} ו-${cat})`);
      seen.set(w, cat);
      const cl = splitClusters(w);
      cl.forEach((c) => {
        if (c.letter === "ש") check(c.marks.has(MARK.SHIN_DOT) || c.marks.has(MARK.SIN_DOT), `ש בלי נקודה במילה ${w}`);
      });
      if (BGDKPT.includes(cl[0].letter)) check(cl[0].marks.has(MARK.DAGESH), `חסר דגש קל בתחילת ${w}`);
      // כל אות חוץ מאמות קריאה ואות אחרונה צריכה סימן כלשהו – בדיקה רכה: לפחות אות אחת מנוקדת
    }
  }

  // 2. לפחות 20 מילים בכל קטגוריה
  for (const cat of CATEGORY_ORDER) {
    check((WORD_BANK[cat] || []).length >= 20, `בקטגוריה ${cat} יש רק ${(WORD_BANK[cat] || []).length} מילים`);
  }

  // 3. מילים "טהורות" בקטגוריות התנועה
  for (const cat of vowelCats) {
    for (const w of WORD_BANK[cat]) {
      const v = getVowelCategories(w);
      check(v.size === 1 && v.has(cat), `המילה ${w} (${cat}) אינה טהורה: [${[...v].join(",")}]`);
      const issues = getNiqqudIssues(w);
      check(issues.length === 0, `במילה ${w} יש: ${issues.join(", ")}`);
    }
  }

  // 4. מילות השווא מכילות שווא (ואין בהן חטף)
  for (const w of WORD_BANK.shva) {
    check(splitClusters(w).some((c) => c.marks.has(MARK.SHVA)), `אין שווא במילה ${w}`);
    check(getVowelCategories(w).has("shva"), `getVowelCategories לא מזהה שווא ב-${w}`);
  }

  // 5. הקטגוריה הידנית תואמת לחישוב
  for (const { word, cat } of ALL_WORDS) {
    check(getVowelCategories(word).has(cat), `הקטגוריה הידנית של ${word} (${cat}) לא תואמת לחישוב`);
  }

  // 6. סימולציה: 500 סיבובים לכל קטגוריה
  let simulated = 0;
  for (const cat of CATEGORY_ORDER) {
    for (let k = 0; k < 500; k++) {
      const used = new Set(shuffle(ALL_WORDS).slice(0, k % 40).map((e) => e.word));
      const { correct, options } = pickRoundWords(cat, used);
      simulated++;
      check(options.length === OPTION_COUNT, `${cat}: ${options.length} אפשרויות`);
      check(new Set(options).size === OPTION_COUNT, `${cat}: אפשרויות כפולות ${options.join(" ")}`);
      check(options.includes(correct), `${cat}: התשובה הנכונה חסרה`);
      check(WORD_BANK[cat].includes(correct), `${cat}: התשובה ${correct} לא מהקטגוריה`);
      const withCat = options.filter((w) => getVowelCategories(w).has(cat));
      check(withCat.length === 1 && withCat[0] === correct, `${cat}: ${withCat.length} מילים מכילות את הניקוד (${options.join(" ")})`);
    }
  }

  // 7. משחקים שלמים: אין מילה כפולה במשחק, ואין אותה קטגוריה 3 פעמים ברצף
  for (let g = 0; g < 300; g++) {
    const used = new Set();
    const recent = [];
    for (let r = 0; r < TOTAL_ROUNDS; r++) {
      const seg = chooseSegment(recent);
      const cat = WHEEL_ORDER[seg];
      const n = recent.length;
      check(!(n >= 2 && recent[n - 1] === cat && recent[n - 2] === cat), "אותה קטגוריה 3 פעמים ברצף");
      recent.push(cat);
      const { options } = pickRoundWords(cat, used);
      options.forEach((w) => { check(!used.has(w), `המילה ${w} חזרה באותו משחק`); used.add(w); });
    }
  }

  // 8. הגלגל: סירוגין נכון, כל קטגוריה פעמיים, והחץ נוחת בתוך הפלח
  const expected = ["a", "i", "o", "u", "e", "shva"];
  check(WHEEL_ORDER.length === SEGMENT_COUNT, "מספר פלחים שגוי");
  WHEEL_ORDER.forEach((c, i) => {
    check(c === expected[i % 6], `סדר הפלחים שגוי במקום ${i}`);
    check(c !== WHEEL_ORDER[(i + 1) % SEGMENT_COUNT], `פלחים ${i} ו-${(i + 1) % SEGMENT_COUNT} זהים`);
  });
  CATEGORY_ORDER.forEach((c) => check(WHEEL_ORDER.filter((x) => x === c).length === 2, `לקטגוריה ${c} אין 2 פלחים`));
  if (typeof document !== "undefined" && $("wheel-svg")) {
    const segs = [...document.querySelectorAll("#rotor .wheel-seg")];
    check(segs.length === SEGMENT_COUNT, "בגלגל המצויר אין 12 פלחים");
    segs.forEach((s, i) => check(s.dataset.cat === WHEEL_ORDER[i], `פלח מצויר ${i} לא תואם`));
    const labels = document.querySelectorAll("#rotor .wheel-label text");
    check(labels.length > 0, "אין שמות ניקוד על הגלגל");
    checkWheelLabels().forEach((p) => check(false, p));
  }
  let rot = 0;
  let minDist = Infinity;
  for (let k = 0; k < 3000; k++) {
    const seg = Math.floor(Math.random() * SEGMENT_COUNT);
    const next = computeTargetRotation(rot, seg, 1 + (k % 5));
    check(next > rot, "הגלגל זז אחורה");
    check(segmentAtPointer(next) === seg, `החץ נחת בפלח ${segmentAtPointer(next)} במקום ${seg}`);
    const d = distanceToBorder(next);
    minDist = Math.min(minDist, d);
    check(d >= LANDING_MARGIN - 1e-6, `החץ נחת קרוב מדי לגבול (${d.toFixed(2)}°)`);
    rot = next;
  }

  // סיכום
  const counts = CATEGORY_ORDER.map((c) => `${c}=${WORD_BANK[c].length}`).join(", ");
  if (failures.length === 0) {
    console.log(`%c✅ selfTest עבר: ${checks} בדיקות, 0 כשלונות`, "color:#2e8b57;font-weight:bold");
  } else {
    console.error(`❌ selfTest: ${failures.length} כשלונות מתוך ${checks} בדיקות`);
    [...new Set(failures)].slice(0, 50).forEach((f) => console.error("  • " + f));
  }
  console.log(`   מאגר: ${ALL_WORDS.length} מילים (${counts}); ${simulated} סיבובים מדומים; מרחק מינימלי מגבול פלח: ${minDist.toFixed(2)}°`);
  return { checks, failures };
}

/* ---------------- אתחול ---------------- */

function init() {
  prepareWordBank();
  buildWheel();
  fitWheelText();
  // אחרי טעינת הגופנים – מתאימים שוב ובודקים שהשמות עדיין בתוך הפלחים
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      fitWheelText();
      const p = checkWheelLabels();
      if (p.length) console.error("❌ שמות על הגלגל:", p);
      else console.log("✅ כל שמות הניקוד בתוך הפלחים (אחרי טעינת הגופנים)");
    });
  }
  // בגדלי מסך שונים מדידת הטקסט משתנה מעט – מתאימים שוב אחרי שינוי גודל
  let resizeTimer = null;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(fitWheelText, 150);
  });

  try { if (localStorage.getItem("niqqud-wheel-muted") === "1") toggleMute(); } catch (e) { /* ignore */ }

  $("btn-start").addEventListener("click", () => { getAudio(); startGame(); });
  $("btn-new").addEventListener("click", startGame);
  $("btn-home").addEventListener("click", goHome);
  $("btn-again").addEventListener("click", startGame);
  $("btn-sum-home").addEventListener("click", goHome);
  $("btn-spin").addEventListener("click", onSpin);
  $("btn-hint").addEventListener("click", openHint);
  $("btn-hint-close").addEventListener("click", closeHint);
  $("hint-overlay").addEventListener("click", (e) => { if (e.target.id === "hint-overlay") closeHint(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeHint(); });
  $("mute-btn").addEventListener("click", toggleMute);

  selfTest();
}

if (typeof document !== "undefined") {
  document.addEventListener("DOMContentLoaded", init);
}
