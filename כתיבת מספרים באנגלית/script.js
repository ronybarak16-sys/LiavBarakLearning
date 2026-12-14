/* =========================================================
   כתיבת מספרים באנגלית – לוגיקת המשחק
   ========================================================= */

"use strict";

const ROUNDS_PER_GAME = 10;
const ALPHABET = "abcdefghijklmnopqrstuvwxyz".split("");
const VOWELS = ["a", "e", "i", "o", "u"];
const TILE_COLORS = 5;

/* =========================================================
   מספרים למילים
   ========================================================= */
const ONES = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten",
  "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];

/* מספר 1–100 → מילה באנגלית (איות אמריקאי) */
function numberToWord(n) {
  if (!Number.isInteger(n) || n < 1 || n > 100) throw new RangeError("numberToWord: 1–100 only, got " + n);
  if (n === 100) return "one hundred";
  if (n < 20) return ONES[n];
  const tens = Math.floor(n / 10);
  const ones = n % 10;
  return ones ? `${TENS[tens]}-${ONES[ones]}` : TENS[tens];
}

const isSeparator = (ch) => ch === "-" || ch === " ";
const lettersOf = (word) => [...word].filter((ch) => !isSeparator(ch));

/* סוג המספר – לתמהיל בטווח 1–100 */
function numberCategory(n) {
  if (n <= 20) return "basic";
  if (n % 10 === 0) return "tens";
  return "compound";
}

/* פירוק מילה לחלקים (לפי מקף/רווח) עם מיקום ההתחלה של כל חלק */
function wordParts(word) {
  const parts = [];
  let current = "";
  for (let i = 0; i <= word.length; i++) {
    const ch = word[i];
    if (i === word.length || isSeparator(ch)) {
      if (current) parts.push({ text: current, start: i - current.length });
      current = "";
    } else {
      current += ch;
    }
  }
  return parts;
}

/* =========================================================
   עזרי אקראיות
   ========================================================= */
function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const pickRandom = (arr) => arr[Math.floor(Math.random() * arr.length)];
const rangeArr = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
const unique = (arr) => [...new Set(arr)];

/* דגימה בלי החזרה, לפי משקלים */
function weightedSample(items, weightOf, count) {
  const pool = items.slice();
  const out = [];
  while (out.length < count && pool.length) {
    const total = pool.reduce((s, x) => s + weightOf(x), 0);
    let r = Math.random() * total;
    let idx = 0;
    while (idx < pool.length - 1 && (r -= weightOf(pool[idx])) >= 0) idx++;
    out.push(pool.splice(idx, 1)[0]);
  }
  return out;
}

/* =========================================================
   בחירת המספרים למשחק
   ========================================================= */
function pickNumbers(range) {
  if (range === 10) return shuffle(rangeArr(1, 10));
  if (range === 20) return weightedSample(rangeArr(1, 20), (n) => (n > 10 ? 2 : 1), ROUNDS_PER_GAME);

  // 1–100: בערך 30% בסיסיים (1–20), 30% עשרות שלמות, 40% מספרים מורכבים עם מקף
  const all = rangeArr(1, 100);
  const byCat = (cat) => shuffle(all.filter((n) => numberCategory(n) === cat));
  return shuffle([
    ...byCat("basic").slice(0, 3),
    ...byCat("tens").slice(0, 3),
    ...byCat("compound").slice(0, 4),
  ]);
}

/* =========================================================
   מסיחים: אותיות שמתבלבלים ביניהן
   ========================================================= */
const CONFUSE = {
  a: ["e", "o", "u"], b: ["d", "p", "v"], c: ["s", "k", "z"], d: ["t", "b", "p"],
  e: ["i", "a", "y"], f: ["v", "p", "s"], g: ["j", "k", "h"], h: ["k", "f", "t"],
  i: ["e", "y", "a"], j: ["g", "y", "z"], k: ["c", "g", "x"], l: ["r", "i", "e"],
  m: ["n", "w", "u"], n: ["m", "u", "r"], o: ["u", "a", "e"], p: ["b", "d", "f"],
  r: ["l", "w", "u"], s: ["c", "z", "x"], t: ["d", "f", "y"], u: ["o", "a", "w"],
  v: ["f", "w", "b"], w: ["v", "u", "o"], x: ["k", "s", "c"], y: ["i", "e", "u"],
  z: ["s", "c", "x"], q: ["k", "c", "g"],
};

/* אותיות "מיותרות" שילדים נוטים להוסיף למילים מסוימות */
const WORD_EXTRAS = {
  one: ["w"], two: ["u"], four: ["o"], five: ["v"], eight: ["a"], nine: ["y"],
  twelve: ["f"], thirteen: ["e"], fifteen: ["v"], eighteen: ["a", "t"],
  twenty: ["e"], forty: ["u"], fifty: ["v"], eighty: ["a"], ninety: ["i"], hundred: ["a"],
};

/* =========================================================
   מצב 2: אילו אותיות להסתיר (המקומות שבהם טועים)
   אינדקסים בתוך כל חלק של המילה; כל קבוצה = 1 או 2 משבצות חסרות
   ========================================================= */
const TRICKY = {
  one: [[0], [2]],                 // o / e שקטה
  two: [[1]],                      // w שלא שומעים
  three: [[3, 4], [2]],            // ee
  four: [[2]],                     // u
  five: [[1]],                     // i
  six: [[2]],                      // x
  seven: [[2], [3]],               // v / e
  eight: [[2, 3], [2], [3]],       // gh
  nine: [[1], [3]],                // i / e
  ten: [[1]],
  eleven: [[3], [2]],
  twelve: [[4], [1], [4, 5]],      // v / w / ve
  thirteen: [[2], [5, 6]],         // i / ee
  fourteen: [[2], [5, 6]],         // u / ee
  fifteen: [[2], [4, 5]],          // f (לא v) / ee
  sixteen: [[2], [4, 5]],
  seventeen: [[2], [6, 7]],
  eighteen: [[2, 3], [5, 6]],      // gh / ee
  nineteen: [[3], [5, 6]],
  twenty: [[1], [4, 5]],           // w / ty
  thirty: [[2], [4, 5]],
  forty: [[1], [3, 4]],            // o (בלי u) / ty
  fifty: [[2], [3, 4]],
  sixty: [[2], [3, 4]],
  seventy: [[2], [5, 6]],
  eighty: [[2, 3], [4, 5]],
  ninety: [[3], [4, 5]],           // e שנבלעת / ty
  hundred: [[1], [5]],
};

/* בחירת המשבצות החסרות במצב "השלמת אותיות" */
function pickMissing(word) {
  const candidates = [];
  for (const part of wordParts(word)) {
    for (const set of TRICKY[part.text] || []) candidates.push(set.map((i) => part.start + i));
  }
  if (!candidates.length) {
    // גיבוי: התנועה הראשונה במילה
    const idx = [...word].findIndex((ch) => VOWELS.includes(ch));
    candidates.push([idx >= 0 ? idx : 0]);
  }
  return pickRandom(candidates);
}

/* מסיחים לבניית המילה: 2–3 אותיות סבירות שלא במילה */
function pickBuildDistractors(word) {
  const letters = lettersOf(word);
  const inWord = new Set(letters);
  const count = letters.length >= 9 ? 2 : 3;
  const extras = shuffle(wordParts(word).flatMap((p) => WORD_EXTRAS[p.text] || []));
  const confusions = shuffle(unique(letters).flatMap((l) => CONFUSE[l] || []));
  const pool = unique([...extras.slice(0, 1), ...confusions, ...shuffle(VOWELS), ...shuffle(ALPHABET)])
    .filter((l) => !inWord.has(l));
  return pool.slice(0, count);
}

/* מסיחים לאותיות חסרות: אותיות שונות מהתשובה ומזו מזו */
function pickOptionDistractors(correctLetters, count = 3) {
  const exclude = new Set(correctLetters);
  const confusions = shuffle(unique(correctLetters).flatMap((l) => CONFUSE[l] || []));
  const pool = unique([...confusions, ...shuffle(VOWELS), ...shuffle(ALPHABET)])
    .filter((l) => !exclude.has(l));
  return pool.slice(0, count);
}

