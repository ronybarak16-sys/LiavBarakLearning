/* =========================================================
   משחק זיכרון – תמונה ומילה
   ========================================================= */

/* ---------------- הגדרות ---------------- */
const PAIRS_PER_ROUND = 8;
const VOWEL_GROUPS = ["a", "e", "i", "o", "u", "shva"];
const NO_MATCH_DELAY = 1000;   // זמן עד שקלפים לא תואמים מתהפכים בחזרה (מ"ש)

const MATCH_MESSAGES = ["מצאת זוג! 🎉", "כל הכבוד! 🌟", "יופי! ⭐", "מעולה! 👏", "נהדר! 🎈"];
const TRY_AGAIN_MESSAGE = "נסה שוב 😊";

/* ---------------- מצב המשחק ---------------- */
const state = {
  deck: [],            // 16 קלפים: { pairId, type: "pic" | "word", entry, el, flipped, matched }
  open: [],            // הקלפים הפתוחים בתור הנוכחי (עד 2)
  locked: false,       // לוח נעול בזמן ששני קלפים לא תואמים גלויים
  pairsFound: 0,
  moves: 0,
  round: 0,            // מזהה סיבוב – כדי לבטל טיימרים של סיבוב קודם
  lastRoundWords: [],  // מילות הסיבוב הקודם (כדי לא לחזור עליהן)
  muted: false
};

/* =========================================================
   עזרי מאגר המילים
   ========================================================= */

/** ערבוב מערך (Fisher–Yates) – מחזיר עותק חדש */
function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** מזהה את קבוצות התנועה מתוך סימני הניקוד עצמם (לבדיקת התיוג במאגר) */
function detectVowels(word) {
  const MARK_TO_GROUP = {
    "ְ": "shva",
    "ֱ": "e", "ֲ": "a", "ֳ": "o",   // חטפים
    "ִ": "i",
    "ֵ": "e", "ֶ": "e",
    "ַ": "a", "ָ": "a",
    "ֹ": "o", "ֺ": "o",
    "ֻ": "u"
  };
  const found = [];
  const add = g => { if (!found.includes(g)) found.push(g); };

  // מחלקים את המילה ל"צבירים": אות + סימני הניקוד שאחריה
  const clusters = word.match(/[א-ת][֑-ׇ]*/g) || [];
  for (const cl of clusters) {
    const base = cl[0];
    const marks = cl.slice(1);
    let hasVowel = false;
    for (const m of marks) {
      if (MARK_TO_GROUP[m]) { add(MARK_TO_GROUP[m]); hasVowel = true; }
    }
    // שׁוּרוּק: ו עם דגש ובלי תנועה אחרת
    if (base === "ו" && !hasVowel && marks.includes("ּ")) add("u");
  }
  return found;
}

/** מספר האותיות במילה (בלי ניקוד) – לקביעת גודל הגופן בקלף */
function letterCount(word) {
  return (word.match(/[א-ת]/g) || []).length;
}

/* =========================================================
   כללי הגיוון לכל סיבוב
   ========================================================= */

/** בודק סיבוב מוצע. מחזיר מערך של בעיות (ריק = תקין) */
function checkRoundRules(words) {
  const problems = [];
  if (words.length !== PAIRS_PER_ROUND) problems.push(`נבחרו ${words.length} מילים במקום ${PAIRS_PER_ROUND}`);

  if (new Set(words.map(w => w.word)).size !== words.length) problems.push("מילה חוזרת פעמיים");

  const allVowels = new Set(words.flatMap(w => w.vowels));
  if (allVowels.size < 5) problems.push(`רק ${allVowels.size} קבוצות תנועה (צריך לפחות 5)`);

  const mainCount = {};
  words.forEach(w => { mainCount[w.main] = (mainCount[w.main] || 0) + 1; });
  Object.entries(mainCount).forEach(([g, n]) => {
    if (n > 2) problems.push(`${n} מילים עם תנועה ראשית "${g}" (מותר עד 2)`);
  });

  if (!words.some(w => w.vowels.includes("shva"))) problems.push("אין מילה עם שווא");

  const shortCount = words.filter(w => w.syllables === 1).length;
  const longCount = words.filter(w => w.syllables >= 2).length;
  if (shortCount < 1 || longCount < 1) problems.push("אין שילוב של מילים קצרות וארוכות");

  return problems;
}

