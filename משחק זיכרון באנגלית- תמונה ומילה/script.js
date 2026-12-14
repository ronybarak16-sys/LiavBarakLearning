/* =========================================================
   משחק זיכרון באנגלית – תמונה ומילה – לוגיקת המשחק
   ========================================================= */

/* ---------------- הגדרות ---------------- */
const PAIRS_PER_ROUND = 8;
const MIN_CATEGORIES = 3;
const MAX_PER_CATEGORY = 3;
const MISMATCH_DELAY = 1000;   // זמן עד שקלפים לא תואמים מתהפכים בחזרה (מ"ש)

const LEVELS = {
  1: { name: "רמה 1 – קל", emoji: "🌱" },
  2: { name: "רמה 2 – בינוני", emoji: "🌟" },
  3: { name: "רמה 3 – קשה", emoji: "🚀" }
};

const settings = { speech: true, sound: true };

/* מצב המשחק הנוכחי */
const game = {
  topic: "mixed",  // "mixed" = לפי רמות, אחרת מזהה נושא מתוך TOPICS
  level: 1,
  words: [],
  cards: [],
  open: [],        // הקלפים הפתוחים בתור הנוכחי (עד 2)
  locked: false,   // נעילה בזמן ששני קלפים לא תואמים מוצגים
  moves: 0,
  pairs: 0,
  finished: false
};

/* המילים של הסבב הקודם בכל רמה – כדי לא לחזור עליהן */
const lastRoundWords = {};   // מפתח: מספר רמה או "topic:<id>"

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

/* עוטף מילה באנגלית ב-span עם dir="ltr" */
function enSpan(text, extraClass = "") {
  const span = document.createElement("span");
  span.className = ("en " + extraClass).trim();
  span.dir = "ltr";
  span.textContent = text;
  return span;
}

/* ---------------- בחירת מילים לסבב ---------------- */

/* בודק שסבב עומד בכל כללי הגיוון */
function isValidRound(words) {
  if (!Array.isArray(words) || words.length !== PAIRS_PER_ROUND) return false;
  if (new Set(words.map((w) => w.word)).size !== words.length) return false;
  const counts = {};
  for (const w of words) counts[w.category] = (counts[w.category] || 0) + 1;
  const cats = Object.keys(counts);
  return cats.length >= MIN_CATEGORIES && cats.every((c) => counts[c] <= MAX_PER_CATEGORY);
}

/* בוחר 8 מילים אקראיות מהרמה, ומנסה שוב עד שכל הכללים מתקיימים.
   קודם מנסים בלי המילים של הסבב הקודם; אם אי אפשר – מכל המאגר. */
function pickWordsForRound(level, avoidWords = []) {
  const bank = WORD_BANK[level];
  const fresh = bank.filter((w) => !avoidWords.includes(w.word));
  const pools = fresh.length >= PAIRS_PER_ROUND * 2 ? [fresh, bank] : [bank];

  for (const pool of pools) {
    for (let attempt = 0; attempt < 500; attempt++) {
      const pick = shuffle(pool).slice(0, PAIRS_PER_ROUND);
      if (isValidRound(pick)) return pick;
    }
  }

  // גיבוי (כמעט אף פעם לא נדרש): בנייה הדרגתית עם הגבלה לכל קטגוריה
  const counts = {};
  const pick = [];
  for (const w of shuffle(bank)) {
    if ((counts[w.category] || 0) < MAX_PER_CATEGORY) {
      pick.push(w);
      counts[w.category] = (counts[w.category] || 0) + 1;
      if (pick.length === PAIRS_PER_ROUND) break;
    }
  }
  return pick;
}

/* כל המילים של נושא מסוים, מכל הרמות */
function getTopicWords(topicId) {
  return Object.values(WORD_BANK).flat().filter((w) => w.category === topicId);
}

/* בוחר 8 מילים אקראיות מנושא אחד (בלי כלל הגיוון בין קטגוריות) */
function pickWordsForTopic(topicId, avoidWords = []) {
  const bank = getTopicWords(topicId);
  const fresh = bank.filter((w) => !avoidWords.includes(w.word));
  const pool = fresh.length >= PAIRS_PER_ROUND ? fresh : bank;
  return shuffle(pool).slice(0, PAIRS_PER_ROUND);
}