/* בניית סיבוב אחד: המשבצות והאותיות שבמאגר */
function buildRound(n, mode) {
  const word = numberToWord(n);
  const chars = [...word];
  if (mode === "build") {
    return {
      n, word, mode, missing: [],
      cells: chars.map((ch) => ({ ch, given: isSeparator(ch) })),
      tiles: shuffle([...lettersOf(word), ...pickBuildDistractors(word)]),
    };
  }
  const missing = pickMissing(word);
  const correct = missing.map((i) => chars[i]);
  return {
    n, word, mode, missing,
    cells: chars.map((ch, i) => ({ ch, given: !missing.includes(i) })),
    tiles: shuffle([...correct, ...pickOptionDistractors(correct, 3)]),
  };
}

function generateGame(range, mode) {
  return pickNumbers(range).map((n) => buildRound(n, mode));
}

/* =========================================================
   מצב "חיבור בקו": לוחות של תמונות ומילים
   ========================================================= */
const BOARDS_PER_GAME = 2;
const CARDS_PER_BOARD = 5;
const MATCH_MAX_RANGE = 10;   // חיבור בקו: רק 1–10
const MATCH_EMOJI = ["⭐", "🍎", "🎈", "🐟", "🌸", "🐞", "⚽", "🍓", "🦋", "🚗"];

/* כלל ההגדרות: במצב חיבור בקו משחקים רק עד 10 */
function coerceSettings(settings) {
  const out = { ...settings };
  if (out.mode === "match" && out.range > MATCH_MAX_RANGE) out.range = MATCH_MAX_RANGE;
  return out;
}

/* האם יש בלוח שני מספרים קרובים (הפרש 1 או 2) */
function hasClosePair(nums) {
  return nums.some((a, i) => nums.some((b, j) => i < j && Math.abs(a - b) <= 2));
}

/* משחק שלם: 2 לוחות × 5 מספרים שונים, בלי חזרות, עם זוג קרוב בכל לוח */
function generateMatchGame(range) {
  const r = Math.min(range, MATCH_MAX_RANGE);
  let boards;
  do {
    const nums = pickNumbers(r);
    boards = [nums.slice(0, CARDS_PER_BOARD), nums.slice(CARDS_PER_BOARD, 2 * CARDS_PER_BOARD)];
  } while (!boards.every(hasClosePair));
  const emoji = shuffle(MATCH_EMOJI);
  return boards.map((nums, b) => buildBoard(nums, emoji.slice(b * CARDS_PER_BOARD, (b + 1) * CARDS_PER_BOARD)));
}

/* לוח אחד: סדר התמונות וסדר המילים מעורבבים (ולא זהים) */
function buildBoard(nums, emojis) {
  const items = nums.map((n, i) => ({ n, word: numberToWord(n), emoji: emojis[i] }));
  const pics = shuffle(items);
  let words;
  do { words = shuffle(items); } while (words.every((w, i) => w === pics[i]));
  return { items, pics, words };
}

/* סידור הפריטים: שורות של 5, וכל 2 שורות (10 פריטים) הן קבוצה אחת */
function pictureBlocks(n) {
  const rows = [];
  for (let left = n; left > 0; left -= 5) rows.push(Math.min(5, left));
  const blocks = [];
  for (let i = 0; i < rows.length; i += 2) blocks.push(rows.slice(i, i + 2));
  return blocks;
}

function pictureHTML(n, emoji) {
  return pictureBlocks(n).map((block) =>
    `<div class="pic-block">${block.map((count) =>
      `<div class="pic-row">${`<span class="e">${emoji}</span>`.repeat(count)}</div>`).join("")}</div>`
  ).join("");
}

/* =========================================================
   טקסטים
   ========================================================= */
const en = (text) => `<span dir="ltr" class="en">${text}</span>`;

/* רמז שלב 1: טיפ על התבנית (+ הערות איות מיוחדות) */
function hintTipLines(n, word) {
  const lines = [];
  if (n >= 13 && n <= 19) lines.push(`המספרים ${en("13–19")} נגמרים ב־${en("teen")}, למשל ${en("fourteen")}`);
  else if (n === 100) lines.push(`את ${en("100")} כותבים בשתי מילים: ${en("one hundred")}`);
  else if (n >= 20 && n % 10 === 0) lines.push(`העשרות נגמרות ב־${en("ty")}, למשל ${en("sixty")}`);
  else if (n > 20) lines.push(`מספר כמו ${en("24")} בנוי מעשרות ואחדות עם מקף: ${en("twenty-four")}`);
  else if (n <= 10) lines.push("הקשיבו לצליל הראשון של המילה 👂");

  if (n === 11 || n === 12) lines.push(`${en("twelve")} ו־${en("eleven")} הם מספרים מיוחדים`);
  if (n >= 40 && n <= 49) lines.push(`שימו לב: ${en("forty")} נכתב בלי ${en("u")}!`);
  if (word.includes("eight")) lines.push(`${en("eight")} נכתב עם ${en("gh")} שלא שומעים`);
  return lines;
}

function instructionText() {
  if (state.mode === "build") return "לחצו על האותיות לפי הסדר ובנו את המילה 🧩";
  return currentRound().missing.length === 1 ? "איזו אות חסרה? ✏️" : "השלימו את שתי האותיות החסרות ✏️";
}

const WRONG_TEXT = "בדוק שוב את הצליל של המילה או לחץ על כפתור השמע 🔊";

/* =========================================================
   צלילים (Web Audio) – אפקטים קצרים ורכים
   ========================================================= */
const Sound = {
  ctx: null,
  muted: false,
  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === "suspended") this.ctx.resume();
    return this.ctx;
  },
  tone(freq, start, dur, { type = "sine", vol = 0.1, slideTo = null } = {}) {
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + start;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  },
  play(name) {
    if (this.muted) return;
    const fx = {
      place: () => this.tone(620, 0, 0.09, { type: "triangle", vol: 0.07, slideTo: 820 }),
      correct: () => [523, 659, 784, 1047].forEach((f, i) => this.tone(f, i * 0.09, 0.26, { vol: 0.09 })),
      wrong: () => { this.tone(392, 0, 0.16, { type: "triangle", vol: 0.07 }); this.tone(330, 0.14, 0.24, { type: "triangle", vol: 0.07 }); },
      reveal: () => this.tone(880, 0, 0.18, { vol: 0.06, slideTo: 1175 }),
      end: () => [523, 587, 659, 784, 659, 784, 1047].forEach((f, i) => this.tone(f, i * 0.13, 0.3, { vol: 0.08 })),
    };
    fx[name]?.();
  },
};

/* =========================================================
   הקראה באנגלית (speechSynthesis)
   ========================================================= */
const Speech = {
  voice: null,
  init() {
    if (!("speechSynthesis" in window) || typeof SpeechSynthesisUtterance === "undefined") {
      setSpeechAvailable(false);
      return;
    }
    const pick = () => {
      const voices = window.speechSynthesis.getVoices();
      const norm = (v) => v.lang.replace("_", "-").toLowerCase();
      this.voice =
        voices.find((v) => norm(v) === "en-us" && v.localService) ||
        voices.find((v) => norm(v) === "en-us") ||
        voices.find((v) => norm(v).startsWith("en")) || null;
      setSpeechAvailable(!!this.voice);
    };
    pick();
    window.speechSynthesis.addEventListener?.("voiceschanged", pick);
  },
  speak(text) {
    if (!this.voice) return;
    const synth = window.speechSynthesis;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.voice = this.voice;
    u.lang = this.voice.lang;
    u.rate = 0.8;
    // השהיה קטנה אחרי cancel – עוקף באג בכרום
    setTimeout(() => synth.speak(u), 60);
  },
};

function setSpeechAvailable(ok) {
  document.body.classList.toggle("no-speech", !ok);
}

/* =========================================================
   מצב ורכיבי הדף
   ========================================================= */
const $ = (id) => document.getElementById(id);
const els = {
  screens: { welcome: $("welcomeScreen"), settings: $("settingsScreen"), game: $("gameScreen"), summary: $("summaryScreen") },
  counter: $("counter"), stars: $("stars"),
  modeCards: [...document.querySelectorAll("#modeCards .choice-card")],
  rangeCards: [...document.querySelectorAll("#rangeCards .choice-card")],
  rangeNote: $("rangeNote"),
  numberBox: $("numberBox"),
  matchBoard: $("matchBoard"), matchPics: $("matchPics"), matchWords: $("matchWords"), matchLines: $("matchLines"),
  number: $("number"), speak: $("speakBtn"), hint: $("hintBtn"), clear: $("clearBtn"),
  cells: $("cells"), feedback: $("feedback"), bank: $("bank"),
  summaryTitle: $("summaryTitle"), summaryStars: $("summaryStars"),
  summaryScore: $("summaryScore"), reviewList: $("reviewList"),
  confetti: $("confetti"), mute: $("muteBtn"),
};