/**
 * בוחר 8 מילים לסיבוב חדש לפי כללי הגיוון.
 * מנסה שוב ושוב עד שכל הכללים מתקיימים; בהתחלה נמנע ממילים של הסיבוב הקודם.
 */
function pickWordsForRound(previousWords = []) {
  const prevSet = new Set(previousWords.map(w => w.word));
  const MAX_TRIES = 3000;

  for (let attempt = 0; attempt < MAX_TRIES; attempt++) {
    // ב-2/3 הראשונים של הניסיונות – בלי מילים מהסיבוב הקודם
    const avoidPrev = attempt < MAX_TRIES * 2 / 3;
    const pool = shuffle(avoidPrev ? WORD_BANK.filter(w => !prevSet.has(w.word)) : WORD_BANK);

    // בחירה אקראית שמגבילה מראש ל-2 מילים לכל תנועה ראשית
    const chosen = [];
    const mainCount = {};
    for (const w of pool) {
      if ((mainCount[w.main] || 0) >= 2) continue;
      chosen.push(w);
      mainCount[w.main] = (mainCount[w.main] || 0) + 1;
      if (chosen.length === PAIRS_PER_ROUND) break;
    }

    if (checkRoundRules(chosen).length === 0) return chosen;
  }

  console.warn("pickWordsForRound: לא נמצא סיבוב שעומד בכל הכללים – נבחרו מילים אקראיות");
  return shuffle(WORD_BANK).slice(0, PAIRS_PER_ROUND);
}

/* =========================================================
   בדיקת תקינות המאגר (רצה בטעינת הדף)
   ========================================================= */
function validateWords() {
  const problems = [];
  const NIQQUD = /[ְ-ׇ]/;
  const seenWords = new Set();
  const seenEmoji = new Set();

  WORD_BANK.forEach((e, i) => {
    const label = `#${i + 1} ${e.emoji || "?"} ${e.word || "?"}`;

    if (!e.word || !NIQQUD.test(e.word)) problems.push(`${label}: אין ניקוד במילה`);
    if (!e.emoji) problems.push(`${label}: חסר אימוג'י`);
    if (!Array.isArray(e.vowels) || e.vowels.length === 0) problems.push(`${label}: חסרות קבוצות תנועה`);
    if (!VOWEL_GROUPS.includes(e.main)) problems.push(`${label}: תנועה ראשית לא תקינה`);
    if (Array.isArray(e.vowels) && !e.vowels.includes(e.main)) problems.push(`${label}: התנועה הראשית לא נמצאת ברשימת התנועות`);
    if (!(e.syllables >= 1 && e.syllables <= 3)) problems.push(`${label}: מספר הברות לא תקין`);

    if (seenWords.has(e.word)) problems.push(`${label}: המילה מופיעה פעמיים`);
    if (seenEmoji.has(e.emoji)) problems.push(`${label}: האימוג'י מופיע פעמיים`);
    seenWords.add(e.word);
    seenEmoji.add(e.emoji);

    // כל ש צריכה נקודת שׁ (ימין) או שׂ (שמאל)
    if (e.word && /ש(?![֑-ׇ]*[ׁׂ])/.test(e.word)) problems.push(`${label}: חסרה נקודה על ש (שׁ / שׂ)`);
    // אות בג"ד כפ"ת בתחילת מילה מקבלת דגש
    if (e.word && /^[בגדכפת](?![֑-ׇ]*ּ)/.test(e.word)) problems.push(`${label}: חסר דגש באות הראשונה`);

    // השוואת התיוג לניקוד בפועל
    if (e.word && Array.isArray(e.vowels)) {
      const detected = detectVowels(e.word);
      const same = detected.length === e.vowels.length && detected.every(g => e.vowels.includes(g));
      if (!same) problems.push(`${label}: תיוג התנועות [${e.vowels}] לא תואם לניקוד [${detected}]`);
      if (detected[0] !== e.main) problems.push(`${label}: התנועה הראשית "${e.main}" לא תואמת להברה הראשונה "${detected[0]}"`);
    }
  });

  // מספיק מילים לכל תנועה ראשית? (לפחות 4: 2 לסיבוב + 2 חלופות כשנמנעים מהסיבוב הקודם)
  VOWEL_GROUPS.forEach(g => {
    const n = WORD_BANK.filter(w => w.main === g).length;
    if (n < 4) problems.push(`יש רק ${n} מילים עם תנועה ראשית "${g}" (צריך לפחות 4)`);
  });
  if (WORD_BANK.length < 40) problems.push(`במאגר רק ${WORD_BANK.length} מילים (צריך לפחות 40)`);
  if (WORD_BANK.filter(w => w.syllables === 1).length < 4) problems.push("מעט מדי מילים בנות הברה אחת");
  if (WORD_BANK.filter(w => w.vowels.includes("shva")).length < 4) problems.push("מעט מדי מילים עם שווא");

  problems.forEach(p => console.error("מאגר המילים:", p));

  // בדיקה עצמית: 100 סיבובים
  let failed = 0;
  let repeats = 0;
  let prev = [];
  for (let i = 0; i < 100; i++) {
    const words = pickWordsForRound(prev);
    const issues = checkRoundRules(words);
    if (issues.length) { failed++; console.error(`בדיקה עצמית – סיבוב ${i + 1}:`, issues.join(" | ")); }
    if (words.some(w => prev.includes(w))) repeats++;
    prev = words;
  }

  console.log(
    `✅ בדיקת מאגר: ${WORD_BANK.length} מילים, ${problems.length} בעיות. ` +
    `בדיקה עצמית: ${100 - failed}/100 סיבובים תקינים, ${repeats} סיבובים עם מילה מהסיבוב הקודם.`
  );
  return problems.length === 0 && failed === 0;
}

