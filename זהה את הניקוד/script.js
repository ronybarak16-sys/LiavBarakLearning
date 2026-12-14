/* =========================================================
   זהה את הניקוד – לוגיקת המשחק
   ========================================================= */

/* ---------------- הגדרות ---------------- */

const SOUND_KEYS = ["A", "I", "O", "U", "E"];
const ROUND_LENGTH = 10;          // 10 שאלות / חיבורים בכל משחק
const SPEECH_RATE = 0.7;          // קצב הקראה רגיל (איטי)
const SLOW_RATE = 0.5;            // קצב הקראה ברמז

/* הטקסט שהקול מקריא לכל צליל – קל להחליף, למשל להברות "מָה", "מִי", "מוֹ", "מוּ", "מֶה" */
/* לכל צליל: הטקסט והשפה שבה הוא מוקרא.
   I (חִירִיק) מוקרא בקול אנגלי כשם האות "E" – נשמע בדיוק "אִי".
   fallback – אם אין במכשיר קול אנגלי, מקריאים "אי" בקול העברי. */
const SPOKEN = {
  A: { text: "אָה", lang: "he-IL" },
  I: { text: "E", lang: "en-US", fallback: { text: "אי", lang: "he-IL" } },
  O: { text: "אוֹ", lang: "he-IL" },
  U: { text: "אוּ", lang: "he-IL" },
  E: { text: "אֶה", lang: "he-IL" }
};

/* חמשת הצלילים: הסימנים, מילת העוגן והצבע הקבוע של כל צליל */
const SOUNDS = {
  A: { label: "אָה", signs: ["kamatz", "patach"], anchor: "גַּן",  color: "#ff6f9f" },
  I: { label: "אִי", signs: ["hiriq"],            anchor: "פִּיל", color: "#a77bff" },
  O: { label: "אוֹ", signs: ["holam", "holamMale"], anchor: "אוֹר", color: "#ff8f2e" },
  U: { label: "אוּ", signs: ["kubutz", "shuruk"],  anchor: "סוּס", color: "#2f9fe0" },
  E: { label: "אֵה", signs: ["tsere", "segol"],    anchor: "עֵץ",  color: "#e0a51b" }
};

/* סימני הניקוד: שם, צליל ואות הבסיס שעליה מציירים (א או ו) */
const SIGNS = {
  kamatz:    { sound: "A", name: "קָמָץ",   base: "alef" },
  patach:    { sound: "A", name: "פַּתָּח",  base: "alef" },
  hiriq:     { sound: "I", name: "חִירִיק", base: "alef" },
  holam:     { sound: "O", name: "חוֹלָם",  base: "alef" },
  holamMale: { sound: "O", name: "חוֹלָם",  base: "vav" },
  kubutz:    { sound: "U", name: "קֻבּוּץ",  base: "alef" },
  shuruk:    { sound: "U", name: "שׁוּרוּק", base: "vav" },
  tsere:     { sound: "E", name: "צֵירֵה",  base: "alef" },
  segol:     { sound: "E", name: "סֶגּוֹל",  base: "alef" }
};

/* צבעי מסגרת לכפתורי הרמקול – לפי מיקום, לא לפי צליל, כדי לא לרמוז על ההתאמה */
const SPEAKER_FRAMES = [
  ["#ffb3c7", "#e88aa4"], ["#a8dcff", "#6fb3e3"], ["#c9b6ff", "#9c84e0"],
  ["#a6e8b4", "#6cc283"], ["#ffd59a", "#e8ae5c"]
];

const STAR_PATH = "M50 6 L62 37 L95 38 L69 59 L78 91 L50 73 L22 91 L31 59 L5 38 L38 37 Z";

const settings = { sfx: true, names: true };
const state = { game: 1, results: [], run: 0 };   // run: מזהה ריצה – מבטל טיימרים ישנים

const $ = (id) => document.getElementById(id);

/* ---------------- כלים כלליים ---------------- */