/* ---------------- בניית הלוח ---------------- */

/* יוצר 16 קלפים: לכל מילה קלף תמונה וקלף מילה, ומערבב */
function buildBoard(words) {
  const cards = [];
  words.forEach((entry, pairId) => {
    cards.push({ pairId, type: "pic", entry, flipped: false, matched: false });
    cards.push({ pairId, type: "word", entry, flipped: false, matched: false });
  });
  return shuffle(cards).map((card, index) => ({ ...card, index }));
}

/* זוג תקין = תמונה + המילה שלה (לעולם לא שתי תמונות או שתי מילים) */
function isMatch(a, b) {
  return a.pairId === b.pairId && a.type !== b.type;
}

/* מצייר את הקלפים בלוח */
function renderBoard() {
  const board = $("board");
  board.innerHTML = "";

  game.cards.forEach((card) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "card";
    btn.dataset.index = card.index;
    btn.setAttribute("aria-label", "קלף סגור");

    const inner = document.createElement("div");
    inner.className = "card-inner";

    const back = document.createElement("div");
    back.className = "card-face card-back";
    back.innerHTML = '<span class="back-mark">?</span>';

    const front = document.createElement("div");
    if (card.type === "pic") {
      front.className = "card-face card-front pic";
      const emoji = document.createElement("span");
      emoji.className = "card-emoji";
      emoji.textContent = card.entry.emoji;
      front.appendChild(emoji);
    } else {
      front.className = "card-face card-front word";
      front.appendChild(enSpan(card.entry.word, "word-text"));
    }

    inner.append(back, front);
    btn.appendChild(inner);
    btn.addEventListener("click", () => onCardClick(card.index));
    board.appendChild(btn);
  });

  fitAllWords();
}

/* מקטין מילים ארוכות כך שייכנסו לקלף בשורה אחת */
function fitWordText(span) {
  const face = span.parentElement;
  const available = face.clientWidth * 0.86;
  if (!available) return;
  let size = Math.min(face.clientHeight * 0.28, face.clientWidth * 0.26);
  span.style.fontSize = size + "px";
  while (span.offsetWidth > available && size > 8) {
    size -= 1;
    span.style.fontSize = size + "px";
  }
}
function fitAllWords() {
  document.querySelectorAll(".word-text").forEach(fitWordText);
}

/* ---------------- זרימת המשחק ---------------- */

function showScreen(id) {
  document.querySelectorAll(".screen").forEach((s) => s.classList.toggle("active", s.id === id));
  if (id === "screen-game") requestAnimationFrame(fitAllWords);
}

/* מתחיל סבב חדש: לפי רמה (מעורב) או לפי נושא */
function startRound(level, topic = "mixed") {
  game.level = level;
  game.topic = topic;
  const key = topic === "mixed" ? level : "topic:" + topic;
  game.words = topic === "mixed"
    ? pickWordsForRound(level, lastRoundWords[key] || [])
    : pickWordsForTopic(topic, lastRoundWords[key] || []);
  lastRoundWords[key] = game.words.map((w) => w.word);
  game.cards = buildBoard(game.words);
  game.open = [];
  game.locked = false;
  game.moves = 0;
  game.pairs = 0;
  game.finished = false;

  const lv = topic === "mixed" ? LEVELS[level] : TOPICS.find((t) => t.id === topic);
  $("hud-level").textContent = `${lv.name} ${lv.emoji}`;
  $("btn-to-levels").textContent = topic === "mixed" ? "חזרה לבחירת רמה" : "חזרה לבחירת נושא";
  setMessage("", false);
  updateHud();
  clearConfetti();
  showScreen("screen-game");
  renderBoard();
}

function updateHud() {
  $("hud-pairs").textContent = game.pairs;
  $("hud-moves").textContent = game.moves;
}