/* =========================================================
   צלילים (Web Audio API – בלי קבצים)
   ========================================================= */
let audioCtx = null;

function getAudio() {
  if (state.muted) return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    audioCtx = new Ctx();
  }
  if (audioCtx.state === "suspended") audioCtx.resume();
  return audioCtx;
}

/** צליל קצר אחד */
function playTone(freq, startAt, duration, type = "sine", volume = 0.18) {
  const ctx = getAudio();
  if (!ctx) return;
  const t = ctx.currentTime + startAt;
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

function soundFlip() {
  const ctx = getAudio();
  if (!ctx) return;
  // "ווש" קטן: צליל שעולה מהר
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(420, t);
  osc.frequency.exponentialRampToValueAtTime(820, t + 0.09);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(0.16, t + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + 0.16);
}

function soundMatch() {
  playTone(659, 0, 0.18, "sine", 0.2);     // מי
  playTone(784, 0.1, 0.18, "sine", 0.2);   // סול
  playTone(1047, 0.2, 0.35, "sine", 0.22); // דו
}

function soundNoMatch() {
  playTone(392, 0, 0.16, "sine", 0.08);
  playTone(330, 0.12, 0.22, "sine", 0.08);
}

function soundWin() {
  const notes = [523, 659, 784, 1047, 784, 1047, 1319];
  notes.forEach((f, i) => playTone(f, i * 0.12, 0.3, "triangle", 0.18));
}

function toggleMute() {
  state.muted = !state.muted;
  const btn = document.getElementById("muteBtn");
  btn.textContent = state.muted ? "🔇" : "🔊";
  btn.setAttribute("aria-label", state.muted ? "הפעלת צלילים" : "השתקת צלילים");
  btn.title = btn.getAttribute("aria-label");
  try { localStorage.setItem("memoryPicWordMuted", state.muted ? "1" : "0"); } catch (e) { /* קובץ מקומי – אפשר להתעלם */ }
}

function loadMuteSetting() {
  try { state.muted = localStorage.getItem("memoryPicWordMuted") === "1"; } catch (e) { state.muted = false; }
  const btn = document.getElementById("muteBtn");
  btn.textContent = state.muted ? "🔇" : "🔊";
}

/* =========================================================
   מסכים
   ========================================================= */
function showScreen(id) {
  document.querySelectorAll(".screen").forEach(s => s.classList.toggle("active", s.id === id));
}

/* =========================================================
   בניית הלוח
   ========================================================= */

/** מתחיל סיבוב חדש: בוחר מילים, מערבב קלפים ומאפס הכול */
function startNewGame() {
  state.round++;
  state.open = [];
  state.locked = false;
  state.pairsFound = 0;
  state.moves = 0;
  clearConfetti();

  const words = pickWordsForRound(state.lastRoundWords);
  state.lastRoundWords = words;

  // כל מילה נותנת שני קלפים: תמונה + מילה
  const cards = [];
  words.forEach((entry, pairId) => {
    cards.push({ pairId, type: "pic", entry });
    cards.push({ pairId, type: "word", entry });
  });
  state.deck = shuffle(cards).map(c => ({ ...c, flipped: false, matched: false, el: null }));

  renderBoard();
  updateStats();
  showMessage("", "");
  showScreen("screen-game");
}

/** יוצר את 16 הקלפים בלוח */
function renderBoard() {
  const board = document.getElementById("board");
  board.innerHTML = "";

  state.deck.forEach((card, index) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "mcard";
    btn.style.setProperty("--i", index);
    btn.setAttribute("aria-label", "קלף הפוך");

    const inner = document.createElement("div");
    inner.className = "mcard-inner";

    const back = document.createElement("div");
    back.className = "face face-back";
    back.innerHTML = '<span class="back-star">★</span>';

    const front = document.createElement("div");
    if (card.type === "pic") {
      front.className = "face face-front face-pic";
      front.innerHTML = `<span class="pic-emoji">${card.entry.emoji}</span>`;
    } else {
      const n = letterCount(card.entry.word);
      const size = n <= 3 ? "len-s" : n <= 5 ? "len-m" : n <= 6 ? "len-l" : "len-xl";
      front.className = `face face-front face-word ${size}`;
      front.innerHTML = `<span class="word-text" lang="he">${card.entry.word}</span>`;
    }

    inner.append(back, front);
    btn.append(inner);
    btn.addEventListener("click", () => onCardClick(index));

    card.el = btn;
    board.append(btn);
  });
}