const state = {
  range: 10,
  mode: "build",
  playMode: "build", // המצב של המשחק שרץ כרגע
  rounds: [],
  index: 0,
  results: [],       // "gold" / "silver" לכל סיבוב
  cells: [],         // { ch, given, tile, locked, revealed, el }
  tiles: [],         // { letter, cell, el }
  placeOrder: [],    // סדר ההנחה (בשביל Backspace)
  wrongChecks: 0,
  hintLevel: 0,
  revealedCount: 0,
  solved: false,
  busy: false,       // חוסם לחיצות בזמן אנימציה
  token: 0,          // מבטל טיימרים של סיבוב קודם
  screen: "welcome",
};

const currentRound = () => state.rounds[state.index];

/* טיימר שמתבטל אוטומטית אם התחיל סיבוב/משחק חדש */
function later(fn, ms) {
  const token = state.token;
  setTimeout(() => { if (token === state.token) fn(); }, ms);
}

const STAR_SVG = (kind) => {
  const fill   = kind === "gold" ? "#FFD24D" : kind === "silver" ? "#DDE3EE" : "rgba(255,255,255,.6)";
  const stroke = kind === "gold" ? "#E0A800" : kind === "silver" ? "#97A3B8" : "#C9D6E6";
  return `<svg viewBox="0 0 40 40" aria-hidden="true"><path class="star-path" d="M20 3 L25 14.5 L37.5 15.6 L28 24 L30.9 36.4 L20 29.8 L9.1 36.4 L12 24 L2.5 15.6 L15 14.5 Z"
    fill="${fill}" stroke="${stroke}" stroke-width="2.2" stroke-linejoin="round"/></svg>`;
};

/* =========================================================
   מסכים והגדרות
   ========================================================= */
function showScreen(name) {
  state.screen = name;
  Object.entries(els.screens).forEach(([key, screen]) => screen.classList.toggle("is-active", key === name));
}

/* עדכון כרטיסי ההגדרות לפי הבחירה (כולל נעילת 1–100 במצב חיבור בקו) */
function syncSettingsUI() {
  Object.assign(state, coerceSettings({ mode: state.mode, range: state.range }));
  const isMatch = state.mode === "match";
  els.modeCards.forEach((b) => {
    const on = b.dataset.mode === state.mode;
    b.classList.toggle("is-selected", on);
    b.setAttribute("aria-checked", String(on));
  });
  els.rangeCards.forEach((b) => {
    const range = Number(b.dataset.range);
    const on = range === state.range;
    b.disabled = isMatch && range > MATCH_MAX_RANGE;
    b.classList.toggle("is-selected", on);
    b.setAttribute("aria-checked", String(on));
  });
  els.rangeNote.classList.toggle("is-off", !isMatch);
  els.rangeNote.setAttribute("aria-hidden", String(!isMatch));
}

function goToSettings() {
  state.token++;
  if (state.match) state.match.busy = true;
  window.speechSynthesis?.cancel();
  syncSettingsUI();
  showScreen("settings");
}

function renderStars(container, results, currentIndex = -1) {
  container.innerHTML = "";
  for (let i = 0; i < ROUNDS_PER_GAME; i++) {
    const kind = results[i] || "empty";
    const li = document.createElement("li");
    li.className = "star-slot" + (kind === "silver" ? " silver" : "") + (i === currentIndex ? " is-current" : "");
    li.innerHTML = STAR_SVG(kind);
    li.setAttribute("aria-label", kind === "gold" ? "כוכב זהב" : kind === "silver" ? "כוכב כסף" : "עוד לא");
    container.append(li);
  }
}

/* kind: idle / good / oops / hint */
function setFeedback(kind, html, withNext = false, nextLabel = "לסיבוב הבא") {
  const fb = els.feedback;
  fb.className = "feedback" + (kind === "idle" ? "" : " is-" + kind);
  fb.innerHTML = `<span class="feedback-text">${html}</span>`;
  if (withNext) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn next-btn";
    btn.textContent = nextLabel;
    btn.addEventListener("click", goNext);
    fb.append(btn);
  }
  void fb.offsetWidth;
  fb.classList.add("show");
}

/* =========================================================
   מהלך המשחק
   ========================================================= */
function startGame() {
  state.token++;
  els.confetti.innerHTML = "";
  syncSettingsUI();
  state.playMode = state.mode;
  state.index = 0;
  state.results = [];
  applyModeLayout();
  showScreen("game");
  if (state.playMode === "match") {
    startMatchGame();
    return;
  }
  state.rounds = generateGame(state.range, state.mode);
  showRound();
}

/* מראה מסך המשחק: אותיות (מצבים 1–2) או לוח חיבור בקו */
function applyModeLayout() {
  const isMatch = state.playMode === "match";
  els.screens.game.classList.toggle("is-match", isMatch);
  els.matchBoard.hidden = !isMatch;
  els.numberBox.hidden = isMatch;
  els.clear.hidden = isMatch;
  els.cells.hidden = isMatch;
  els.bank.hidden = isMatch;
}

function showRound() {
  state.token++;
  const round = currentRound();
  state.cells = round.cells.map((c) => ({ ch: c.ch, given: c.given, tile: null, locked: false, revealed: false, el: null }));
  state.tiles = round.tiles.map((letter) => ({ letter, cell: null, el: null }));
  state.placeOrder = [];
  state.wrongChecks = 0;
  state.hintLevel = 0;
  state.revealedCount = 0;
  state.solved = false;
  state.busy = false;

  els.counter.innerHTML = `סיבוב ${en(state.index + 1)} מתוך ${en(ROUNDS_PER_GAME)}`;
  renderStars(els.stars, state.results, state.index);

  els.number.textContent = String(round.n);
  els.number.classList.remove("pop");
  void els.number.offsetWidth;
  els.number.classList.add("pop");

  renderCells();
  renderBank();
  els.hint.disabled = false;
  els.clear.disabled = false;
  setFeedback("idle", instructionText());

  // הקראה אוטומטית של המילה בתחילת הסיבוב
  later(() => Speech.speak(round.word), 450);
}

/* ----- ציור המשבצות ----- */
function renderCells() {
  els.cells.innerHTML = "";
  const total = state.cells.length;
  const seps = state.cells.filter((c) => isSeparator(c.ch)).length;
  // רוחב יחסי: אות = 1, מפריד = 0.5, רווח בין משבצות = 0.12
  const denom = (total - seps) + seps * 0.5 + (total - 1) * 0.12;
  els.cells.style.setProperty("--denom", denom.toFixed(3));

  state.cells.forEach((c, i) => {
    let node;
    if (isSeparator(c.ch)) {
      node = document.createElement("div");
      node.className = "cell sep " + (c.ch === "-" ? "hyphen" : "space");
      node.textContent = c.ch === "-" ? "-" : "";
      node.setAttribute("aria-hidden", "true");
    } else if (c.given) {
      node = document.createElement("div");
      node.className = "cell given";
      node.textContent = c.ch;
    } else {
      node = document.createElement("button");
      node.type = "button";
      node.className = "cell slot";
      node.addEventListener("click", () => onCellClick(i));
    }
    node.style.setProperty("--i", i);
    c.el = node;
    els.cells.append(node);
  });
  updateCells();
}

/* מעדכן את תוכן כל המשבצות למילוי + מסמן את המשבצת הבאה */
function updateCells() {
  const next = nextEmptyCell();
  state.cells.forEach((c, i) => {
    if (c.given) return;
    c.el.classList.toggle("is-next", i === next && !state.solved);
    c.el.classList.toggle("locked", c.locked);
    if (c.tile === null) {
      if (c.el.firstChild) c.el.innerHTML = "";
      c.el.setAttribute("aria-label", "משבצת ריקה");
      return;
    }
    const t = state.tiles[c.tile];
    let span = c.el.querySelector(".cell-tile");
    if (!span) {
      span = document.createElement("span");
      c.el.append(span);
    }
    const keepWrong = span.classList.contains("wrong") ? " wrong" : "";
    span.className = `cell-tile c${c.tile % TILE_COLORS}` +
      (c.revealed ? " revealed" : c.locked ? " ok" : keepWrong);
    span.textContent = t.letter;
    c.el.setAttribute("aria-label", c.locked ? `האות ${t.letter}` : `האות ${t.letter} – לחיצה מחזירה אותה`);
  });
}