/* הודעה מעל הלוח. nodes – מערך של מחרוזות או אלמנטים */
function setMessage(nodes, soft) {
  const el = $("message");
  el.innerHTML = "";
  el.classList.toggle("soft", !!soft);
  if (!nodes) return;
  (Array.isArray(nodes) ? nodes : [nodes]).forEach((n) =>
    el.append(typeof n === "string" ? document.createTextNode(n) : n)
  );
  el.classList.remove("pop");
  void el.offsetWidth; // הפעלה מחדש של האנימציה
  el.classList.add("pop");
}

function getCardEl(index) {
  return $("board").querySelector(`.card[data-index="${index}"]`);
}

function setFlipped(card, flipped) {
  card.flipped = flipped;
  const el = getCardEl(card.index);
  el.classList.toggle("flipped", flipped);
  el.setAttribute(
    "aria-label",
    flipped ? (card.type === "pic" ? `תמונה: ${card.entry.he}` : `מילה: ${card.entry.word}`) : "קלף סגור"
  );
}

/* לחיצה על קלף */
function onCardClick(index) {
  const card = game.cards[index];
  if (game.locked || game.finished || card.flipped || card.matched) return;

  setFlipped(card, true);
  playSfx("flip");
  if (card.type === "word") speak(card.entry.word);

  game.open.push(card);
  if (game.open.length < 2) {
    setMessage("", false);
    return;
  }

  // שני קלפים פתוחים = מהלך אחד
  game.moves++;
  updateHud();
  const [a, b] = game.open;
  game.open = [];

  if (isMatch(a, b)) handleMatch(a, b);
  else handleMismatch(a, b);
}

function handleMatch(a, b) {
  a.matched = b.matched = true;
  game.pairs++;
  updateHud();
  [a, b].forEach((c) => getCardEl(c.index).classList.add("matched"));

  const entry = a.entry;
  setTimeout(() => playSfx("match"), 250);
  setMessage(["מצאת זוג! ", enSpan(entry.word), ` = ${entry.he} 🎉`], false);

  // אם קלף המילה נפתח עכשיו – הוא כבר הוקרא; אחרת מקריאים שוב
  if (b.type !== "word") setTimeout(() => speak(entry.word), 350);

  if (game.pairs === PAIRS_PER_ROUND) {
    game.finished = true;
    setTimeout(showWin, 1300);
  }
}

function handleMismatch(a, b) {
  game.locked = true;
  setMessage("נסה שוב 😊", true);
  setTimeout(() => {
    setFlipped(a, false);
    setFlipped(b, false);
    game.locked = false;
  }, MISMATCH_DELAY);
}

/* ---------------- מסך ניצחון ---------------- */

function getWinMessage(moves) {
  if (moves <= 12) return { emoji: "🏆", text: "🏆 זיכרון של אלוף!" };
  if (moves <= 18) return { emoji: "🌟", text: "🌟 מצוין! זיכרון מעולה!" };
  if (moves <= 25) return { emoji: "👍", text: "👍 יפה מאוד!" };
  return { emoji: "💪", text: "💪 כל הכבוד שסיימת! בפעם הבאה תצליח עוד יותר!" };
}

function showWin() {
  const msg = getWinMessage(game.moves);
  $("win-emoji").textContent = msg.emoji;
  $("win-title").textContent = msg.text;
  $("win-moves").textContent = game.moves;

  // רשימת המילים של הסבב
  const list = $("win-words");
  list.innerHTML = "";
  game.words.forEach((entry, i) => {
    const item = document.createElement("div");
    item.className = "win-item";
    item.style.animationDelay = `${0.15 + i * 0.07}s`;

    const emoji = document.createElement("span");
    emoji.className = "win-item-emoji";
    emoji.textContent = entry.emoji;

    const text = document.createElement("span");
    text.className = "win-item-text";
    const he = document.createElement("span");
    he.className = "win-item-he";
    he.textContent = entry.he;
    text.append(enSpan(entry.word, "win-item-en"), he);

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "speak-btn";
    btn.textContent = "🔊";
    btn.setAttribute("aria-label", `הקראת המילה ${entry.word}`);
    btn.addEventListener("click", () => speak(entry.word));

    item.append(emoji, text, btn);
    list.appendChild(item);
  });

  // כפתור "לשחק ברמה הבאה" / "חזרה לבחירת רמה" ברמה 3
  if (game.topic === "mixed") {
    const isTop = game.level === 3;
    $("btn-win-next").textContent = isTop ? "חזרה לבחירת רמה" : "לשחק ברמה הבאה";
    $("win-top-level").hidden = !isTop;
  } else {
    $("btn-win-next").textContent = "לבחור נושא אחר";
    $("win-top-level").hidden = true;
  }

  showScreen("screen-win");
  playSfx("win");
  launchConfetti();
}