/** מעדכן את מוני הזוגות והמהלכים */
function updateStats() {
  setCounter("pairsValue", state.pairsFound);
  setCounter("pairsTotal", PAIRS_PER_ROUND);
  setCounter("movesValue", state.moves);
}

/** כותב מספר במונה, ו"מקפיץ" אותו אם השתנה */
function setCounter(id, value) {
  const el = document.getElementById(id);
  if (el.textContent === String(value)) return;
  el.textContent = value;
  el.classList.remove("pop");
  void el.offsetWidth;
  if (value !== 0) el.classList.add("pop");
}

/** הודעה קצרה מעל הלוח */
function showMessage(text, kind) {
  const el = document.getElementById("message");
  el.textContent = text;
  el.className = "message" + (kind ? " " + kind : "");
  if (text) {
    void el.offsetWidth;          // מאתחל את האנימציה
    el.classList.add("show");
  }
}

/* =========================================================
   היפוך והתאמה
   ========================================================= */
function onCardClick(index) {
  const card = state.deck[index];
  // לוח נעול, קלף פתוח או קלף שכבר נמצא – לא קורה כלום
  if (state.locked || card.flipped || card.matched) return;

  flipCard(card, true);
  soundFlip();
  state.open.push(card);

  if (state.open.length === 2) {
    state.moves++;
    updateStats();
    checkPair();
  }
}

function flipCard(card, faceUp) {
  card.flipped = faceUp;
  card.el.classList.toggle("flipped", faceUp);
  card.el.setAttribute("aria-label", faceUp
    ? (card.type === "pic" ? "תמונה" : "מילה: " + card.entry.word)
    : "קלף הפוך");
}