/* ----- ציור מאגר האותיות ----- */
function renderBank() {
  els.bank.innerHTML = "";
  const round = currentRound();
  els.bank.className = "bank" + (round.mode === "fill" && round.missing.length === 1 ? " bank-options" : "");
  state.tiles.forEach((t, i) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `tile c${i % TILE_COLORS}`;
    btn.textContent = t.letter;
    btn.setAttribute("aria-label", `האות ${t.letter}`);
    btn.addEventListener("click", () => onTileClick(i));
    t.el = btn;
    els.bank.append(btn);
  });
}

/* ----- עזרי מצב ----- */
const isFillable = (c) => !c.given;
function nextEmptyCell() {
  return state.cells.findIndex((c) => isFillable(c) && !c.locked && c.tile === null);
}
const allFilled = () => state.cells.every((c) => !isFillable(c) || c.tile !== null);
const canAct = () => state.screen === "game" && !state.busy && !state.solved;

/* אנימציית "החלקה" של אלמנט מהמיקום הקודם שלו (FLIP) */
function animateFrom(el, fromRect) {
  if (!el || !fromRect || !el.animate) return;
  const to = el.getBoundingClientRect();
  if (!to.width) return;
  const dx = fromRect.left + fromRect.width / 2 - (to.left + to.width / 2);
  const dy = fromRect.top + fromRect.height / 2 - (to.top + to.height / 2);
  const s = fromRect.width / to.width;
  el.animate(
    [{ transform: `translate(${dx}px, ${dy}px) scale(${s})` }, { transform: "translate(0, 0) scale(1)" }],
    { duration: 280, easing: "cubic-bezier(.3, .7, .4, 1)" }
  );
}

/* הנחת אריח במשבצת */
function placeTile(tileIdx, cellIdx, { reveal = false } = {}) {
  const t = state.tiles[tileIdx];
  const c = state.cells[cellIdx];
  const from = t.el.getBoundingClientRect();
  c.tile = tileIdx;
  t.cell = cellIdx;
  if (reveal) {
    c.locked = true;
    c.revealed = true;
  } else {
    state.placeOrder.push(cellIdx);
  }
  t.el.classList.add("used");
  updateCells();
  animateFrom(c.el.querySelector(".cell-tile"), from);
  Sound.play(reveal ? "reveal" : "place");
}

/* החזרת אות ממשבצת למאגר */
function returnTile(cellIdx, animate = true) {
  const c = state.cells[cellIdx];
  if (c.tile === null || c.locked) return;
  const t = state.tiles[c.tile];
  const span = c.el.querySelector(".cell-tile");
  const from = span ? span.getBoundingClientRect() : null;
  if (span) span.remove();
  c.tile = null;
  t.cell = null;
  state.placeOrder = state.placeOrder.filter((i) => i !== cellIdx);
  t.el.classList.remove("used");
  updateCells();
  if (animate) animateFrom(t.el, from);
}

/* אחרי כל הנחה: אם כל המשבצות מלאות – בודקים */
function afterPlace(delay = 330) {
  if (!allFilled()) return;
  state.busy = true;
  later(checkAnswer, delay);
}

function onTileClick(tileIdx) {
  if (!canAct()) return;
  const t = state.tiles[tileIdx];
  if (t.cell !== null) return;
  const target = nextEmptyCell();
  if (target < 0) return;
  placeTile(tileIdx, target);
  afterPlace();
}

function onCellClick(cellIdx) {
  if (!canAct()) return;
  const c = state.cells[cellIdx];
  if (c.tile === null || c.locked) return;
  returnTile(cellIdx);
}

function clearPlaced() {
  if (!canAct()) return;
  state.cells.forEach((c, i) => { if (!c.locked && c.tile !== null) returnTile(i); });
}

/* ----- בדיקת התשובה ----- */
function checkAnswer() {
  const wrong = [];
  state.cells.forEach((c, i) => {
    if (!isFillable(c) || c.locked) return;
    if (state.tiles[c.tile].letter === c.ch) c.locked = true;   // השוואה לפי ערך האות
    else wrong.push(i);
  });
  updateCells();

  if (!wrong.length) { onSolved(); return; }

  state.wrongChecks++;
  Sound.play("wrong");
  wrong.forEach((i) => state.cells[i].el.querySelector(".cell-tile")?.classList.add("wrong"));
  setFeedback("oops", WRONG_TEXT);
  pulseSpeaker();

  later(() => {
    wrong.forEach((i) => returnTile(i));
    state.busy = false;
    // אחרי 3 בדיקות שגויות – חושפים עוד אות בעדינות
    if (state.wrongChecks % 3 === 0 && revealNext()) {
      setFeedback("hint", `${WRONG_TEXT}<span class="line">💡 הוספנו לך אות אחת לעזרה</span>`);
    }
  }, 760);
}

function pulseSpeaker() {
  els.speak.classList.remove("pulse");
  void els.speak.offsetWidth;
  els.speak.classList.add("pulse");
}

/* חשיפת האות הבאה שחסרה (או שגויה) */
function revealNext() {
  const cells = state.cells;
  const tiles = state.tiles;
  const target = cells.findIndex((c) =>
    isFillable(c) && !c.locked && (c.tile === null || tiles[c.tile].letter !== c.ch));
  if (target < 0) return false;
  const ch = cells[target].ch;
  if (cells[target].tile !== null) returnTile(target, false);

  // אריח פנוי עם האות הנכונה, או אריח כזה שהונח במקום לא נכון
  let ti = tiles.findIndex((t) => t.cell === null && t.letter === ch);
  if (ti < 0) ti = tiles.findIndex((t) => t.cell !== null && t.letter === ch && !cells[t.cell].locked && cells[t.cell].ch !== ch);
  if (ti < 0) ti = tiles.findIndex((t) => t.cell !== null && t.letter === ch && !cells[t.cell].locked);
  if (ti < 0) return false;
  if (tiles[ti].cell !== null) returnTile(tiles[ti].cell, false);

  placeTile(ti, target, { reveal: true });
  state.revealedCount++;
  afterPlace(450);
  return true;
}

/* כפתור רמז: טיפ → חשיפת אות → עוד אות... */
function onHint() {
  if (state.playMode === "match") { onMatchHint(); return; }
  if (!canAct()) return;
  state.hintLevel++;
  const round = currentRound();
  const tip = hintTipLines(round.n, round.word).map((l) => `<span class="line">💡 ${l}</span>`).join("");
  if (state.hintLevel === 1) {
    setFeedback("hint", tip);
    return;
  }
  if (revealNext()) {
    setFeedback("hint", `${tip}<span class="line">✨ גילינו אות – היא מסומנת בצהוב</span>`);
  }
}

/* ----- תשובה נכונה ----- */
function onSolved() {
  const round = currentRound();
  state.solved = true;
  state.busy = true;
  const kind = state.wrongChecks === 0 && state.revealedCount === 0 ? "gold" : "silver";
  state.results[state.index] = kind;

  updateCells();
  state.cells.forEach((c) => c.el.classList.add("win"));
  els.bank.classList.add("done");
  els.hint.disabled = true;
  els.clear.disabled = true;

  Sound.play("correct");
  Speech.speak(round.word);
  setFeedback("good", `כל הכבוד! ${en(round.n)} כותבים ${en(round.word)} 🎉`, true);
  flyStar(els.number, kind);
  later(() => { state.busy = false; }, 850);
}

function goNext() {
  if (state.playMode === "match") { nextBoard(); return; }
  if (!state.solved || state.busy) return;
  state.index++;
  if (state.index < ROUNDS_PER_GAME) showRound();
  else showSummary();
}