/* ערבוב פישר-ייטס – מחזיר עותק חדש */
function shuffle(list) {
  const arr = list.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
const pickRandom = (list) => list[Math.floor(Math.random() * list.length)];

/* טקסט מנוקד בגופן המתאים */
const nq = (text) => `<span class="nq">${text}</span>`;
/* מספר בתוך dir="ltr" */
const num = (n) => `<span dir="ltr">${n}</span>`;

/* טיימר שמתבטל אוטומטית אם עזבנו את המשחק בינתיים */
function later(ms, fn) {
  const run = state.run;
  setTimeout(() => { if (run === state.run) fn(); }, ms);
}

/* שמות סימני הניקוד של צליל (בלי כפילות – לחוֹלָם יש שם אחד) */
function soundSignNames(sound) {
  return [...new Set(SOUNDS[sound].signs.map((k) => SIGNS[k].name))].join(" / ");
}

/* ---------------- ציור סימן ניקוד ב-SVG ---------------- */

/* מחזיר SVG של סימן ניקוד צבעוני על אות אפורה-בהירה (א או ו) */
function signSVG(key) {
  const sign = SIGNS[key];
  const color = SOUNDS[sign.sound].color;
  const dot = (x, y, r = 8) => `<circle class="mark" cx="${x}" cy="${y}" r="${r}"/>`;
  const line = (d) => `<path class="mark-line" d="${d}"/>`;

  const base = sign.base === "vav"
    ? `<path class="base" d="M43 34 H58 V96"/>`
    : `<path class="base" d="M30 34 L70 96"/><path class="base" d="M68 32 Q71 52 53 60"/><path class="base" d="M31 96 Q29 76 46 71"/>`;

  const marks = {
    kamatz:    line("M33 111 H67") + line("M50 111 V128"),
    patach:    line("M33 114 H67"),
    hiriq:     dot(50, 117),
    tsere:     dot(35, 117) + dot(65, 117),
    segol:     dot(35, 110) + dot(65, 110) + dot(50, 129),
    kubutz:    dot(33, 106, 7) + dot(50, 118, 7) + dot(67, 130, 7),  // מלמעלה-שמאל למטה-ימין
    holam:     dot(24, 17),                                           // מעל הפינה השמאלית העליונה
    holamMale: dot(44, 16),                                           // מעל הו
    shuruk:    dot(36, 66)                                            // באמצע הצד השמאלי של הו
  }[key];

  return `<svg class="sign" viewBox="0 0 100 140" style="--c:${color}" role="img" aria-label="${sign.name}">${base}${marks}</svg>`;
}

/* כוכב SVG למד ההתקדמות */
const starSVG = () => `<svg viewBox="0 0 100 100"><path d="${STAR_PATH}"/></svg>`;

/* ---------------- מסכים ---------------- */

function showScreen(id) {
  document.querySelectorAll(".screen").forEach((s) => s.classList.toggle("active", s.id === id));
}

/* חזרה לבחירת משחק – עוצר הכול */
function backToSelect() {
  state.run++;
  stopSpeech();
  clearConfetti();
  showScreen("screen-select");
}

/* ---------------- הקראה בעברית (speechSynthesis) ---------------- */

const speech = { voice: null, enVoice: null, checked: false };

/* מחפש קול עברי. הקולות נטענים באופן אסינכרוני – לכן נקרא גם מ-voiceschanged */
function loadVoices() {
  if (!("speechSynthesis" in window)) { speech.checked = true; updateVoiceUI(); return; }
  const voices = window.speechSynthesis.getVoices();
  if (voices.length) {
    speech.voice = voices.find((v) => /^(he|iw)([-_]|$)/i.test(v.lang)) || null;
    // קול אנגלי (לצליל I): עדיפות ל-en-US, אחרת כל קול אנגלי
    speech.enVoice = voices.find((v) => /^en[-_]us$/i.test(v.lang)) || voices.find((v) => /^en([-_]|$)/i.test(v.lang)) || null;
    speech.checked = true;
  }
  updateVoiceUI();
}

const hasVoice = () => !!speech.voice;

/* מעדכן את הממשק לפי זמינות קול עברי */
function updateVoiceUI() {
  const noVoice = speech.checked && !hasVoice();
  document.body.classList.toggle("no-voice", !hasVoice());
  $("voice-note").hidden = !noVoice;
}

function stopSpeech() {
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  document.querySelectorAll(".playing").forEach((el) => el.classList.remove("playing"));
}

/* מקריא טקסט בעברית. el (לא חובה) מקבל אנימציית "גל קול" בזמן ההקראה */
function speak(text, { rate = SPEECH_RATE, el = null } = {}) {
  return speakParts([{ text, lang: "he-IL" }], { rate, el });
}

/* מחזיר את מה שיש להקריא לצליל: { text, lang }.
   hasEnglish=false → הגיבוי העברי (לצליל I: "אי") */
function soundSpeech(sound, hasEnglish) {
  const spoken = SPOKEN[sound];
  if (spoken.lang.startsWith("en") && !hasEnglish) return spoken.fallback;
  return { text: spoken.text, lang: spoken.lang };
}

/* מקריא צליל תנועה, בקול המתאים לו */
function speakSound(sound, opts = {}) {
  return speakParts([soundSpeech(sound, !!speech.enVoice)], opts);
}

/* מקריא כמה קטעים ברצף, כל אחד בשפה שלו (למשל "E" באנגלית ואז מילה בעברית) */
function speakParts(parts, { rate = SPEECH_RATE, el = null } = {}) {
  if (!hasVoice()) return false;
  stopSpeech();
  const utterances = parts.map(({ text, lang }) => {
    const u = new SpeechSynthesisUtterance(text);
    const english = lang.startsWith("en") && speech.enVoice;
    u.lang = english ? speech.enVoice.lang : "he-IL";
    u.voice = english ? speech.enVoice : speech.voice;
    u.rate = rate;
    return u;
  });
  if (el) {
    el.classList.add("playing");
    const done = () => el.classList.remove("playing");
    const last = utterances[utterances.length - 1];
    last.onend = done;
    last.onerror = done;
    setTimeout(done, 4000 * utterances.length); // ליתר ביטחון
  }
  utterances.forEach((u) => window.speechSynthesis.speak(u));
  return true;
}

/* ---------------- אפקטים קוליים (Web Audio) ---------------- */

let audioCtx = null;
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
function tone(freq, start, duration, type = "sine", volume = 0.12) {
  const ctx = getAudio();
  if (!ctx) return;
  const t = ctx.currentTime + start;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(volume, t + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + duration + 0.05);
}

function sfx(kind) {
  if (!settings.sfx) return;
  if (kind === "correct") { tone(660, 0, 0.18); tone(880, 0.12, 0.28); }
  if (kind === "wrong")   { tone(330, 0, 0.22, "triangle", 0.08); tone(290, 0.14, 0.28, "triangle", 0.07); }
  if (kind === "end")     { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.14, 0.35, "sine", 0.1)); }
}

/* ---------------- כוכבים והתקדמות ---------------- */

/* בונה את 10 משבצות הכוכבים לפי התוצאות */
function renderStars(container, results) {
  container.innerHTML = "";
  for (let i = 0; i < ROUND_LENGTH; i++) {
    const slot = document.createElement("span");
    slot.className = "star-slot" + (results[i] ? " " + results[i] : "");
    slot.innerHTML = starSVG();
    container.append(slot);
  }
}

/* מעדכן את מונה ההתקדמות ("3 מתוך 10") במסך הפעיל */
function updateProgress(screen) {
  screen.querySelector("[data-count]").innerHTML = `${num(state.results.length)} מתוך ${num(ROUND_LENGTH)}`;
}