/* קונפטי צבעוני */
function launchConfetti() {
  const box = $("confetti");
  clearConfetti();
  const colors = ["#ff8fc8", "#ffd23f", "#8ee59a", "#7cc6ff", "#b58cff", "#ffad5c"];
  for (let i = 0; i < 90; i++) {
    const piece = document.createElement("div");
    piece.className = "confetti-piece";
    piece.style.left = Math.random() * 100 + "vw";
    piece.style.background = colors[i % colors.length];
    piece.style.animationDuration = 2.6 + Math.random() * 2.4 + "s";
    piece.style.animationDelay = Math.random() * 1.2 + "s";
    piece.style.setProperty("--dx", (Math.random() * 160 - 80).toFixed(0) + "px");
    piece.style.setProperty("--rot", (Math.random() * 900 - 450).toFixed(0) + "deg");
    if (i % 3 === 0) piece.style.borderRadius = "50%";
    box.appendChild(piece);
  }
  setTimeout(clearConfetti, 6500);
}
function clearConfetti() {
  $("confetti").innerHTML = "";
}

/* ---------------- הקראה באנגלית (speechSynthesis) ---------------- */

let englishVoice = null;
let voicesChecked = false;

function loadVoices() {
  if (!("speechSynthesis" in window)) {
    englishVoice = null;
    voicesChecked = true;
    updateSpeechUI();
    return;
  }
  const voices = window.speechSynthesis.getVoices();
  const norm = (v) => (v.lang || "").replace("_", "-").toLowerCase();
  englishVoice =
    voices.find((v) => norm(v) === "en-us") ||
    voices.find((v) => norm(v).startsWith("en")) ||
    null;
  if (voices.length) voicesChecked = true;
  updateSpeechUI();
}

function canSpeak() {
  return settings.speech && !!englishVoice;
}

/* מסתיר את כפתורי הרמקול כשאין הקראה */
function updateSpeechUI() {
  document.body.classList.toggle("no-speech", !canSpeak());
  $("speech-note").hidden = !(voicesChecked && !englishVoice);
}

function speak(word) {
  if (!canSpeak()) return;
  try {
    const synth = window.speechSynthesis;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(word);
    u.voice = englishVoice;
    u.lang = englishVoice.lang || "en-US";
    u.rate = 0.85;
    synth.speak(u);
  } catch (e) {
    /* אם ההקראה נכשלת – המשחק ממשיך כרגיל */
  }
}

/* ---------------- אפקטים קוליים (Web Audio API) ---------------- */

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
function tone(freq, start, duration, type = "sine", volume = 0.12, endFreq = null) {
  const ctx = getAudio();
  if (!ctx) return;
  const t = ctx.currentTime + start;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, t + duration);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(volume, t + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + duration + 0.05);
}

function playSfx(name) {
  if (!settings.sound) return;
  if (name === "flip") {
    tone(420, 0, 0.12, "triangle", 0.09, 640);
  } else if (name === "match") {
    tone(660, 0, 0.18, "sine", 0.12);
    tone(880, 0.12, 0.26, "sine", 0.12);
  } else if (name === "win") {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.13, 0.3, "triangle", 0.12));
    tone(1319, 0.55, 0.5, "sine", 0.08);
  }
}