/* כוכב "עף" מהמספר אל המשבצת שלו במד ההתקדמות */
function flyStar(fromEl, kind, slotIndex = state.index) {
  const slot = els.stars.children[slotIndex];
  if (!slot) return;
  const from = fromEl.getBoundingClientRect();
  const to = slot.getBoundingClientRect();
  const star = document.createElement("div");
  star.className = "flying-star";
  star.innerHTML = STAR_SVG(kind);
  const size = 40;
  star.style.left = from.left + from.width / 2 - size / 2 + "px";
  star.style.top = from.top + from.height / 2 - size / 2 + "px";
  document.body.append(star);
  const dx = to.left + to.width / 2 - (from.left + from.width / 2);
  const dy = to.top + to.height / 2 - (from.top + from.height / 2);
  const scale = (to.width / size) * (kind === "silver" ? 0.78 : 1);
  requestAnimationFrame(() => requestAnimationFrame(() => {
    star.style.transform = `translate(${dx}px, ${dy}px) scale(${scale})`;
    star.style.opacity = "0";
  }));
  setTimeout(() => {
    star.remove();
    if (!slot.isConnected) return;
    slot.className = "star-slot filled" + (kind === "silver" ? " silver" : "");
    slot.innerHTML = STAR_SVG(kind);
    slot.setAttribute("aria-label", kind === "gold" ? "כוכב זהב" : "כוכב כסף");
  }, 820);
}

/* =========================================================
   מצב "חיבור בקו" – לוח, ציור קווים ובדיקה
   ========================================================= */
const SVG_NS = "http://www.w3.org/2000/svg";
const MATCH_WRONG_TEXT = "ספור שוב את הפריטים בתמונה 🔍 אפשר ללחוץ על 🔊 כדי לשמוע את המילה";

const matchBoard = () => state.match.boards[state.match.board];
const matchCanAct = () =>
  state.screen === "game" && state.playMode === "match" && state.match && !state.match.busy && !state.match.boardDone;
const cardFor = (side, n) => (side === "pic" ? els.matchPics : els.matchWords).querySelector(`[data-n="${n}"]`);

function startMatchGame() {
  state.match = {
    boards: generateMatchGame(state.range),
    board: 0,
    missed: new Set(),   // מספרים שהיה בהם חיבור שגוי
    hinted: new Set(),   // מספרים שהרמז הדגיש
    kinds: {},           // n → gold / silver
  };
  showBoard();
}

/* ציור לוח חדש */
function showBoard() {
  state.token++;
  const m = state.match;
  Object.assign(m, {
    connected: new Set(), lines: [], selected: null, drag: null, wrongByWord: {},
    hintLevel: 0, hintN: null, hintLine: null, busy: false, boardDone: false,
  });
  const board = matchBoard();
  els.matchLines.innerHTML = "";
  els.matchPics.innerHTML = "";
  els.matchWords.innerHTML = "";

  board.pics.forEach((it, i) => {
    const card = document.createElement("div");
    card.className = `mcard pic-card d${i % 5}`;
    Object.assign(card.dataset, { side: "pic", n: it.n, color: i % 5 });
    card.style.setProperty("--k", i);
    card.tabIndex = 0;
    card.setAttribute("role", "button");
    card.setAttribute("aria-label", `תמונה ${i + 1}`);
    card.innerHTML = `<div class="pic" dir="ltr">${pictureHTML(it.n, it.emoji)}</div><span class="dot" aria-hidden="true"></span>`;
    els.matchPics.append(card);
  });

  board.words.forEach((it, i) => {
    const card = document.createElement("div");
    const color = (i + 2) % 5;
    card.className = `mcard word-card d${color}`;
    Object.assign(card.dataset, { side: "word", n: it.n, color });
    card.style.setProperty("--k", i);
    card.dir = "ltr";
    card.tabIndex = 0;
    card.setAttribute("role", "button");
    card.setAttribute("aria-label", `המילה ${it.word}`);
    card.innerHTML =
      `<button type="button" class="mword-speak" aria-label="השמעת ${it.word}">🔊</button>` +
      `<span class="mword">${it.word}</span><span class="dot" aria-hidden="true"></span>`;
    card.querySelector(".mword-speak").addEventListener("click", (e) => {
      e.stopPropagation();
      Speech.speak(it.word);
    });
    els.matchWords.append(card);
  });

  els.hint.disabled = false;
  updateMatchCounter();
  renderStars(els.stars, state.results, state.results.length);
  setFeedback("idle", "גררו קו מכל תמונה אל המילה שלה, או לחצו על תמונה ואז על מילה 🔗");
  requestAnimationFrame(() => { layoutPictures(); redrawLines(); });
}

function updateMatchCounter() {
  const m = state.match;
  els.counter.innerHTML =
    `לוח ${en(m.board + 1)} מתוך ${en(BOARDS_PER_GAME)} · חיבורים: ${en(m.connected.size)} מתוך ${en(CARDS_PER_BOARD)}`;
}

/* גודל האימוג'י: אחיד לכל הכרטיסים, לפי הכרטיס עם הכי הרבה פריטים.
   בוחרים בין קבוצות של 10 זו מתחת לזו (אנכי) או זו ליד זו (אופקי) – מה שנותן פריטים גדולים יותר */
function layoutPictures() {
  const card = els.matchPics.querySelector(".pic-card");
  if (!card || !state.match) return;
  const maxN = Math.max(...matchBoard().items.map((it) => it.n));
  const cs = getComputedStyle(card);
  const W = card.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  const H = card.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
  if (W <= 0 || H <= 0) return;
  const U = 1.12, ROW_GAP = 0.1, BLOCK_GAP = 0.5;
  const rows = Math.ceil(maxN / 5);
  const blocks = Math.ceil(rows / 2);
  const cols = Math.min(5, maxN);
  const rowsPerBlock = Math.min(2, rows);
  const vW = cols * U;
  const vH = rows * U + (rows - blocks) * ROW_GAP + (blocks - 1) * BLOCK_GAP;
  const hW = blocks * cols * U + (blocks - 1) * BLOCK_GAP;
  const hH = rowsPerBlock * U + (rowsPerBlock - 1) * ROW_GAP;
  const fv = Math.min(W / vW, H / vH);
  const fh = Math.min(W / hW, H / hH);
  const horizontal = fh > fv * 1.02;
  els.matchBoard.classList.toggle("pics-h", horizontal);
  els.matchBoard.style.setProperty("--emoji", Math.floor(Math.min(horizontal ? fh : fv, 60) * 0.96) + "px");
}

/* ----- קווים ----- */
function dotPoint(card) {
  const d = card.querySelector(".dot").getBoundingClientRect();
  const b = els.matchBoard.getBoundingClientRect();
  return { x: d.left + d.width / 2 - b.left, y: d.top + d.height / 2 - b.top };
}
function boardPoint(clientX, clientY) {
  const b = els.matchBoard.getBoundingClientRect();
  return { x: clientX - b.left, y: clientY - b.top };
}
function curvePath(p1, p2) {
  const dx = (p2.x - p1.x) * 0.45;
  return `M${p1.x.toFixed(1)},${p1.y.toFixed(1)} C${(p1.x + dx).toFixed(1)},${p1.y.toFixed(1)} ` +
         `${(p2.x - dx).toFixed(1)},${p2.y.toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)}`;
}
function makeLine(cls, { animate = false, prepend = false } = {}) {
  const g = document.createElementNS(SVG_NS, "g");
  g.setAttribute("class", "mline " + cls + (animate ? " drawing" : ""));
  for (const part of ["halo", "stroke"]) {
    const p = document.createElementNS(SVG_NS, "path");
    p.setAttribute("class", part);
    if (animate) p.setAttribute("pathLength", "1");
    g.append(p);
  }
  if (prepend) els.matchLines.prepend(g); else els.matchLines.append(g);
  return g;
}
function setLinePath(g, p1, p2) {
  const d = curvePath(p1, p2);
  g.querySelectorAll("path").forEach((p) => p.setAttribute("d", d));
}
function fadeOutLine(g) {
  g.classList.add("fade");
  setTimeout(() => g.remove(), 320);
}

/* מחשב מחדש את כל הקווים לפי מיקום הכרטיסים (שינוי גודל / סיבוב מסך) */
function redrawLines() {
  const m = state.match;
  if (!m || state.playMode !== "match") return;
  m.lines.forEach((l) => setLinePath(l.g, dotPoint(cardFor("pic", l.n)), dotPoint(cardFor("word", l.n))));
  if (m.hintLine && m.hintN !== null) setLinePath(m.hintLine, dotPoint(cardFor("pic", m.hintN)), dotPoint(cardFor("word", m.hintN)));
}

/* ----- בחירה בלחיצה (חלופה לגרירה) ----- */
function selectCard(card) {
  clearSelection();
  state.match.selected = card;
  card.classList.add("selected");
}
function clearSelection() {
  const m = state.match;
  if (m?.selected) m.selected.classList.remove("selected");
  if (m) m.selected = null;
}