/* מוסיף כוכב: זהב בניסיון ראשון, כסף אחרי טעות. הכוכב "עף" מהכרטיס אל המד */
function awardStar(screen, fromEl, gold) {
  const kind = gold ? "gold" : "silver";
  const index = state.results.length;
  state.results.push(kind);
  updateProgress(screen);

  const slot = screen.querySelectorAll("[data-stars] .star-slot")[index];
  const fill = () => { slot.classList.add(kind, "filled"); };
  if (!slot || !fromEl || matchMedia("(prefers-reduced-motion: reduce)").matches) { fill(); return; }

  const from = fromEl.getBoundingClientRect();
  const to = slot.getBoundingClientRect();
  const star = document.createElement("div");
  star.className = "flying-star";
  star.innerHTML = `<svg viewBox="0 0 100 100" width="100%" height="100%"><path d="${STAR_PATH}" fill="${gold ? "#ffd23f" : "#dfe5ee"}" stroke="${gold ? "#e8a915" : "#a9b4c4"}"/></svg>`;
  star.style.left = from.left + from.width / 2 - 23 + "px";
  star.style.top = from.top + from.height / 2 - 23 + "px";
  document.body.append(star);
  star.getBoundingClientRect(); // מאלץ ציור לפני המעבר
  const dx = to.left + to.width / 2 - (from.left + from.width / 2);
  const dy = to.top + to.height / 2 - (from.top + from.height / 2);
  const scale = to.width / 46;
  star.style.transform = `translate(${dx}px, ${dy}px) scale(${scale}) rotate(216deg)`;
  setTimeout(() => { star.remove(); fill(); }, 780);
}

/* הודעה מתחת לסרגל */
function showMessage(el, html, tone = "ok") {
  el.className = "message " + tone;
  el.innerHTML = html;
  void el.offsetWidth;
  el.classList.add("pop");
  // הודעה ארוכה יכולה לשנות את גובה הלוח – מעדכנים את הקווים מיד
  if (el.id === "g1-message") requestAnimationFrame(redrawLines);
}

/* ---------------- קונפטי ---------------- */

function launchConfetti() {
  const box = $("confetti");
  clearConfetti();
  const colors = ["#ff8fc8", "#ffd23f", "#8ee59a", "#7cc6ff", "#b58cff", "#ffad5c"];
  for (let i = 0; i < 80; i++) {
    const piece = document.createElement("div");
    piece.className = "confetti-piece";
    piece.style.left = Math.random() * 100 + "vw";
    piece.style.background = colors[i % colors.length];
    piece.style.animationDuration = 3 + Math.random() * 2.5 + "s";
    piece.style.animationDelay = Math.random() * 1.2 + "s";
    piece.style.setProperty("--dx", (Math.random() * 160 - 80).toFixed(0) + "px");
    piece.style.setProperty("--rot", (Math.random() * 900 - 450).toFixed(0) + "deg");
    box.append(piece);
  }
  setTimeout(clearConfetti, 7000);
}
function clearConfetti() { $("confetti").innerHTML = ""; }

/* =========================================================
   משחק 1: חבר קו – צליל ↔ ניקוד
   ========================================================= */

const g1 = {
  boardIndex: 0,
  board: null,         // { soundOrder, signCards }
  matched: 0,
  wrong: {},           // ניסיונות שגויים לכל צליל
  hintLevel: {},       // רמת הרמז הבאה לכל צליל
  selected: null,      // פריט שנבחר בהקשה
  drag: null,          // גרירה פעילה
  lines: []            // קווים נעולים { soundEl, signEl, path }
};

/* בונה לוח: 5 צלילים בסדר אקראי ו-5 כרטיסי סימן, אחד לכל צליל.
   prevSigns – הסימנים של הלוח הקודם, כדי לבחור עכשיו את הצורה השנייה */
function makeBoard(prevSigns = null) {
  const signCards = SOUND_KEYS.map((sound) => {
    const options = SOUNDS[sound].signs;
    let sign = pickRandom(options);
    if (prevSigns && options.length > 1) sign = options.find((k) => k !== prevSigns[sound]) || sign;
    return { sound, sign };
  });
  // מערבבים כך שלא יותר משורה אחת תהיה "ישר מול" ההתאמה שלה
  let soundOrder, cards;
  do {
    soundOrder = shuffle(SOUND_KEYS);
    cards = shuffle(signCards);
  } while (soundOrder.filter((s, i) => cards[i].sound === s).length > 1);
  return { soundOrder, signCards: cards };
}

function startGame1() {
  state.game = 1;
  state.results = [];
  state.run++;
  const screen = $("screen-game1");
  renderStars(screen.querySelector("[data-stars]"), state.results);
  updateProgress(screen);
  g1.boardIndex = 0;
  g1.board = makeBoard();
  showScreen("screen-game1");
  renderBoard1();
}

/* מצייר את שתי העמודות */
function renderBoard1() {
  Object.assign(g1, { matched: 0, wrong: {}, hintLevel: {}, selected: null, drag: null, lines: [] });
  $("g1-between").hidden = true;
  $("g1-lines").innerHTML = "";
  const msg = hasVoice()
    ? "לחצו על 🔊, הקשיבו, ומתחו קו אל סימן הניקוד המתאים"
    : "קראו את הצליל ומתחו קו אל סימן הניקוד המתאים";
  showMessage($("g1-message"), msg, "info");

  const soundsCol = $("g1-sounds");
  const signsCol = $("g1-signs");
  soundsCol.innerHTML = "";
  signsCol.innerHTML = "";

  const frames = shuffle(SPEAKER_FRAMES);
  g1.board.soundOrder.forEach((sound, i) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "link-item snd";
    btn.dataset.side = "sound";
    btn.dataset.sound = sound;
    btn.style.setProperty("--frame", frames[i][0]);
    btn.style.setProperty("--frame-edge", frames[i][1]);
    btn.setAttribute("aria-label", hasVoice() ? "השמעת צליל" : "צליל " + SOUNDS[sound].label);
    btn.innerHTML = `<span class="snd-icon">🔊</span><span class="snd-text nq">${SOUNDS[sound].label}</span><span class="dot"></span>`;
    soundsCol.append(btn);
  });

  g1.board.signCards.forEach(({ sound, sign }) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "link-item sign-card";
    btn.dataset.side = "sign";
    btn.dataset.sound = sound;
    btn.dataset.sign = sign;
    btn.innerHTML = `${signSVG(sign)}<span class="sign-name">${SIGNS[sign].name}</span><span class="dot"></span>`;
    signsCol.append(btn);
  });
  updateLineWidth();
}

/* ---- גאומטריה של הקווים ---- */

/* מרכז נקודת החיבור של פריט, ביחס ללוח.
   מחושב לפי offset (פריסה) ולא לפי getBoundingClientRect – כך אנימציות
   "קפיצה" או מעבר מסך לא מזיזות את קצות הקווים */