function toggleMute() {
  settings.sound = !settings.sound;
  const btn = $("mute-btn");
  btn.textContent = settings.sound ? "🔊" : "🔇";
  btn.setAttribute("aria-label", settings.sound ? "השתקת צלילים" : "הפעלת צלילים");
}

/* ---------------- בדיקה עצמית (מודפסת לקונסול) ---------------- */

function selfTest() {
  const results = [];
  const check = (name, ok, details = "") => results.push({ name, ok, details });
  const stripVS = (s) => s.replace(/️/g, "");
  const levels = Object.keys(WORD_BANK);

  // 1. שדות מלאים, ואין מילה או אימוג'י כפולים בכל המאגר
  const words = new Map();
  const emojis = new Map();
  const missing = [];
  const dupWords = [];
  const dupEmojis = [];
  levels.forEach((lv) => {
    WORD_BANK[lv].forEach((e) => {
      const ok =
        e && typeof e.word === "string" && /^[a-z]+$/.test(e.word) &&
        typeof e.emoji === "string" && e.emoji.trim() &&
        typeof e.he === "string" && e.he.trim() &&
        typeof e.category === "string" && e.category.trim();
      if (!ok) missing.push(`${lv}:${e && e.word}`);
      if (words.has(e.word)) dupWords.push(`${e.word} (${words.get(e.word)}, ${lv})`);
      else words.set(e.word, lv);
      const em = stripVS(e.emoji || "");
      if (emojis.has(em)) dupEmojis.push(`${e.emoji} (${emojis.get(em)}, ${e.word})`);
      else emojis.set(em, e.word);
    });
  });
  check("כל הרשומות מלאות (word/emoji/he/category)", missing.length === 0, missing.join(", "));
  check("אין מילה כפולה בכל המאגר", dupWords.length === 0, dupWords.join(", "));
  check("אין אימוג'י כפול בכל המאגר", dupEmojis.length === 0, dupEmojis.join(", "));

  // 2. לפחות 30 מילים בכל רמה
  levels.forEach((lv) => {
    const n = WORD_BANK[lv].length;
    check(`רמה ${lv}: לפחות 30 מילים`, n >= 30, `${n} מילים`);
  });

  // 3. pickWordsForRound – 100 הרצות לכל רמה
  levels.forEach((lv) => {
    let bad = 0;
    let repeats = 0;
    let prev = [];
    for (let i = 0; i < 100; i++) {
      const pick = pickWordsForRound(lv, prev);
      if (!isValidRound(pick)) bad++;
      if (pick.some((w) => prev.includes(w.word))) repeats++;
      prev = pick.map((w) => w.word);
    }
    check(`רמה ${lv}: pickWordsForRound עומד בכללי הגיוון (100 הרצות)`, bad === 0, `${bad} כשלים`);
    check(`רמה ${lv}: אין חזרה על מילים מהסבב הקודם`, repeats === 0, `${repeats} חזרות`);
  });

  // 4. כל לוח: 8 תמונות + 8 מילים, וכל זוג ניתן להתאמה
  levels.forEach((lv) => {
    let bad = 0;
    for (let i = 0; i < 50; i++) {
      const board = buildBoard(pickWordsForRound(lv));
      const pics = board.filter((c) => c.type === "pic");
      const wordsOnBoard = board.filter((c) => c.type === "word");
      let ok = board.length === 16 && pics.length === 8 && wordsOnBoard.length === 8;
      pics.forEach((p) => {
        const partners = wordsOnBoard.filter((w) => isMatch(p, w));
        if (partners.length !== 1 || partners[0].entry.word !== p.entry.word) ok = false;
      });
      // שתי תמונות או שתי מילים לעולם לא תואמות
      if (pics.length > 1 && isMatch(pics[0], pics[1])) ok = false;
      if (wordsOnBoard.length > 1 && isMatch(wordsOnBoard[0], wordsOnBoard[1])) ok = false;
      if (!ok) bad++;
    }
    check(`רמה ${lv}: כל לוח תקין (8 תמונות + 8 מילים תואמות)`, bad === 0, `${bad} לוחות שגויים`);
  });

  // 5. כל נושא: לפחות 8 מילים, וכל סבב נושא תקין
  TOPICS.forEach((t) => {
    const n = getTopicWords(t.id).length;
    let bad = 0;
    for (let i = 0; i < 50; i++) {
      const pick = pickWordsForTopic(t.id);
      if (pick.length !== PAIRS_PER_ROUND || new Set(pick.map((w) => w.word)).size !== PAIRS_PER_ROUND ||
          pick.some((w) => w.category !== t.id)) bad++;
    }
    check(`נושא ${t.name}: לפחות ${PAIRS_PER_ROUND} מילים וסבבים תקינים`, n >= PAIRS_PER_ROUND && bad === 0, `${n} מילים, ${bad} כשלים`);
  });

  const failed = results.filter((r) => !r.ok);
  console.groupCollapsed(
    failed.length
      ? `❌ בדיקה עצמית: ${failed.length} מתוך ${results.length} בדיקות נכשלו`
      : `✅ בדיקה עצמית: כל ${results.length} הבדיקות עברו`
  );
  results.forEach((r) => console.log(`${r.ok ? "✅" : "❌"} ${r.name}${r.details ? " – " + r.details : ""}`));
  console.groupEnd();
  if (failed.length) console.warn("בדיקות שנכשלו:", failed);

  window.selfTestResults = { passed: results.length - failed.length, failed: failed.length, results };
  return window.selfTestResults;
}