function onMatchCardTap(card) {
  if (!matchCanAct() || card.classList.contains("ok")) return;
  const m = state.match;
  const sel = m.selected;
  if (!sel) { selectCard(card); return; }
  if (sel === card) { clearSelection(); return; }
  if (sel.dataset.side === card.dataset.side) { selectCard(card); return; }
  // שני כרטיסים מצדדים שונים: הקו "נמתח" ביניהם באנימציה קצרה
  clearSelection();
  const line = makeLine("l" + sel.dataset.color, { animate: true });
  setLinePath(line, dotPoint(sel), dotPoint(card));
  m.busy = true;
  later(() => {
    m.busy = false;
    line.classList.remove("drawing");
    line.querySelectorAll("path").forEach((p) => p.removeAttribute("pathLength"));
    evaluateConnection(sel, card, line);
  }, 400);
}

/* ----- גרירה (עכבר ומגע, Pointer Events) ----- */
function cardAtPoint(x, y) {
  const el = document.elementFromPoint(x, y);
  const card = el?.closest ? el.closest(".mcard") : null;
  return card && els.matchBoard.contains(card) ? card : null;
}

function onBoardPointerDown(e) {
  if (!matchCanAct() || e.button > 0 || state.match.drag) return;
  if (e.target.closest(".mword-speak")) return;   // הרמקול רק מקריא
  const card = e.target.closest(".mcard");
  if (!card || card.classList.contains("ok")) return;
  e.preventDefault();
  state.match.drag = { card, id: e.pointerId, x0: e.clientX, y0: e.clientY, moved: false, line: null, over: null };
  try { els.matchBoard.setPointerCapture(e.pointerId); } catch (err) { /* לא חובה */ }
}

function onBoardPointerMove(e) {
  const d = state.match?.drag;
  if (!d || e.pointerId !== d.id) return;
  if (!d.moved) {
    if (Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < 8) return;
    d.moved = true;
    clearSelection();
    d.card.classList.add("dragging");
    d.line = makeLine("l" + d.card.dataset.color);
  }
  setLinePath(d.line, dotPoint(d.card), boardPoint(e.clientX, e.clientY));
  const over = cardAtPoint(e.clientX, e.clientY);
  const valid = over && over.dataset.side !== d.card.dataset.side && !over.classList.contains("ok") ? over : null;
  if (valid !== d.over) {
    d.over?.classList.remove("drop-target");
    valid?.classList.add("drop-target");
    d.over = valid;
  }
}

function endDrag(e, cancelled) {
  const m = state.match;
  const d = m?.drag;
  if (!d || e.pointerId !== d.id) return;
  m.drag = null;
  d.card.classList.remove("dragging");
  d.over?.classList.remove("drop-target");
  if (!d.moved) { if (!cancelled) onMatchCardTap(d.card); return; }
  if (!cancelled && d.over && !m.busy && !m.boardDone) evaluateConnection(d.card, d.over, d.line);
  else fadeOutLine(d.line);
}

/* ----- בדיקת חיבור ----- */
function evaluateConnection(a, b, line) {
  const pic = a.dataset.side === "pic" ? a : b;
  const word = pic === a ? b : a;
  setLinePath(line, dotPoint(pic), dotPoint(word));
  const n = Number(pic.dataset.n);
  const nWord = Number(word.dataset.n);
  if (n === nWord) onMatchCorrect(n, pic, word, line);
  else onMatchWrong(n, nWord, pic, word, line);
}

function onMatchCorrect(n, pic, word, line) {
  const m = state.match;
  line.setAttribute("class", "mline ok");
  m.lines.push({ n, g: line });
  [pic, word].forEach((c) => {
    c.classList.remove("selected", "nudge", "hint-pair", "drop-target", "oops");
    c.classList.add("ok");
    c.setAttribute("aria-disabled", "true");
  });
  if (m.hintN === n) clearHintPair();
  m.connected.add(n);

  const kind = m.missed.has(n) || m.hinted.has(n) ? "silver" : "gold";
  m.kinds[n] = kind;
  state.results.push(kind);
  flyStar(word, kind, state.results.length - 1);
  later(() => {
    const next = els.stars.children[state.results.length];
    if (next && !next.classList.contains("filled")) next.classList.add("is-current");
  }, 860);

  const wordText = numberToWord(n);
  Sound.play("correct");
  Speech.speak(wordText);
  updateMatchCounter();
  const msg = `כל הכבוד! ${en(n)} כותבים ${en(wordText)} 🎉`;
  if (m.connected.size === CARDS_PER_BOARD) { onBoardComplete(msg); return; }
  setFeedback("good", msg);
  m.busy = true;
  later(() => { m.busy = false; }, 350);
}

function onMatchWrong(n, nWord, pic, word, line) {
  const m = state.match;
  line.setAttribute("class", "mline wrong");
  pic.classList.add("oops");
  word.classList.add("oops");
  m.missed.add(n);
  m.missed.add(nWord);
  m.wrongByWord[nWord] = (m.wrongByWord[nWord] || 0) + 1;
  Sound.play("wrong");
  setFeedback("oops", MATCH_WRONG_TEXT);
  m.busy = true;
  later(() => {
    line.classList.add("fade");
    pic.classList.remove("oops");
    word.classList.remove("oops");
  }, 480);
  later(() => {
    line.remove();
    m.busy = false;
    // אחרי 2 טעויות עם אותו כרטיס מילה – מדגישים בעדינות את התמונה שלו
    if (m.wrongByWord[nWord] >= 2) {
      const target = cardFor("pic", nWord);
      if (!target.classList.contains("ok")) target.classList.add("nudge");
    }
  }, 800);
}

function onBoardComplete(msg) {
  const m = state.match;
  m.boardDone = true;
  clearSelection();
  clearHintPair();
  els.hint.disabled = true;
  els.matchBoard.querySelectorAll(".mcard").forEach((c) => c.classList.add("celebrate"));
  later(() => Sound.play("reveal"), 380);
  const last = m.board === BOARDS_PER_GAME - 1;
  setFeedback("good", `<span class="line">${msg}</span><span class="line">🌟 השלמת את הלוח!</span>`,
    true, last ? "לסיכום ⭐" : "ללוח הבא");
}

function nextBoard() {
  const m = state.match;
  if (!m || !m.boardDone) return;
  m.board++;
  if (m.board < BOARDS_PER_GAME) showBoard();
  else showSummary();
}

/* ----- רמז ----- */
function onMatchHint() {
  if (!matchCanAct()) return;
  const m = state.match;
  m.hintLevel++;
  const tip = `💡 ספרו בשורות של ${en(5)}: כל שורה מלאה היא ${en(5)}, שתי שורות מלאות הן ${en(10)}`;
  if (m.hintLevel === 1) { setFeedback("hint", tip); return; }
  const remaining = matchBoard().words.filter((w) => !m.connected.has(w.n));
  if (!remaining.length) return;
  const cur = remaining.findIndex((w) => w.n === m.hintN);
  showHintPair(remaining[(cur + 1) % remaining.length].n);
  setFeedback("hint", `<span class="line">${tip}</span><span class="line">✨ הכרטיסים המודגשים בצהוב שייכים זה לזה</span>`);
}

function showHintPair(n) {
  const m = state.match;
  clearHintPair();
  m.hintN = n;
  m.hinted.add(n);
  const pic = cardFor("pic", n);
  const word = cardFor("word", n);
  pic.classList.add("hint-pair");
  word.classList.add("hint-pair");
  m.hintLine = makeLine("hintline", { prepend: true });
  setLinePath(m.hintLine, dotPoint(pic), dotPoint(word));
}

function clearHintPair() {
  const m = state.match;
  els.matchBoard.querySelectorAll(".hint-pair").forEach((c) => c.classList.remove("hint-pair"));
  m.hintLine?.remove();
  m.hintLine = null;
  m.hintN = null;
}

/* רשימת הסיכום: כל המספרים מהמשחק, מהקטן לגדול */
function matchReviewItems() {
  const m = state.match;
  return m.boards.flatMap((b) => b.items)
    .sort((a, b) => a.n - b.n)
    .map((it) => ({ n: it.n, word: it.word, kind: m.kinds[it.n] || "silver" }));
}