/** בודק את שני הקלפים הפתוחים */
function checkPair() {
  const [a, b] = state.open;
  // התאמה = אותו זוג וסוגים שונים (תמונה + מילה)
  const isMatch = a.pairId === b.pairId && a.type !== b.type;
  const round = state.round;

  if (isMatch) {
    state.open = [];
    state.pairsFound++;
    updateStats();
    setTimeout(() => {
      if (round !== state.round) return;
      [a, b].forEach(c => markMatched(c));
      soundMatch();
      showMessage(MATCH_MESSAGES[Math.floor(Math.random() * MATCH_MESSAGES.length)], "good");
      if (state.pairsFound === PAIRS_PER_ROUND) {
        setTimeout(() => { if (round === state.round) showWinScreen(); }, 1100);
      }
    }, 450); // מחכים שההיפוך יסתיים
  } else {
    state.locked = true;
    setTimeout(() => {
      if (round !== state.round) return;
      showMessage(TRY_AGAIN_MESSAGE, "soft");
      soundNoMatch();
    }, 450);
    setTimeout(() => {
      if (round !== state.round) return;
      flipCard(a, false);
      flipCard(b, false);
      state.open = [];
      state.locked = false;
    }, NO_MATCH_DELAY + 300);
  }
}

/** קלף שנמצא: מסגרת ירוקה, קפיצה ונצנוצים */
function markMatched(card) {
  card.matched = true;
  card.el.classList.add("matched");
  card.el.disabled = true;

  const sparkles = ["✨", "⭐", "✨", "💫"];
  sparkles.forEach((s, i) => {
    const sp = document.createElement("span");
    sp.className = "sparkle";
    sp.textContent = s;
    sp.style.setProperty("--a", `${i * 90 + 45}deg`);
    card.el.append(sp);
    setTimeout(() => sp.remove(), 1000);
  });
}

/* =========================================================
   מסך ניצחון
   ========================================================= */
function getWinResult(moves) {
  if (moves <= 12) return { emoji: "🏆", text: "🏆 זיכרון של אלוף!" };
  if (moves <= 18) return { emoji: "🌟", text: "🌟 מצוין! זיכרון מעולה!" };
  if (moves <= 25) return { emoji: "👍", text: "👍 יפה מאוד!" };
  return { emoji: "💪", text: "💪 כל הכבוד שסיימת! בפעם הבאה תצליח עוד יותר!" };
}

function showWinScreen() {
  const result = getWinResult(state.moves);
  document.getElementById("winEmoji").textContent = result.emoji;
  document.getElementById("winMessage").textContent = result.text;
  document.getElementById("winMoves").textContent = state.moves;
  showScreen("screen-win");
  soundWin();
  launchConfetti();
}

/** קונפטי צבעוני שנופל מלמעלה */
function launchConfetti() {
  const layer = document.getElementById("confetti");
  clearConfetti();
  const colors = ["#ff8fc8", "#ffd23f", "#8fe08a", "#7cc8ff", "#b98cff", "#ff8a6b", "#5fd3c6"];
  const count = window.innerWidth < 600 ? 80 : 140;

  for (let i = 0; i < count; i++) {
    const piece = document.createElement("span");
    piece.className = "confetti-piece" + (Math.random() < 0.3 ? " round" : "");
    piece.style.left = Math.random() * 100 + "vw";
    piece.style.background = colors[i % colors.length];
    piece.style.setProperty("--drift", (Math.random() * 160 - 80) + "px");
    piece.style.setProperty("--rot", (Math.random() * 900 + 360) + "deg");
    piece.style.animationDuration = (2.6 + Math.random() * 2.4) + "s";
    piece.style.animationDelay = (Math.random() * 1.2) + "s";
    layer.append(piece);
  }
  setTimeout(clearConfetti, 6500);
}

function clearConfetti() {
  const layer = document.getElementById("confetti");
  if (layer) layer.innerHTML = "";
}

function goHome() {
  state.round++;          // מבטל טיימרים פתוחים
  clearConfetti();
  showScreen("screen-start");
}

/* =========================================================
   אתחול
   ========================================================= */
function init() {
  validateWords();
  loadMuteSetting();

  document.getElementById("startBtn").addEventListener("click", startNewGame);
  document.getElementById("newGameBtn").addEventListener("click", startNewGame);
  document.getElementById("winNewGameBtn").addEventListener("click", startNewGame);
  document.getElementById("winHomeBtn").addEventListener("click", goHome);
  document.getElementById("muteBtn").addEventListener("click", toggleMute);
}

document.addEventListener("DOMContentLoaded", init);