/* ---------------- אתחול ---------------- */

function init() {
  // הקראה
  loadVoices();
  if ("speechSynthesis" in window) {
    window.speechSynthesis.onvoiceschanged = loadVoices;
    setTimeout(() => { voicesChecked = true; updateSpeechUI(); }, 2000);
  }
  $("speech-toggle").addEventListener("change", (e) => {
    settings.speech = e.target.checked;
    if (!settings.speech && "speechSynthesis" in window) window.speechSynthesis.cancel();
    updateSpeechUI();
  });

  // ניווט
  $("btn-start").addEventListener("click", () => {
    getAudio(); // פותח את ה-AudioContext אחרי פעולת משתמש
    loadVoices();
    showScreen("screen-topics");
  });

  // כרטיסי הנושאים
  const topicList = $("topic-list");
  TOPICS.forEach((t, i) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `topic-card topic-c${i % 5}`;
    btn.dataset.topic = t.id;
    btn.innerHTML = '<span class="topic-emoji"></span><span class="topic-name"></span>';
    btn.querySelector(".topic-emoji").textContent = t.emoji;
    btn.querySelector(".topic-name").textContent = t.name;
    topicList.appendChild(btn);
  });
  document.querySelectorAll(".topic-card").forEach((btn) =>
    btn.addEventListener("click", () => {
      if (btn.dataset.topic === "mixed") showScreen("screen-levels");
      else startRound(1, btn.dataset.topic);
    })
  );
  $("btn-topics-back").addEventListener("click", () => showScreen("screen-start"));

  $("btn-levels-back").addEventListener("click", () => showScreen("screen-topics"));
  document.querySelectorAll(".level-card").forEach((btn) =>
    btn.addEventListener("click", () => startRound(Number(btn.dataset.level)))
  );
  $("btn-new-game").addEventListener("click", () => startRound(game.level, game.topic));
  $("btn-to-levels").addEventListener("click", () =>
    showScreen(game.topic === "mixed" ? "screen-levels" : "screen-topics")
  );
  $("btn-win-new").addEventListener("click", () => startRound(game.level, game.topic));
  $("btn-win-next").addEventListener("click", () => {
    if (game.topic !== "mixed") { clearConfetti(); showScreen("screen-topics"); }
    else if (game.level < 3) startRound(game.level + 1);
    else { clearConfetti(); showScreen("screen-levels"); }
  });
  $("mute-btn").addEventListener("click", toggleMute);

  // התאמת גודל מילים בשינוי גודל מסך ואחרי טעינת הגופנים
  let resizeTimer;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(fitAllWords, 120);
  });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitAllWords);

  selfTest();
}

document.addEventListener("DOMContentLoaded", init);