function dotCenter(item) {
  const dot = item.querySelector(".dot");
  let x = dot.offsetLeft + dot.offsetWidth / 2 + item.clientLeft;
  let y = dot.offsetTop + dot.offsetHeight / 2 + item.clientTop;
  const board = $("g1-board");
  for (let el = item; el && el !== board; el = el.offsetParent) {
    x += el.offsetLeft;
    y += el.offsetTop;
    if (el.offsetParent && el.offsetParent !== board) { x += el.offsetParent.clientLeft; y += el.offsetParent.clientTop; }
  }
  return { x, y };
}
function pointInBoard(e) {
  const b = $("g1-board").getBoundingClientRect();
  return { x: e.clientX - b.left, y: e.clientY - b.top };
}
/* עקומה רכה בין שתי נקודות */
function curve(p1, p2) {
  const mx = (p1.x + p2.x) / 2;
  return `M${p1.x.toFixed(1)} ${p1.y.toFixed(1)} C${mx.toFixed(1)} ${p1.y.toFixed(1)}, ${mx.toFixed(1)} ${p2.y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
}
function newPath(cls) {
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("class", "link-line " + cls);
  $("g1-lines").append(path);
  return path;
}
/* עובי הקו לפי רוחב הלוח */
function updateLineWidth() {
  const w = $("g1-board").clientWidth;
  $("g1-lines").style.setProperty("--line-w", Math.max(5, Math.min(11, w * 0.013)).toFixed(1) + "px");
}
/* מחשב מחדש את כל הקווים לפי מיקום הכרטיסים (אחרי שינוי גודל / סיבוב) */
function redrawLines() {
  if (!$("screen-game1").classList.contains("active")) return;
  updateLineWidth();
  g1.lines.forEach((l) => {
    l.path.setAttribute("d", curve(dotCenter(l.soundEl), dotCenter(l.signEl)));
    l.path.style.strokeDasharray = "";
    l.path.style.strokeDashoffset = "";
  });
}

/* ---- בחירה, גרירה והקשה ---- */

function playSoundItem(item) {
  if (item.dataset.side !== "sound") return;
  speakSound(item.dataset.sound, { el: item });
}

function setSelected(item) {
  if (g1.selected) g1.selected.classList.remove("selected");
  g1.selected = item;
  if (item) item.classList.add("selected");
}

function onBoardPointerDown(e) {
  const item = e.target.closest(".link-item");
  if (!item || item.classList.contains("locked") || !$("g1-between").hidden || g1.drag) return;
  e.preventDefault();
  $("g1-board").setPointerCapture(e.pointerId);
  playSoundItem(item);
  g1.drag = { id: e.pointerId, from: item, x0: e.clientX, y0: e.clientY, moved: false, path: null };
}

function onBoardPointerMove(e) {
  const drag = g1.drag;
  if (!drag || e.pointerId !== drag.id) return;
  if (!drag.moved && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 10) return;
  if (!drag.moved) {
    drag.moved = true;
    drag.path = newPath("temp");
    setSelected(drag.from);
  }
  drag.path.setAttribute("d", curve(dotCenter(drag.from), pointInBoard(e)));
}

function onBoardPointerUp(e) {
  const drag = g1.drag;
  if (!drag || e.pointerId !== drag.id) return;
  g1.drag = null;
  if (!drag.moved) { handleTap(drag.from); return; }

  const hit = document.elementFromPoint(e.clientX, e.clientY);
  const target = hit && hit.closest(".link-item");
  if (target && target.dataset.side !== drag.from.dataset.side && !target.classList.contains("locked")) {
    setSelected(null);
    connect(drag.from, target, drag.path);
  } else {
    setSelected(null);
    fadeOutPath(drag.path);
  }
}

function onBoardPointerCancel(e) {
  if (!g1.drag || e.pointerId !== g1.drag.id) return;
  if (g1.drag.path) fadeOutPath(g1.drag.path);
  g1.drag = null;
}

function fadeOutPath(path) {
  path.classList.add("fade");
  setTimeout(() => path.remove(), 380);
}

/* הקשה: בוחרים פריט אחד, ואז פריט מהעמודה השנייה – והקו נמתח ביניהם */
function handleTap(item) {
  if (item.classList.contains("locked")) return;
  const sel = g1.selected;
  if (sel && sel !== item && sel.dataset.side !== item.dataset.side) {
    setSelected(null);
    connect(sel, item, null);
  } else {
    setSelected(item);
  }
}

/* מחבר צליל לסימן ובודק */
function connect(a, b, path) {
  const soundEl = a.dataset.side === "sound" ? a : b;
  const signEl = soundEl === a ? b : a;
  const sound = soundEl.dataset.sound;

  if (!path) {
    // קו שנמתח באנימציה (אחרי הקשה)
    path = newPath("temp");
    path.setAttribute("d", curve(dotCenter(soundEl), dotCenter(signEl)));
    const len = path.getTotalLength();
    path.style.strokeDasharray = len;
    path.style.strokeDashoffset = len;
    path.classList.add("draw");
  } else {
    path.setAttribute("d", curve(dotCenter(soundEl), dotCenter(signEl)));
  }

  if (signEl.dataset.sound === sound) onCorrectLink(soundEl, signEl, path);
  else onWrongLink(soundEl, signEl, path);
}

function onCorrectLink(soundEl, signEl, path) {
  const sound = soundEl.dataset.sound;
  path.classList.remove("temp");
  path.classList.add("ok");
  g1.lines.push({ soundEl, signEl, path });
  [soundEl, signEl].forEach((el) => el.classList.remove("hint-glow", "hint-pulse", "selected"));
  [soundEl, signEl].forEach((el) => { el.classList.add("locked", "pop"); });
  sfx("correct");
  later(250, () => speakSound(sound, { el: soundEl }));
  showMessage($("g1-message"), `נכון! ${nq(SOUNDS[sound].label)} – זה ${nq(SIGNS[signEl.dataset.sign].name)} 🎉`, "ok");
  awardStar($("screen-game1"), signEl, !g1.wrong[sound]);

  g1.matched++;
  if (g1.matched === SOUND_KEYS.length) {
    if (g1.boardIndex === 0) later(1300, showBetweenBoards);
    else later(1600, () => showSummary());
  }
}

function onWrongLink(soundEl, signEl, path) {
  const sound = soundEl.dataset.sound;
  path.classList.remove("temp", "draw");
  path.style.strokeDasharray = "";
  path.style.strokeDashoffset = "";
  path.classList.add("bad");
  setTimeout(() => fadeOutPath(path), 500);
  sfx("wrong");
  g1.wrong[sound] = (g1.wrong[sound] || 0) + 1;
  const msg = hasVoice() ? "הקשיבו שוב לצליל ונסו סימן אחר 👂" : "קראו שוב את הצליל ונסו סימן אחר 👀";
  showMessage($("g1-message"), msg, "soft");

  // אחרי 2 טעויות עם אותו צליל – מדגישים בעדינות את הסימן המתאים
  if (g1.wrong[sound] >= 2) matchingSignCard(sound).classList.add("hint-glow");
}

function matchingSignCard(sound) {
  return $("g1-signs").querySelector(`.link-item[data-sound="${sound}"]`);
}

/* חגיגה קצרה אחרי הלוח הראשון */
function showBetweenBoards() {
  sfx("end");
  $("g1-between").hidden = false;
}

function nextBoard() {
  const prev = {};
  g1.board.signCards.forEach(({ sound, sign }) => { prev[sound] = sign; });
  g1.boardIndex = 1;
  g1.board = makeBoard(prev);
  renderBoard1();
}

/* רמז: (1) הצליל שוב לאט עם מילת עוגן, (2) הבהוב של הסימן המתאים */
function hintGame1() {
  let item = g1.selected;
  if (!item || item.classList.contains("locked")) {
    item = [...$("g1-sounds").children].find((el) => !el.classList.contains("locked"));
  }
  if (!item) return;
  const sound = item.dataset.sound;
  const soundEl = $("g1-sounds").querySelector(`[data-sound="${sound}"]`);
  const level = g1.hintLevel[sound] || 0;
  g1.hintLevel[sound] = level + 1;

  if (level % 2 === 0) {
    setSelected(soundEl);
    showMessage($("g1-message"), `💡 ${nq(SOUNDS[sound].label)} – כמו במילה ${nq(SOUNDS[sound].anchor)}`, "info");
    speakParts([soundSpeech(sound, !!speech.enVoice), { text: `כְּמוֹ ${speakTextOf(SOUNDS[sound].anchor)}`, lang: "he-IL" }],
      { rate: SLOW_RATE, el: soundEl });
  } else {
    setSelected(soundEl);
    const card = matchingSignCard(sound);
    card.classList.remove("hint-pulse");
    void card.offsetWidth;
    card.classList.add("hint-pulse");
    setTimeout(() => card.classList.remove("hint-pulse"), 3100);
    showMessage($("g1-message"), "💡 הסתכלו על הכרטיס שמהבהב 👀", "info");
  }
}

/* =========================================================
   משחק 2: זהה את סימן הניקוד
   ========================================================= */

const g2 = { questions: [], index: 0, wrong: 0, hintLevel: 0, answered: false };

/* יוצר 10 שאלות של מילה כתובה: כל 5 הצלילים לפחות פעם אחת, בלי מילה חוזרת,
   ואף פעם לא שם של סימן ניקוד */
function makeQuiz() {
  const sounds = shuffle([...SOUND_KEYS, ...Array.from({ length: ROUND_LENGTH - SOUND_KEYS.length }, () => pickRandom(SOUND_KEYS))]);
  const pools = {};
  SOUND_KEYS.forEach((s) => { pools[s] = shuffle(WORD_BANK[s].filter((e) => !isForbiddenWord(e.word))); });

  return sounds.map((sound) => {
    const others = shuffle(SOUND_KEYS.filter((s) => s !== sound)).slice(0, 3);
    const entry = pools[sound].pop();   // pop – כך מילה לא חוזרת באותו משחק
    return {
      sound,
      word: entry.word,
      speak: entry.speak,
      type: "word",
      options: shuffle([sound, ...others])
    };
  });
}

function startGame2() {
  state.game = 2;
  state.results = [];
  state.run++;
  const screen = $("screen-game2");
  renderStars(screen.querySelector("[data-stars]"), state.results);
  updateProgress(screen);
  g2.questions = makeQuiz();
  g2.index = 0;
  showScreen("screen-game2");
  renderQuestion();
}

const currentQ = () => g2.questions[g2.index];

function renderQuestion() {
  const q = currentQ();
  Object.assign(g2, { wrong: 0, hintLevel: 0, answered: false });
  $("g2-next").hidden = true;
  $("g2-hint").hidden = false;
  $("g2-hint-line").innerHTML = "";
  $("g2-message").className = "message";
  $("g2-message").innerHTML = "";

  $("g2-prompt").textContent = "איזה ניקוד יש במילה?";
  // הגנה כפולה: שם של סימן ניקוד לעולם לא מוצג כשאלה
  if (isForbiddenWord(q.word)) { console.error("מילה אסורה בשאלה:", q.word); return; }
  $("g2-stage").innerHTML = `<div class="q-word">${q.word}</div>`;

  // 4 כפתורי סימן – לצליל עם 2 סימנים מוצגים שניהם
  const box = $("g2-options");
  box.innerHTML = "";
  q.options.forEach((sound) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "option";
    btn.dataset.sound = sound;
    btn.innerHTML = `<span class="signs-pair">${SOUNDS[sound].signs.map(signSVG).join("")}</span><span class="sign-name">${soundSignNames(sound)}</span>`;
    btn.addEventListener("click", () => answer(btn));
    box.append(btn);
  });
}

/* שמות הסימנים שבאמת מופיעים במילה, למשל "קָמָץ וגם פַּתָּח" */
function wordSignNames(word) {
  return [...new Set(getSignKeysInWord(word).map((k) => SIGNS[k].name))].map(nq).join(" וגם ");
}

function answer(btn) {
  if (g2.answered) return;
  const q = currentQ();
  const chosen = btn.dataset.sound;

  if (chosen === q.sound) {
    g2.answered = true;
    btn.classList.remove("wrong");
    btn.classList.add("correct");
    $("g2-options").querySelectorAll(".option").forEach((b) => { b.disabled = true; });
    sfx("correct");
    const label = nq(SOUNDS[q.sound].label);
    showMessage($("g2-message"), `כל הכבוד! במילה ${nq(q.word)} יש ${wordSignNames(q.word)} – ${label} 🎉`, "ok");
    later(300, () => speak(q.speak));   // מקריאים לפי שדה ה-speak
    awardStar($("screen-game2"), btn, g2.wrong === 0);
    $("g2-hint").hidden = true;
    $("g2-next").textContent = g2.index === ROUND_LENGTH - 1 ? "לסיכום 🏁" : "לשאלה הבאה";
    $("g2-next").hidden = false;
    return;
  }

  // טעות – רועד בעדינות וצובע בכתום רך, בלי לאפס התקדמות
  g2.wrong++;
  btn.classList.remove("wrong");
  void btn.offsetWidth;
  btn.classList.add("wrong");
  sfx("wrong");
  const picked = `${nq(soundSignNames(chosen))} (${nq(SOUNDS[chosen].label)})`;
  const msg = `בחרתם ${picked}, אבל במילה ${nq(q.word)} שומעים ${nq(SOUNDS[q.sound].label)} – חפשו את הסימן של ${nq(SOUNDS[q.sound].label)} 🔍`;
  showMessage($("g2-message"), msg, "soft");

  // אחרי 2 טעויות – מדגישים בעדינות את התשובה הנכונה
  if (g2.wrong >= 2) $("g2-options").querySelector(`[data-sound="${q.sound}"]`).classList.add("hint-glow");
}

/* איפה נמצאים סימני הניקוד במילה – מתחת, מעל או בתוך הו */
function markPlacement(word) {
  const keys = getSignKeysInWord(word);
  const where = [];
  if (keys.some((k) => !["holam", "holamMale", "shuruk"].includes(k))) where.push("below");
  if (keys.some((k) => k === "holam" || k === "holamMale")) where.push("above");
  if (keys.includes("shuruk")) where.push("inside");
  return where;
}

/* רמז במשחק 2 */
function hintGame2() {
  const q = currentQ();
  if (g2.answered) return;
  const level = g2.hintLevel++ % 2;
  const anchorLine = `💡 השוו למילה ${nq(SOUNDS[q.sound].anchor)}`;

  if (level === 1) {
    $("g2-hint-line").innerHTML = anchorLine;
    return;
  }
  // מגדילים את המילה ומראים איפה הסימנים
  const wordEl = $("g2-stage").querySelector(".q-word");
  const where = markPlacement(q.word);
  wordEl.classList.add("big", "mark-" + where[0]);
  const text = { below: "מתחת לאותיות", above: "מעל האותיות", inside: "בתוך האות ו" };
  $("g2-hint-line").innerHTML = `💡 חפשו את הנקודות והקווים ${where.map((w) => text[w]).join(" וגם ")} 👀`;
}

function nextQuestion() {
  stopSpeech();
  if (g2.index >= ROUND_LENGTH - 1) { showSummary(); return; }
  g2.index++;
  renderQuestion();
}

/* =========================================================
   מסך סיכום
   ========================================================= */

function showSummary() {
  stopSpeech();
  const gold = state.results.filter((r) => r === "gold").length;
  let title;
  if (gold >= 9) title = "🏆 אלוף הניקוד!";
  else if (gold >= 6) title = "🌟 מצוין! אוזן וקריאה נהדרות!";
  else if (gold >= 3) title = "👍 יפה מאוד! ממשיכים להתאמן!";
  else title = "💪 כל הכבוד שסיימת! נתרגל שוב ונשתפר!";

  $("sum-title").textContent = title;
  renderStars($("sum-stars"), state.results);
  $("sum-line").innerHTML = `ענית נכון בניסיון הראשון על ${num(gold)} מתוך ${num(ROUND_LENGTH)}`;
  renderReminder();
  showScreen("screen-summary");
  sfx("end");
  if (gold >= 9) later(300, launchConfetti);
}

/* כרטיס התזכורת: סימן, שם, צליל ומילת עוגן לכל אחד מחמשת הצלילים */
function renderReminder() {
  const box = $("sum-reminder");
  box.innerHTML = "";
  SOUND_KEYS.forEach((sound, i) => {
    const s = SOUNDS[sound];
    const item = document.createElement("div");
    item.className = "rem-item";
    item.style.setProperty("--c", s.color);
    item.style.animationDelay = i * 0.08 + "s";
    item.innerHTML = `
      <span class="signs-pair rem-signs">${s.signs.map(signSVG).join("")}</span>
      <span class="sign-name rem-name">${soundSignNames(sound)}</span>
      <span class="rem-sound">${s.label}</span>
      <span class="rem-anchor">כמו ${nq(s.anchor)}</span>
      <button type="button" class="speak-btn" aria-label="השמעה">🔊</button>`;
    const btn = item.querySelector(".speak-btn");
    btn.addEventListener("click", () => speakParts([soundSpeech(sound, !!speech.enVoice), { text: speakTextOf(s.anchor), lang: "he-IL" }], { el: btn }));
    box.append(item);
  });
}

/* =========================================================
   בדיקה עצמית – רצה בטעינה, התוצאות בקונסול
   ========================================================= */

function selfTest() {
  const failures = [];
  let checks = 0;
  const check = (ok, text) => { checks++; if (!ok) failures.push(text); };
  const allWords = [];

  // 1. מאגר המילים
  SOUND_KEYS.forEach((sound) => {
    const words = WORD_BANK[sound] || [];
    check(words.length >= 20, `בקבוצה ${sound} יש רק ${words.length} מילים`);
    words.forEach((entry) => {
      const w = entry.word;
      allWords.push(w);
      check(typeof entry.speak === "string" && entry.speak.trim() !== "", `למילה ${w} אין טקסט הקראה (speak)`);
      check(!isForbiddenWord(w), `המילה ${w} היא שם של סימן ניקוד או מונח קשור`);
      check(/[ִ-ּ]/.test(w), `אין ניקוד במילה ${w}`);
      const sounds = getVowelSounds(w);
      check(sounds.length === 1 && sounds[0] === sound, `getVowelSounds(${w}) = [${sounds}] ולא [${sound}]`);
      const bad = findForbiddenMark(w);
      check(!bad, `במילה ${w} יש ${bad}`);
      // כל ש מסומנת בנקודת שין או שין שמאלית
      splitLetters(w).forEach(({ letter, marks }) => {
        if (letter === "ש") check(marks.includes("ׁ") || marks.includes("ׂ"), `ש בלי נקודה במילה ${w}`);
      });
    });
  });
  check(new Set(allWords).size === allWords.length,
    "מילים כפולות: " + allWords.filter((w, i) => allWords.indexOf(w) !== i).join(", "));
  SOUND_KEYS.forEach((s) => check(WORD_BANK[s].some((e) => e.word === SOUNDS[s].anchor), `מילת העוגן ${SOUNDS[s].anchor} חסרה במאגר`));
  // בדיקת הרשימה האסורה עצמה: שמות הסימנים מזוהים בכל כתיב, עם ניקוד ובלי
  ["חִירִיק", "שׁוּרוּק", "קֻבּוּץ", "קָמָץ", "פַּתָּח", "חוֹלָם", "צֵירֵה", "סֶגּוֹל", "שְׁוָא", "דָּגֵשׁ", "נִקּוּד", "ניקוד"]
    .forEach((n) => check(isForbiddenWord(n), `isForbiddenWord לא זיהה את ${n}`));
  // צליל I: "E" בקול אנגלי, ו"אי" בעברית כגיבוי; שאר הצלילים לא השתנו
  check(SPOKEN.I.text === "E" && /^en/.test(SPOKEN.I.lang), `צליל I צריך להיות "E" בקול אנגלי, ולא "${SPOKEN.I.text}" (${SPOKEN.I.lang})`);
  check(SPOKEN.I.fallback && SPOKEN.I.fallback.text === "אי" && SPOKEN.I.fallback.lang === "he-IL", "לצליל I אין גיבוי \"אי\" בעברית");
  check(soundSpeech("I", true).text === "E" && /^en/.test(soundSpeech("I", true).lang), "עם קול אנגלי, צליל I לא מוקרא כ-E באנגלית");
  check(soundSpeech("I", false).text === "אי" && soundSpeech("I", false).lang === "he-IL", "בלי קול אנגלי, צליל I לא עובר ל\"אי\" בעברית");
  const expected = { A: "אָה", O: "אוֹ", U: "אוּ", E: "אֶה" };
  Object.keys(expected).forEach((k) => {
    [true, false].forEach((en) => {
      const sp = soundSpeech(k, en);
      check(sp.text === expected[k] && sp.lang === "he-IL", `הצליל ${k} השתנה: "${sp.text}" (${sp.lang})`);
    });
  });

  // 2. לוחות משחק 1
  for (let i = 0; i < 300; i++) {
    const b1 = makeBoard();
    const prev = {};
    b1.signCards.forEach(({ sound, sign }) => { prev[sound] = sign; });
    const b2 = makeBoard(prev);
    [b1, b2].forEach((b) => {
      check(new Set(b.soundOrder).size === 5 && b.soundOrder.length === 5, "לוח בלי 5 צלילים שונים");
      SOUND_KEYS.forEach((s) => check(b.signCards.filter((c) => c.sound === s).length === 1, `לצליל ${s} אין בדיוק כרטיס סימן אחד`));
      b.signCards.forEach((c) => check(SIGNS[c.sign].sound === c.sound, `הסימן ${c.sign} לא שייך לצליל ${c.sound}`));
    });
    SOUND_KEYS.forEach((s) => {
      if (SOUNDS[s].signs.length > 1) check(b2.signCards.find((c) => c.sound === s).sign !== prev[s], `הלוח השני לא החליף צורה לצליל ${s}`);
    });
  }

  // 3. 500 משחקים של משחק 2
  for (let i = 0; i < 500; i++) {
    const quiz = makeQuiz();
    check(quiz.length === ROUND_LENGTH, "משחק 2 בלי 10 שאלות");
    check(SOUND_KEYS.every((s) => quiz.some((q) => q.sound === s)), "לא כל 5 הצלילים הופיעו");
    check(new Set(quiz.map((q) => q.word)).size === quiz.length, "מילה חוזרת באותו משחק");
    quiz.forEach((q) => {
      check(q.options.length === 4 && new Set(q.options).size === 4, "שאלה בלי 4 אפשרויות מצלילים שונים");
      check(q.options.filter((o) => o === q.sound).length === 1, "שאלה בלי תשובה נכונה אחת בדיוק");
      check(WORD_BANK[q.sound].some((e) => e.word === q.word), `המילה ${q.word} לא מקבוצת ${q.sound}`);
      check(q.type === "word", "נוצרה שאלה שאינה מילה כתובה");
      check(!isForbiddenWord(q.word), `שאלה מציגה שם של סימן ניקוד: ${q.word}`);
      check(!!q.speak, `לשאלה ${q.word} אין טקסט הקראה`);
    });
  }


  const total = SOUND_KEYS.map((s) => `${s}: ${WORD_BANK[s].length}`).join(", ");
  if (failures.length === 0) {
    console.log(`%c✅ selfTest: כל ${checks} הבדיקות עברו (${allWords.length} מילים – ${total})`, "color:#2f8a45;font-weight:bold");
  } else {
    console.error(`❌ selfTest: ${failures.length} כשלונות מתוך ${checks} בדיקות`);
    [...new Set(failures)].forEach((f) => console.error(" • " + f));
  }
  return failures.length === 0;
}

/* =========================================================
   מסך בדיקת הקראה נסתר – נפתח עם ?check=1 בסוף הכתובת
   ========================================================= */

function showCheckScreen() {
  const section = document.createElement("section");
  section.id = "screen-check";
  section.className = "screen";
  section.innerHTML = `
    <div class="panel check-panel">
      <h2>בדיקת הקראה 🔊</h2>
      <p class="check-note" id="check-note">לוחצים על 🔊 ליד כל מילה ובודקים שהיא נשמעת נכון. בסוגריים – הטקסט שנשלח להקראה.</p>
      <div class="check-list" id="check-list"></div>
    </div>`;
  document.querySelector(".app").append(section);

  const list = section.querySelector("#check-list");
  // שורה לבדיקה: מילה מוצגת, טקסט הקראה, כפתור השמעה (play – פעולת השמעה מותאמת, לא חובה)
  const addRow = (box, shown, speakText, play = null) => {
    const row = document.createElement("div");
    row.className = "check-row";
    row.innerHTML = `<span class="check-word nq"></span><span class="check-speak"></span><button type="button" class="speak-btn" aria-label="השמעה">🔊</button>`;
    row.querySelector(".check-word").textContent = shown;
    row.querySelector(".check-speak").textContent = "(" + speakText + ")";
    const btn = row.querySelector(".speak-btn");
    btn.addEventListener("click", () => {
      const ok = play ? play(btn) : speak(speakText, { el: btn });
      if (!ok) $("check-note").textContent = "במכשיר הזה אין קול בעברית 📝 – אי אפשר להשמיע.";
    });
    box.append(row);
  };
  const addGroup = (title, color) => {
    const head = document.createElement("div");
    head.className = "check-group";
    head.style.setProperty("--c", color);
    head.innerHTML = title;
    const rows = document.createElement("div");
    rows.className = "check-rows";
    list.append(head, rows);
    return rows;
  };

  // צלילי משחק 1
  const soundsBox = addGroup("5 צלילי התנועה (המשחק \"חבר קו\")", "#5a4bc4");
  SOUND_KEYS.forEach((s) => {
    const sp = SPOKEN[s];
    const langName = (lang) => (lang.startsWith("en") ? "באנגלית" : "בעברית");
    let desc = `${langName(sp.lang)}: ${sp.text}`;
    if (sp.fallback) desc += ` · גיבוי ${langName(sp.fallback.lang)}: ${sp.fallback.text}`;
    addRow(soundsBox, SOUNDS[s].label, desc, (btn) => speakSound(s, { el: btn }));
  });
  // כל מילות המאגר לפי צליל
  SOUND_KEYS.forEach((s) => {
    const box = addGroup(`${nq(SOUNDS[s].label)} – ${soundSignNames(s)} (${WORD_BANK[s].length} מילים)`, SOUNDS[s].color);
    WORD_BANK[s].forEach((e) => addRow(box, e.word, e.speak));
  });
  showScreen("screen-check");
}

/* =========================================================
   אתחול
   ========================================================= */

function init() {
  // סימנים קטנים במסך הפתיחה
  $("start-signs").innerHTML = ["kamatz", "hiriq", "holam", "shuruk", "segol"].map(signSVG).join("");

  // קולות עבריים
  if ("speechSynthesis" in window) {
    loadVoices();
    window.speechSynthesis.addEventListener("voiceschanged", loadVoices);
    setTimeout(() => { speech.checked = true; loadVoices(); }, 2500);
  } else {
    speech.checked = true;
    updateVoiceUI();
  }

  // השתקת אפקטים
  $("mute-btn").addEventListener("click", () => {
    settings.sfx = !settings.sfx;
    $("mute-btn").textContent = settings.sfx ? "🔊" : "🔇";
    $("mute-btn").setAttribute("aria-label", settings.sfx ? "השתקת אפקטים קוליים" : "הפעלת אפקטים קוליים");
  });

  // מתג שמות הניקוד
  $("names-toggle").addEventListener("change", (e) => {
    settings.names = e.target.checked;
    document.body.classList.toggle("no-names", !settings.names);
    requestAnimationFrame(redrawLines);
  });

  // ניווט
  $("btn-start").addEventListener("click", () => {
    getAudio();
    loadVoices();
    showScreen("screen-select");
  });
  $("btn-select-back").addEventListener("click", () => showScreen("screen-start"));
  document.querySelectorAll(".game-card").forEach((card) => {
    card.addEventListener("click", () => {
      getAudio();
      if (card.dataset.game === "1") startGame1(); else startGame2();
    });
  });
  document.querySelectorAll("[data-back]").forEach((b) => b.addEventListener("click", backToSelect));
  $("btn-again").addEventListener("click", () => {
    clearConfetti();
    if (state.game === 1) startGame1(); else startGame2();
  });

  // משחק 1
  const board = $("g1-board");
  board.addEventListener("pointerdown", onBoardPointerDown);
  board.addEventListener("pointermove", onBoardPointerMove);
  board.addEventListener("pointerup", onBoardPointerUp);
  board.addEventListener("pointercancel", onBoardPointerCancel);
  // מקלדת (Enter / רווח) – click בלי עכבר
  board.addEventListener("click", (e) => {
    const item = e.target.closest(".link-item");
    if (item && e.detail === 0 && !item.classList.contains("locked")) { playSoundItem(item); handleTap(item); }
  });
  $("btn-next-board").addEventListener("click", nextBoard);
  $("g1-hint").addEventListener("click", hintGame1);

  // הקווים נשארים מחוברים בשינוי גודל או סיבוב
  window.addEventListener("resize", () => requestAnimationFrame(redrawLines));
  window.addEventListener("orientationchange", () => setTimeout(redrawLines, 300));
  if ("ResizeObserver" in window) new ResizeObserver(() => redrawLines()).observe(board);
  // גיבוי: בדיקה קלה של גודל הלוח, למקרה שאירוע שינוי גודל לא הגיע
  let lastBoardSize = "";
  setInterval(() => {
    if (!$("screen-game1").classList.contains("active")) return;
    const size = board.clientWidth + "x" + board.clientHeight;
    if (size !== lastBoardSize) { lastBoardSize = size; redrawLines(); }
  }, 400);

  // משחק 2
  $("g2-hint").addEventListener("click", hintGame2);
  $("g2-next").addEventListener("click", nextQuestion);

  selfTest();
  if (new URLSearchParams(location.search).get("check") === "1") showCheckScreen();
}

init();