/* חיבור אירועים של הלוח */
els.matchBoard.addEventListener("pointerdown", onBoardPointerDown);
els.matchBoard.addEventListener("pointermove", onBoardPointerMove);
els.matchBoard.addEventListener("pointerup", (e) => endDrag(e, false));
els.matchBoard.addEventListener("pointercancel", (e) => endDrag(e, true));
els.matchBoard.addEventListener("keydown", (e) => {
  if (e.key !== "Enter" && e.key !== " ") return;
  if (e.target.closest(".mword-speak")) return;
  const card = e.target.closest(".mcard");
  if (!card) return;
  e.preventDefault();
  onMatchCardTap(card);
});
const relayoutMatch = () => {
  if (state.playMode !== "match" || !state.match) return;
  layoutPictures();
  redrawLines();
  requestAnimationFrame(redrawLines);   // ליתר ביטחון אחרי שהפריסה התייצבה
};
if (window.ResizeObserver) new ResizeObserver(relayoutMatch).observe(els.matchBoard);
window.addEventListener("resize", relayoutMatch);
window.addEventListener("orientationchange", () => setTimeout(relayoutMatch, 250));

/* =========================================================
   מסך סיכום
   ========================================================= */
function summaryTitle(golds) {
  if (golds >= 9) return "🏆 אלוף המספרים באנגלית!";
  if (golds >= 6) return "🌟 מצוין! עבודה נהדרת!";
  if (golds >= 3) return "👍 יפה מאוד! ממשיכים להתאמן!";
  return "💪 כל הכבוד שסיימת! נתרגל שוב ונשתפר!";
}

function showSummary() {
  state.token++;
  const golds = state.results.filter((r) => r === "gold").length;
  els.summaryTitle.textContent = summaryTitle(golds);
  renderStars(els.summaryStars, state.results);
  els.summaryScore.innerHTML =
    `כתבת נכון בניסיון הראשון ${en(golds)} מתוך ${en(ROUNDS_PER_GAME)} מילים`;

  els.reviewList.innerHTML = "";
  const review = state.playMode === "match"
    ? matchReviewItems()
    : state.rounds.map((r, i) => ({ n: r.n, word: r.word, kind: state.results[i] }));
  review.forEach((r) => {
    const li = document.createElement("li");
    li.innerHTML =
      `<span class="review-star">${STAR_SVG(r.kind)}</span>` +
      `<span class="review-row" dir="ltr"><span class="review-num">${r.n}</span><span class="review-word">${r.word}</span></span>`;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "review-speak";
    btn.textContent = "🔊";
    btn.setAttribute("aria-label", `השמעת ${r.word}`);
    btn.addEventListener("click", () => Speech.speak(r.word));
    li.append(btn);
    els.reviewList.append(li);
  });

  showScreen("summary");
  Sound.play("end");
  if (golds >= 9) confetti();
}

function confetti() {
  const colors = ["#FF8A8A", "#FFB870", "#FFE170", "#8FDB8F", "#7EC8F2", "#B99CF0", "#FF8FC0"];
  els.confetti.innerHTML = "";
  for (let i = 0; i < 60; i++) {
    const p = document.createElement("i");
    p.style.left = Math.random() * 100 + "vw";
    p.style.background = colors[i % colors.length];
    p.style.setProperty("--dx", (Math.random() * 30 - 15) + "vw");
    p.style.setProperty("--rot", (Math.random() * 720 - 360) + "deg");
    p.style.animationDuration = 4 + Math.random() * 3 + "s";
    p.style.animationDelay = Math.random() * 1.5 + "s";
    els.confetti.append(p);
  }
  setTimeout(() => { els.confetti.innerHTML = ""; }, 9000);
}

/* =========================================================
   חיבור כפתורים ומקלדת
   ========================================================= */
$("startBtn").addEventListener("click", () => { Sound.ensure(); goToSettings(); });
$("playBtn").addEventListener("click", () => { Sound.ensure(); startGame(); });
$("summaryNewBtn").addEventListener("click", startGame);
$("summarySettingsBtn").addEventListener("click", goToSettings);
$("settingsBtn").addEventListener("click", goToSettings);
$("newGameBtn").addEventListener("click", startGame);
$("homeBtn").addEventListener("click", () => {
  state.token++;
  if (state.match) state.match.busy = true;
  window.speechSynthesis?.cancel();
  showScreen("welcome");
});
els.hint.addEventListener("click", onHint);
els.clear.addEventListener("click", clearPlaced);
els.speak.addEventListener("click", () => Speech.speak(currentRound().word));

// בחירת הגדרות במסך ההגדרות
els.modeCards.forEach((b) => b.addEventListener("click", () => {
  state.mode = b.dataset.mode;
  syncSettingsUI();
}));
els.rangeCards.forEach((b) => b.addEventListener("click", () => {
  if (b.disabled) return;
  state.range = Number(b.dataset.range);
  syncSettingsUI();
}));

els.mute.addEventListener("click", () => {
  Sound.muted = !Sound.muted;
  els.mute.textContent = Sound.muted ? "🔇" : "🔊";
  els.mute.setAttribute("aria-label", Sound.muted ? "הפעלת צלילים" : "השתקת צלילים");
});

// מקלדת: אות → מניחה אריח מתאים, Backspace → מחזירה את האחרונה, Enter → לסיבוב הבא
document.addEventListener("keydown", (e) => {
  if (state.screen !== "game" || e.ctrlKey || e.metaKey || e.altKey) return;
  if (state.playMode === "match") {
    if (e.key === "Enter" && state.match?.boardDone) { e.preventDefault(); goNext(); }
    return;
  }
  if (e.key === "Enter" && state.solved) {
    e.preventDefault();
    goNext();
    return;
  }
  if (e.key === "Backspace") {
    e.preventDefault();
    if (!canAct()) return;
    for (let k = state.placeOrder.length - 1; k >= 0; k--) {
      const ci = state.placeOrder[k];
      if (!state.cells[ci].locked) { returnTile(ci); break; }
    }
    return;
  }
  if (/^[a-z]$/i.test(e.key)) {
    const letter = e.key.toLowerCase();
    const ti = state.tiles.findIndex((t) => t.cell === null && t.letter === letter);
    if (ti >= 0) onTileClick(ti);
  }
});

/* =========================================================
   בדיקה עצמית (רצה בטעינת הדף, תוצאות בקונסול)
   ========================================================= */
const REFERENCE_WORDS = [
  "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten",
  "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty",
  "twenty-one", "twenty-two", "twenty-three", "twenty-four", "twenty-five", "twenty-six", "twenty-seven", "twenty-eight", "twenty-nine", "thirty",
  "thirty-one", "thirty-two", "thirty-three", "thirty-four", "thirty-five", "thirty-six", "thirty-seven", "thirty-eight", "thirty-nine", "forty",
  "forty-one", "forty-two", "forty-three", "forty-four", "forty-five", "forty-six", "forty-seven", "forty-eight", "forty-nine", "fifty",
  "fifty-one", "fifty-two", "fifty-three", "fifty-four", "fifty-five", "fifty-six", "fifty-seven", "fifty-eight", "fifty-nine", "sixty",
  "sixty-one", "sixty-two", "sixty-three", "sixty-four", "sixty-five", "sixty-six", "sixty-seven", "sixty-eight", "sixty-nine", "seventy",
  "seventy-one", "seventy-two", "seventy-three", "seventy-four", "seventy-five", "seventy-six", "seventy-seven", "seventy-eight", "seventy-nine", "eighty",
  "eighty-one", "eighty-two", "eighty-three", "eighty-four", "eighty-five", "eighty-six", "eighty-seven", "eighty-eight", "eighty-nine", "ninety",
  "ninety-one", "ninety-two", "ninety-three", "ninety-four", "ninety-five", "ninety-six", "ninety-seven", "ninety-eight", "ninety-nine", "one hundred",
];

function selfTest() {
  const sections = {};
  const run = (name, fn) => {
    const errors = [];
    const fail = (msg) => { if (errors.length < 15) errors.push(msg); };
    try { fn(fail); } catch (err) { fail("exception: " + err.message); }
    sections[name] = errors;
  };
  const countLetters = (arr) => arr.reduce((m, l) => (m[l] = (m[l] || 0) + 1, m), {});

  run("numberToWord 1–100", (fail) => {
    if (REFERENCE_WORDS.length !== 100) fail("reference table must have 100 words");
    for (let n = 1; n <= 100; n++) {
      if (numberToWord(n) !== REFERENCE_WORDS[n - 1]) fail(`${n}: got "${numberToWord(n)}", expected "${REFERENCE_WORDS[n - 1]}"`);
    }
  });

  run("mode 1 tile bank", (fail) => {
    for (let n = 1; n <= 100; n++) {
      for (let k = 0; k < 30; k++) {
        const r = buildRound(n, "build");
        const need = countLetters(lettersOf(r.word));
        const have = countLetters(r.tiles);
        for (const [l, c] of Object.entries(need)) if ((have[l] || 0) < c) fail(`${r.word}: missing letter ${l}`);
        const extra = r.tiles.length - lettersOf(r.word).length;
        if (extra < 2 || extra > 3) fail(`${r.word}: ${extra} distractors`);
        if (r.tiles.some((l) => !/^[a-z]$/.test(l))) fail(`${r.word}: bad tile in ${r.tiles.join("")}`);
        if (r.cells.some((c) => c.given !== isSeparator(c.ch))) fail(`${r.word}: wrong fixed cells`);
      }
    }
  });

  run("mode 2 missing letters", (fail) => {
    for (let n = 1; n <= 100; n++) {
      for (let k = 0; k < 30; k++) {
        const r = buildRound(n, "fill");
        const m = r.missing;
        if (m.length < 1 || m.length > 2) fail(`${r.word}: ${m.length} missing cells`);
        if (m.some((i) => isSeparator(r.word[i]))) fail(`${r.word}: hides a hyphen/space`);
        if (r.cells.some((c) => isSeparator(c.ch) && !c.given)) fail(`${r.word}: separator not fixed`);
        if (r.cells.filter((c) => !c.given).length !== m.length) fail(`${r.word}: cells/missing mismatch`);
        const expectedSize = m.length === 1 ? 4 : 5;
        if (r.tiles.length !== expectedSize) fail(`${r.word}: ${r.tiles.length} options`);
        const correct = m.map((i) => r.word[i]);
        const have = countLetters(r.tiles);
        const need = countLetters(correct);
        for (const [l, c] of Object.entries(need)) if ((have[l] || 0) < c) fail(`${r.word}: options lack ${l}`);
        for (const [l, c] of Object.entries(have)) {
          const allowed = correct.length === 2 && correct[0] === correct[1] && l === correct[0] ? 2 : 1;
          if (c > allowed) fail(`${r.word}: duplicate option ${l} (${r.tiles.join(",")})`);
        }
      }
    }
  });

  run("500 games per range & mode", (fail) => {
    for (const range of [10, 20, 100]) {
      for (const mode of ["build", "fill"]) {
        const cats = { basic: 0, tens: 0, compound: 0 };
        let teens = 0;
        let total = 0;
        for (let g = 0; g < 500; g++) {
          const game = generateGame(range, mode);
          const nums = game.map((r) => r.n);
          if (nums.length !== ROUNDS_PER_GAME) fail(`${range}/${mode}: ${nums.length} rounds`);
          if (new Set(nums).size !== nums.length) fail(`${range}/${mode}: repeated number in ${nums}`);
          if (nums.some((n) => n < 1 || n > range)) fail(`${range}/${mode}: out of range ${nums}`);
          nums.forEach((n) => { cats[numberCategory(n)]++; if (n > 10) teens++; total++; });
        }
        if (range === 20 && teens / total < 0.55) fail(`1–20: only ${(100 * teens / total).toFixed(1)}% are 11–20`);
        if (range === 100) {
          const share = (c) => cats[c] / total;
          if (Math.abs(share("basic") - 0.3) > 0.05) fail(`1–100 basic ${(100 * share("basic")).toFixed(1)}%`);
          if (Math.abs(share("tens") - 0.3) > 0.05) fail(`1–100 tens ${(100 * share("tens")).toFixed(1)}%`);
          if (Math.abs(share("compound") - 0.4) > 0.05) fail(`1–100 compound ${(100 * share("compound")).toFixed(1)}%`);
        }
      }
    }
  });

  run("line mode: 500 games per range", (fail) => {
    for (const range of [10]) {
      for (let g = 0; g < 500; g++) {
        const game = generateMatchGame(range);
        if (game.length !== BOARDS_PER_GAME) fail(`${range}: ${game.length} boards`);
        const all = [];
        game.forEach((b, bi) => {
          const nums = b.items.map((it) => it.n);
          const tag = `${range} board ${bi + 1} [${nums}]`;
          if (nums.length !== CARDS_PER_BOARD || new Set(nums).size !== nums.length) fail(`${tag}: not 5 different numbers`);
          if (nums.some((n) => n < 1 || n > range)) fail(`${tag}: out of range`);
          if (new Set(b.items.map((it) => it.emoji)).size !== CARDS_PER_BOARD) fail(`${tag}: emoji repeat`);
          if (!hasClosePair(nums)) fail(`${tag}: no pair with a difference of 1–2`);
          const sameSet = (list) => list.length === CARDS_PER_BOARD && list.every((x) => b.items.includes(x));
          if (!sameSet(b.pics) || !sameSet(b.words)) fail(`${tag}: picture/word cards don't match the items`);
          b.items.forEach((it) => {
            if (it.word !== numberToWord(it.n)) fail(`${tag}: word for ${it.n}`);
            const blocks = pictureBlocks(it.n);
            const rows = blocks.flat();
            if (rows.reduce((s2, r) => s2 + r, 0) !== it.n) fail(`${tag}: ${it.n} rows sum`);
            if (rows.some((r, k) => (k < rows.length - 1 ? r !== 5 : r < 1 || r > 5))) fail(`${tag}: ${it.n} not in rows of 5 (${rows})`);
            if (blocks.some((bl) => bl.length > 2)) fail(`${tag}: ${it.n} block of more than 10`);
            const html = pictureHTML(it.n, it.emoji);
            const emojiCount = html.split(`<span class="e">${it.emoji}</span>`).length - 1;
            if (emojiCount !== it.n) fail(`${tag}: picture of ${it.n} shows ${emojiCount}`);
            const rowSizes = (html.match(/<div class="pic-row">.*?<\/div>/g) || [])
              .map((row) => row.split('<span class="e">').length - 1);
            if (rowSizes.join() !== rows.join()) fail(`${tag}: rendered rows ${rowSizes} for ${it.n}`);
          });
          all.push(...nums);
        });
        if (new Set(all).size !== all.length) fail(`${range}: repeated number in game [${all}]`);
        if (range === 10 && all.slice().sort((x, y) => x - y).join() !== rangeArr(1, 10).join()) fail(`1–10: game doesn't use 1–10 once each [${all}]`);
      }
    }
  });

  run("line mode only up to 10", (fail) => {
    for (const range of [20, 100]) {
      if (coerceSettings({ mode: "match", range }).range !== 10) fail(`settings rule doesn't switch 1–${range} to 1–10`);
      if (coerceSettings({ mode: "build", range }).range !== range) fail(`other modes lost 1–${range}`);
      for (let g = 0; g < 100; g++) {
        if (generateMatchGame(range).some((b) => b.items.some((it) => it.n > 10))) fail(`line game (1–${range}) with a number above 10`);
      }
    }
    // ממשק: בחירת חיבור בקו → עובר ל-1–10, והכרטיסים 1–20 ו-1–100 נעולים
    const saved = { mode: state.mode, range: state.range };
    const locked = els.rangeCards.filter((b) => b.dataset.range !== "10");
    for (const range of [20, 100]) {
      state.mode = "match"; state.range = range; syncSettingsUI();
      if (state.range !== 10) fail(`UI did not switch 1–${range} to 1–10`);
      if (locked.some((b) => !b.disabled)) fail("1–20 / 1–100 cards are not disabled");
    }
    Object.assign(state, saved); syncSettingsUI();
    if (locked.some((b) => b.disabled)) fail("range cards still disabled in other modes");
  });

  const failed = Object.values(sections).reduce((s, e) => s + e.length, 0);
  console.groupCollapsed?.(`%cSelf-test: ${failed ? "❌ " + failed + " problem(s)" : "✅ all checks passed"}`,
    `font-weight:bold;color:${failed ? "#c0392b" : "#2E7D4A"}`);
  Object.entries(sections).forEach(([name, errs]) => {
    console.log(`${errs.length ? "❌" : "✅"} ${name}`);
    errs.forEach((e) => console.log("   • " + e));
  });
  console.groupEnd?.();
  window.__selfTestResult = { ok: failed === 0, sections };
  return failed === 0;
}

/* =========================================================
   הפעלה
   ========================================================= */
syncSettingsUI();
Speech.init();
selfTest();
