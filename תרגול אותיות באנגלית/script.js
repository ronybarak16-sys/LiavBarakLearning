/* =========================================================
   ABC – לומדים אותיות באנגלית – לוגיקת המשחק
   ========================================================= */
"use strict";

/* ===================== קבועים ===================== */
const ALPHABET = "abcdefghijklmnopqrstuvwxyz".split("");
const ROUND_LENGTH = 10;
const NEXT_DELAY = 1500;        // מעבר לשאלה הבאה אחרי תשובה נכונה (מ"ש)
const REVEAL_AFTER = 3;         // אחרי 3 טעויות – מדגישים את התשובה הנכונה
const BDPQ = ["b", "d", "p", "q"];

const RANGES = {
  all:       { letters: ALPHABET },
  first:     { letters: ALPHABET.slice(0, 13) },   // a–m
  second:    { letters: ALPHABET.slice(13) },      // n–z
  confusing: { letters: BDPQ }
};

const MODES = {
  match:     { name: "התאמת אות גדולה לקטנה" },
  phonics:   { name: "צליל ואות פותחת" },
  confusing: { name: 'אותיות מבלבלות <bdi dir="ltr" class="en">b d p q</bdi>' }
};

/* קבוצות של אותיות קטנות שנראות דומות */
const SIMILAR_GROUPS = [
  ["b", "d", "p", "q"],
  ["n", "m", "h", "r", "u"],
  ["g", "q", "p", "y"],
  ["i", "l", "j", "t"],
  ["c", "e", "o", "a"],
  ["f", "t", "l"],
  ["u", "v", "w", "y"],
  ["k", "x", "y"]
];

/* שמות האותיות באנגלית – כדי שמנוע הדיבור יגיד את שם האות בבירור */
const LETTER_NAMES = {
  a: "ay", b: "bee", c: "see", d: "dee", e: "ee", f: "ef", g: "jee", h: "aitch",
  i: "eye", j: "jay", k: "kay", l: "el", m: "em", n: "en", o: "oh", p: "pee",
  q: "cue", r: "are", s: "ess", t: "tee", u: "you", v: "vee", w: "double you",
  x: "ex", y: "why", z: "zee"
};

/* תיאור צורת b/d/p/q מנקודת המבט של המתבונן */
const BDPQ_SHAPE = {
  b: { line: "up",   side: "right" },
  d: { line: "up",   side: "left"  },
  p: { line: "down", side: "right" },
  q: { line: "down", side: "left"  }
};

/* ===================== כלי עזר ===================== */
function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}
function unique(arr) {
  return Array.from(new Set(arr));
}
/* עוטף טקסט באנגלית כך שיוצג תמיד משמאל לימין */
function en(text) {
  return '<bdi dir="ltr" class="en">' + text + "</bdi>";
}
function num(n) {
  return '<bdi dir="ltr">' + n + "</bdi>";
}

/* מילים נפוצות (לבדיקת מסיחים במצב 2) */
const KNOWN_WORDS = new Set(
  (typeof COMMON_WORDS !== "undefined" ? COMMON_WORDS : []).concat(WORD_BANK.map(w => w.word))
);

/* ===================== בניית סבב שאלות ===================== */

/* רצף של n פריטים מתוך מאגר: בלי חזרות אם יש מספיק,
   ואחרת – מחזורים מעורבבים (פיזור שווה) בלי אותו פריט פעמיים ברצף */
function buildSequence(pool, n) {
  const out = [];
  while (out.length < n) {
    const cycle = shuffle(pool);
    if (out.length && cycle.length > 1 && cycle[0] === out[out.length - 1]) {
      [cycle[0], cycle[1]] = [cycle[1], cycle[0]];
    }
    for (const item of cycle) {
      if (out.length >= n) break;
      out.push(item);
    }
  }
  return out;
}

/* סידור רשימה עם כפילויות כך ששני פריטים זהים לא יופיעו ברצף */
function arrangeNoAdjacent(items) {
  for (let t = 0; t < 300; t++) {
    const s = shuffle(items);
    if (s.every((x, i) => i === 0 || x !== s[i - 1])) return s;
  }
  // גיבוי: בחירה חמדנית של הפריט הנפוץ ביותר שאינו זהה לקודם
  const counts = {};
  items.forEach(x => { counts[x] = (counts[x] || 0) + 1; });
  const out = [];
  while (out.length < items.length) {
    const last = out[out.length - 1];
    let cands = Object.keys(counts).filter(k => counts[k] > 0 && k !== last);
    if (!cands.length) cands = Object.keys(counts).filter(k => counts[k] > 0);
    cands.sort((a, b) => counts[b] - counts[a]);
    out.push(cands[0]);
    counts[cands[0]]--;
  }
  return out;
}

/* אותיות דומות למראה לאות נתונה */
function similarLetters(letter) {
  const set = new Set();
  SIMILAR_GROUPS.forEach(g => { if (g.includes(letter)) g.forEach(l => set.add(l)); });
  set.delete(letter);
  return Array.from(set);
}
/* אותיות קרובות באלפבית (עד 2 מקומות) */
function nearLetters(letter) {
  const i = ALPHABET.indexOf(letter);
  return ALPHABET.filter((l, j) => j !== i && Math.abs(j - i) <= 2);
}

/* בוחר עד count אותיות מתוך שכבות לפי סדר עדיפות */
function fillFromTiers(answer, tiers, count) {
  const chosen = [];
  for (const tier of tiers) {
    for (const l of tier) {
      if (chosen.length >= count) return chosen;
      if (l !== answer && !chosen.includes(l)) chosen.push(l);
    }
  }
  return chosen;
}

/* מסיחים למצב 1: דומות למראה / קרובות באלפבית, עדיפות לטווח שנבחר */
function matchDistractors(letter, rangeLetters) {
  const inRange = l => rangeLetters.includes(l);
  const similar = similarLetters(letter);
  const near = nearLetters(letter);
  const simIn = shuffle(similar.filter(inRange));
  const tiers = [
    simIn.slice(0, 2),                                        // עד 2 דומות למראה
    shuffle(near.filter(inRange).concat(simIn.slice(2))),     // קרובות באלפבית + שאר הדומות
    shuffle(rangeLetters),                                    // שאר האותיות בטווח
    shuffle(similar.filter(l => !inRange(l))),                // דומות מחוץ לטווח
    shuffle(near.filter(l => !inRange(l))),
    shuffle(ALPHABET)
  ];
  return fillFromTiers(letter, tiers, 3);
}

/* מסיחים למצב 2: אותיות מהטווח, ועדיף כאלה שלא יוצרות מילה אחרת */
function phonicsDistractors(wordObj, rangeLetters) {
  const rest = wordObj.word.slice(1);
  const makesWord = l => KNOWN_WORDS.has(l + rest);
  const inRange = l => rangeLetters.includes(l);
  const tiers = [
    shuffle(rangeLetters.filter(l => !makesWord(l))),
    shuffle(rangeLetters.filter(makesWord)),
    shuffle(ALPHABET.filter(l => !inRange(l) && !makesWord(l))),
    shuffle(ALPHABET)
  ];
  return fillFromTiers(wordObj.letter, tiers, 3);
}

/* יצירת אובייקטי שאלה */
function makeUpperQuestion(mode, letter, options) {
  return { mode, type: "upper", answer: letter, upper: letter.toUpperCase(),
           options: shuffle(options), key: "U:" + letter };
}
function makeListenQuestion(letter) {
  return { mode: "confusing", type: "listen", answer: letter,
           options: shuffle(BDPQ), key: "L:" + letter };
}
function makePhonicsQuestion(mode, wordObj, options) {
  return { mode, type: "phonics", answer: wordObj.letter, word: wordObj.word,
           emoji: wordObj.emoji, rest: wordObj.word.slice(1),
           options: shuffle(options), key: "W:" + wordObj.word };
}

/* מצב 1: אות גדולה → אות קטנה */
function buildMatchRound(rangeLetters) {
  return buildSequence(rangeLetters, ROUND_LENGTH).map(letter =>
    makeUpperQuestion("match", letter, [letter].concat(matchDistractors(letter, rangeLetters))));
}

/* בחירת מילים למצב 2: סבב על פני האותיות כדי לפזר אותן, בלי לחזור על מילה אם אפשר */
function pickPhonicsWords(rangeLetters, n) {
  const groups = rangeLetters
    .map(l => WORD_BANK.filter(w => w.letter === l))
    .filter(g => g.length);
  if (!groups.length) return [];
  let pool = groups.map(g => shuffle(g));
  const out = [];
  while (out.length < n) {
    let avail = shuffle(pool.filter(g => g.length));
    if (!avail.length) {                         // כל המילים נוצלו – מתחילים מחזור חדש
      pool = groups.map(g => shuffle(g));
      continue;
    }
    const last = out[out.length - 1];
    if (last && avail.length > 1 && avail[0][0].letter === last.letter) {
      [avail[0], avail[1]] = [avail[1], avail[0]];
    }
    for (const g of avail) {
      if (out.length >= n) break;
      const prev = out[out.length - 1];
      // אף פעם לא אותה מילה פעמיים ברצף
      if (prev && g[0].word === prev.word && g.length > 1) g.push(g.shift());
      out.push(g.shift());
    }
  }
  return out;
}

/* מצב 2: צליל ואות פותחת */
function buildPhonicsRound(rangeLetters) {
  return pickPhonicsWords(rangeLetters, ROUND_LENGTH).map(w =>
    makePhonicsQuestion("phonics", w, [w.letter].concat(phonicsDistractors(w, rangeLetters))));
}

/* מצב 3: b d p q – שילוב של שלושה סוגי שאלות */
function buildConfusingRound(allowListen) {
  const picLetters = ["b", "d", "p"];       // לשאלות תמונה – מילים שמתחילות ב-b/d/p
  const counts = {};
  if (allowListen) {
    const two = pickRandom(picLetters);
    picLetters.forEach(l => { counts[l] = (l === two ? 2 : 3); });
    counts.q = 2;
  } else {
    picLetters.forEach(l => { counts[l] = 3; });
    counts.q = 1;
  }

  const letters = [];
  BDPQ.forEach(l => { for (let i = 0; i < counts[l]; i++) letters.push(l); });
  const seq = arrangeNoAdjacent(letters);

  // לכל אות – סוגי שאלות שונים כדי שלא תהיה שאלה כפולה
  const typeQueues = {};
  BDPQ.forEach(l => {
    let types;
    if (l === "q") types = allowListen ? ["upper", "listen"] : ["upper"];
    else types = allowListen ? ["upper", "listen", "picture"] : ["upper", "picture", "picture"];
    typeQueues[l] = shuffle(types).slice(0, counts[l]);
  });
  const wordQueues = {};
  picLetters.forEach(l => { wordQueues[l] = shuffle(WORD_BANK.filter(w => w.letter === l)); });

  return seq.map(l => {
    const type = typeQueues[l].shift();
    if (type === "listen") return makeListenQuestion(l);
    if (type === "picture") return makePhonicsQuestion("confusing", wordQueues[l].shift(), BDPQ);
    return makeUpperQuestion("confusing", l, BDPQ);
  });
}

/* יצירת סבב שלם לפי מצב וטווח */
function generateRound(modeKey, rangeKey, opts) {
  const allowListen = !opts || opts.allowListen !== false;
  if (modeKey === "confusing") return buildConfusingRound(allowListen);
  const rangeLetters = (RANGES[rangeKey] || RANGES.all).letters;
  if (modeKey === "phonics") return buildPhonicsRound(rangeLetters);
  return buildMatchRound(rangeLetters);
}

/* ===================== הקראה באנגלית (speechSynthesis) ===================== */
const Speech = {
  supported: typeof window !== "undefined" && "speechSynthesis" in window,
  voice: null,
  checked: false
};

function loadVoices() {
  if (!Speech.supported) { Speech.checked = true; return; }
  const voices = window.speechSynthesis.getVoices() || [];
  const norm = v => (v.lang || "").replace("_", "-").toLowerCase();
  Speech.voice =
    voices.find(v => norm(v) === "en-us" && v.localService) ||
    voices.find(v => norm(v) === "en-us") ||
    voices.find(v => norm(v).startsWith("en")) || null;
  if (voices.length) Speech.checked = true;
  updateSpeechAvailability();
}

/* האם אפשר להקריא כרגע (יש קול אנגלי + המתג פועל) */
function canSpeak() {
  return Speech.supported && !!Speech.voice && state.settings.speech;
}

function speak(text) {
  if (!canSpeak()) return;
  const synth = window.speechSynthesis;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.voice = Speech.voice;
  u.lang = Speech.voice.lang || "en-US";
  u.rate = 0.8;
  u.pitch = 1.05;
  synth.speak(u);
}
function speakLetter(letter) { speak(LETTER_NAMES[letter] || letter); }
function speakQuestion(q) {
  if (q.type === "phonics") speak(q.word);
  else speakLetter(q.answer);
}

/* ===================== אפקטים קוליים (Web Audio) ===================== */
let audioCtx = null;
function getAudioCtx() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    audioCtx = new Ctx();
  }
  if (audioCtx.state === "suspended") audioCtx.resume();
  return audioCtx;
}
function tone(freq, start, dur, type, vol) {
  const ctx = getAudioCtx();
  if (!ctx) return;
  const t0 = ctx.currentTime + start;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type || "sine";
  osc.frequency.setValueAtTime(freq, t0);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol || 0.12, t0 + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}
function playSfx(kind) {
  if (state.muted) return;
  try {
    if (kind === "correct") {
      tone(660, 0, 0.18, "sine", 0.12);
      tone(880, 0.12, 0.28, "sine", 0.12);
    } else if (kind === "wrong") {
      tone(330, 0, 0.18, "triangle", 0.09);
      tone(262, 0.14, 0.25, "triangle", 0.08);
    } else if (kind === "finish") {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.13, 0.35, "sine", 0.1));
    } else if (kind === "click") {
      tone(520, 0, 0.08, "sine", 0.05);
    }
  } catch (e) { /* אין צליל – ממשיכים כרגיל */ }
}

/* ===================== מצב המשחק ===================== */
const state = {
  settings: { mode: "match", range: "all", abc: true, speech: true },
  rangeBeforeLock: "all",
  muted: false,
  questions: [],
  index: 0,
  attempts: 0,       // טעויות בשאלה הנוכחית
  firstTry: 0,       // תשובות נכונות בניסיון הראשון
  locked: false,
  nextTimer: null,
  hintTimer: null
};

const $ = id => document.getElementById(id);

/* ===================== מסכים ===================== */
function showScreen(id) {
  document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));
  const el = $(id);
  // הפעלה מחדש של אנימציית הכניסה
  void el.offsetWidth;
  el.classList.add("active");
}

/* ===================== מסך הגדרות ===================== */
function renderSettings() {
  const s = state.settings;
  document.querySelectorAll(".mode-card").forEach(b => {
    const on = b.dataset.mode === s.mode;
    b.classList.toggle("selected", on);
    b.setAttribute("aria-checked", on);
  });
  const locked = s.mode === "confusing";
  document.querySelectorAll(".range-btn").forEach(b => {
    const on = b.dataset.range === s.range;
    b.classList.toggle("selected", on);
    b.setAttribute("aria-checked", on);
    b.disabled = locked && b.dataset.range !== "confusing";
  });
  $("rangeNote").classList.toggle("hidden", !locked);
  $("toggleAbc").setAttribute("aria-checked", s.abc);
  updateSpeechAvailability();
}

function selectMode(mode) {
  const s = state.settings;
  if (mode === "confusing" && s.mode !== "confusing") {
    state.rangeBeforeLock = s.range;   // נזכור את הטווח הקודם
    s.range = "confusing";
  } else if (mode !== "confusing" && s.mode === "confusing") {
    s.range = state.rangeBeforeLock || "all";
  }
  s.mode = mode;
  renderSettings();
}

function selectRange(range) {
  if (state.settings.mode === "confusing") return;
  state.settings.range = range;
  renderSettings();
}

/* מעדכן את מתג ההקראה ואת כפתורי השמע לפי זמינות קול אנגלי */
function updateSpeechAvailability() {
  if (typeof document === "undefined") return;
  const noVoice = Speech.checked && !Speech.voice;
  const t = $("toggleSpeech");
  if (!t) return;
  t.disabled = noVoice;
  t.setAttribute("aria-checked", state.settings.speech && !noVoice);
  $("voiceNote").classList.toggle("hidden", !noVoice);
  document.querySelectorAll(".audio-btn").forEach(b => b.classList.toggle("hidden", !canSpeak()));
}

/* ===================== מסך תרגול ===================== */
function startGame() {
  clearTimers();
  closeHint();
  const s = state.settings;
  state.questions = generateRound(s.mode, s.range, { allowListen: canSpeak() });
  state.index = 0;
  state.firstTry = 0;
  $("modeName").innerHTML = MODES[s.mode].name;
  $("bedHintBtn").classList.toggle("hidden", s.mode !== "confusing");
  $("abcStrip").classList.toggle("hidden", !s.abc);
  renderAbcStrip();
  showScreen("screen-game");
  renderQuestion();
}

function clearTimers() {
  clearTimeout(state.nextTimer);
  clearTimeout(state.hintTimer);
  state.nextTimer = state.hintTimer = null;
}

/* סרגל Aa Bb ... Zz – אותיות הטווח מודגשות */
function renderAbcStrip() {
  const range = RANGES[state.settings.range].letters;
  $("abcStrip").innerHTML = ALPHABET.map(l =>
    '<span class="abc-cell ' + (range.includes(l) ? "in-range" : "out-range") +
    '" data-l="' + l + '">' + l.toUpperCase() + l + "</span>").join("");
}

function renderProgress() {
  const n = state.index + 1;
  $("progressText").innerHTML = "שאלה " + num(n) + " מתוך " + num(ROUND_LENGTH);
  $("progressFill").style.width = (state.index / ROUND_LENGTH * 100) + "%";
  $("starsSoFar").innerHTML = "⭐ " + num(state.firstTry);
}

function renderQuestion() {
  const q = state.questions[state.index];
  state.attempts = 0;
  state.locked = false;
  renderProgress();
  setFeedback("", "");

  const audioHidden = canSpeak() ? "" : " hidden";
  const audioBtn = (cls, label) =>
    '<button class="btn audio-btn' + cls + audioHidden + '" id="audioBtn" type="button" aria-label="' +
    label + '" title="' + label + '">🔊</button>';

  let prompt = "";
  let html = "";
  if (q.type === "upper") {
    prompt = "איזו אות קטנה מתאימה לאות הגדולה?";
    html = '<div class="item-row">' +
           '<div class="big-letter" dir="ltr">' + q.upper + "</div>" +
           audioBtn("", "השמעת שם האות") + "</div>";
  } else if (q.type === "phonics") {
    prompt = "באיזו אות מתחילה המילה?";
    html = '<div class="big-emoji" aria-hidden="true">' + q.emoji + "</div>" +
           '<div class="item-row">' +
           '<div class="word" dir="ltr"><span class="blank" id="blank">_</span>' + q.rest + "</div>" +
           audioBtn("", "השמעת המילה") + "</div>";
  } else { // listen
    prompt = "איזו אות שמעת?";
    html = '<div class="item-row">' + audioBtn(" big", "השמעה חוזרת") + "</div>";
  }
  $("prompt").textContent = prompt;

  const area = $("itemArea");
  area.innerHTML = html;
  area.style.animation = "none";
  void area.offsetWidth;
  area.style.animation = "";

  const ab = $("audioBtn");
  if (ab) ab.addEventListener("click", () => speakQuestion(q));

  // סימון האות הנוכחית בסרגל? לא – כדי לא לגלות את התשובה. רק ניקוי.
  document.querySelectorAll(".abc-cell.current").forEach(c => c.classList.remove("current"));

  const opts = $("options");
  opts.classList.remove("locked");
  opts.innerHTML = "";
  q.options.forEach(letter => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "option";
    b.dir = "ltr";
    b.textContent = letter;
    b.dataset.letter = letter;
    b.addEventListener("click", () => onAnswer(b, letter));
    opts.appendChild(b);
  });
}

function setFeedback(html, kind) {
  const f = $("feedback");
  f.className = "feedback" + (kind ? " " + kind : "");
  f.innerHTML = html ? "<span>" + html + "</span>" : "";
}

/* ===================== טיפול בתשובה ===================== */
function onAnswer(btn, letter) {
  if (state.locked || btn.disabled) return;
  const q = state.questions[state.index];
  if (letter === q.answer) handleCorrect(btn, q);
  else handleWrong(btn, q, letter);
}

function handleCorrect(btn, q) {
  state.locked = true;
  clearTimeout(state.hintTimer);
  if (state.attempts === 0) state.firstTry++;
  btn.classList.remove("reveal");
  btn.classList.add("correct");
  $("options").classList.add("locked");
  document.querySelectorAll(".option").forEach(b => { b.disabled = true; });
  playSfx("correct");

  // השלמת האות החסרה במילה
  const blank = $("blank");
  if (blank) { blank.textContent = q.answer; blank.classList.add("filled"); }

  speakQuestion(q);
  setFeedback(correctMessage(q), "good");
  $("starsSoFar").innerHTML = "⭐ " + num(state.firstTry);
  $("progressFill").style.width = ((state.index + 1) / ROUND_LENGTH * 100) + "%";

  state.nextTimer = setTimeout(nextQuestion, NEXT_DELAY);
}

function handleWrong(btn, q, letter) {
  state.attempts++;
  btn.classList.add("wrong");
  btn.disabled = true;
  playSfx("wrong");
  const msg = wrongMessage(q, letter);
  setFeedback(msg, "try");

  // אחרי 3 טעויות – הדגשה עדינה של התשובה הנכונה
  if (state.attempts >= REVEAL_AFTER) {
    document.querySelectorAll(".option").forEach(b => {
      if (b.dataset.letter === q.answer) b.classList.add("reveal");
    });
  }

  if (q.mode === "phonics") {
    // הזמנה להקשיב שוב
    const ab = $("audioBtn");
    if (ab) { ab.classList.remove("invite"); void ab.offsetWidth; ab.classList.add("invite"); }
  }
  if (q.mode === "confusing") {
    clearTimeout(state.hintTimer);
    state.hintTimer = setTimeout(() => openHint(msg), 750);
  }
}

function nextQuestion() {
  state.index++;
  if (state.index >= ROUND_LENGTH) showSummary();
  else renderQuestion();
}

/* ===================== הודעות משוב ===================== */
function correctMessage(q) {
  if (q.mode === "match") {
    return "יפה מאוד! " + en(q.answer) + " היא האות הקטנה של " + en(q.upper) + " ✨";
  }
  if (q.mode === "phonics") {
    return "מצוין! הצליל הפותח של " + en(q.word) + " הוא " + en(q.answer) + " 🌟";
  }
  if (q.type === "phonics") {
    return "מעולה! המילה " + en(q.word) + " מתחילה באות " + en(q.answer) + " 🎉";
  }
  return "מעולה! זיהית נכון את האות " + en(q.answer) + " 🎉";
}

function wrongMessage(q, chosen) {
  if (q.mode === "match") {
    return "זו האות " + en(chosen) + " – נסה למצוא את האות הקטנה שמתאימה ל־" + en(q.upper);
  }
  if (q.mode === "phonics") {
    return "הקשב שוב לצליל הראשון של המילה – איזו אות משמיעה את הצליל הזה? 👂";
  }
  return bdpqMessage(chosen, q.answer);
}

/* הסבר ההבדל החזותי בין האות שנבחרה לאות הנכונה */
function describeShape(letter) {
  const s = BDPQ_SHAPE[letter];
  return (s.line === "up" ? "הקו שלה עולה למעלה" : "הקו שלה יורד למטה") +
         " והעיגול בצד " + (s.side === "right" ? "ימין" : "שמאל");
}
function bdpqMessage(chosen, correct) {
  const a = BDPQ_SHAPE[chosen];
  const b = BDPQ_SHAPE[correct];
  let diff;
  const lineText = b.line === "up" ? "הקו עולה למעלה" : "הקו יורד למטה";
  const sideText = "העיגול נמצא בצד " + (b.side === "right" ? "ימין" : "שמאל");
  if (a.line === b.line) diff = sideText;
  else if (a.side === b.side) diff = lineText;
  else diff = lineText + " ו" + sideText;
  return "זו האות " + en(chosen) + " – " + describeShape(chosen) + ". באות " + en(correct) +
         " " + diff + ". רוצה להיעזר ברמז המיטה? 🛏️";
}

/* ===================== רמז המיטה ===================== */
function openHint(message) {
  const m = $("hintMessage");
  if (message) { m.innerHTML = message; m.classList.remove("hidden"); }
  else m.classList.add("hidden");
  $("hintOverlay").classList.remove("hidden");
  $("hintCloseBtn").focus();
}
function closeHint() {
  $("hintOverlay").classList.add("hidden");
}

/* ===================== מסך סיכום ===================== */
function showSummary() {
  clearTimers();
  closeHint();
  const n = state.firstTry;
  let stars, title;
  if (n >= 9)      { stars = "⭐⭐⭐"; title = "אלוף האותיות! 🏆"; }
  else if (n >= 6) { stars = "⭐⭐";   title = "מצוין! אתה בדרך הנכונה!"; }
  else if (n >= 3) { stars = "⭐";     title = "יפה מאוד! עוד קצת תרגול ויהיה מושלם!"; }
  else             { stars = "💪";     title = "כל הכבוד שסיימת! נתרגל שוב ונשתפר!"; }

  $("summaryStars").innerHTML = Array.from(stars).filter(ch => ch.trim()).map(s => "<span>" + s + "</span>").join("");
  $("summaryTitle").textContent = title;
  $("summaryScore").innerHTML = "ענית נכון בניסיון הראשון על " + num(n) + " מתוך " + num(ROUND_LENGTH);
  showScreen("screen-summary");
  playSfx("finish");
  if (n >= 9) launchConfetti();
}

/* קונפטי עדין */
function launchConfetti() {
  const box = $("confetti");
  box.innerHTML = "";
  const colors = ["#ff8fc8", "#ffd23f", "#7fd36b", "#4fb0ff", "#b98cff", "#ffb36b"];
  for (let i = 0; i < 80; i++) {
    const p = document.createElement("div");
    p.className = "confetti-piece";
    p.style.left = Math.random() * 100 + "vw";
    p.style.background = pickRandom(colors);
    p.style.animationDuration = (3 + Math.random() * 2.5) + "s";
    p.style.animationDelay = (Math.random() * 1.5) + "s";
    p.style.setProperty("--dx", (Math.random() * 160 - 80) + "px");
    p.style.setProperty("--rot", (Math.random() * 720 - 360) + "deg");
    if (Math.random() < 0.4) p.style.borderRadius = "50%";
    box.appendChild(p);
  }
  setTimeout(() => { box.innerHTML = ""; }, 7000);
}

/* ===================== חיבור אירועים ===================== */
function goToSettings() {
  clearTimers();
  closeHint();
  if (Speech.supported) window.speechSynthesis.cancel();
  renderSettings();
  showScreen("screen-start");
}

function bindEvents() {
  document.querySelectorAll(".mode-card").forEach(b =>
    b.addEventListener("click", () => { playSfx("click"); selectMode(b.dataset.mode); }));
  document.querySelectorAll(".range-btn").forEach(b =>
    b.addEventListener("click", () => { playSfx("click"); selectRange(b.dataset.range); }));

  $("toggleAbc").addEventListener("click", () => {
    state.settings.abc = !state.settings.abc;
    playSfx("click");
    renderSettings();
  });
  $("toggleSpeech").addEventListener("click", () => {
    state.settings.speech = !state.settings.speech;
    playSfx("click");
    renderSettings();
  });

  $("startBtn").addEventListener("click", () => { getAudioCtx(); startGame(); });
  $("newGameBtn").addEventListener("click", startGame);
  $("backBtn").addEventListener("click", goToSettings);
  $("summaryNewBtn").addEventListener("click", startGame);
  $("summaryBackBtn").addEventListener("click", goToSettings);

  $("bedHintBtn").addEventListener("click", () => openHint(""));
  $("hintCloseBtn").addEventListener("click", closeHint);
  $("hintOverlay").addEventListener("click", e => { if (e.target.id === "hintOverlay") closeHint(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") closeHint(); });

  $("muteBtn").addEventListener("click", () => {
    state.muted = !state.muted;
    const b = $("muteBtn");
    b.textContent = state.muted ? "🔇" : "🔊";
    const label = state.muted ? "הפעלת צלילים" : "השתקת צלילים";
    b.setAttribute("aria-label", label);
    b.title = label;
  });
}

function init() {
  bindEvents();
  renderSettings();
  if (Speech.supported) {
    loadVoices();
    window.speechSynthesis.addEventListener("voiceschanged", loadVoices);
    // אם הקולות לא נטענו תוך 2.5 שניות – מניחים שאין קול אנגלי
    setTimeout(() => { if (!Speech.checked) { Speech.checked = true; loadVoices(); updateSpeechAvailability(); } }, 2500);
  } else {
    Speech.checked = true;
    updateSpeechAvailability();
  }
  selfTest();
}

/* ===================== בדיקה עצמית (בקונסול) ===================== */
function selfTest() {
  const ROUNDS = 100;
  const errors = [];
  let checks = 0;
  const check = (cond, msg) => { checks++; if (!cond && errors.length < 30) errors.push(msg); };

  // 1. בנק המילים
  const seenWords = new Set();
  const seenEmoji = new Set();
  WORD_BANK.forEach(w => {
    check(w.word.charAt(0) === w.letter, "המילה " + w.word + " לא מתחילה ב-" + w.letter);
    check(/^[a-z]$/.test(w.letter), "אות לא תקינה: " + w.letter);
    check(!seenWords.has(w.word), "מילה כפולה: " + w.word);
    check(!seenEmoji.has(w.emoji), "אימוג'י כפול: " + w.emoji + " (" + w.word + ")");
    seenWords.add(w.word);
    seenEmoji.add(w.emoji);
  });

  // 2–5. סימולציית סבבים לכל שילוב מצב/טווח (עם ובלי הקראה)
  const summary = [];
  Object.keys(MODES).forEach(mode => {
    Object.keys(RANGES).forEach(range => {
      [true, false].forEach(allowListen => {
        let ok = 0;
        for (let r = 0; r < ROUNDS; r++) {
          const before = errors.length;
          let round;
          try {
            round = generateRound(mode, range, { allowListen });
          } catch (e) {
            check(false, mode + "/" + range + ": שגיאה ביצירת סבב – " + e.message);
            continue;
          }
          checkRound(round, mode, range, allowListen, check);
          if (errors.length === before) ok++;
        }
        summary.push({ mode, range, listen: allowListen, rounds: ROUNDS, passed: ok });
      });
    });
  });

  const tag = "%c[ABC self-test]";
  if (errors.length === 0) {
    console.log(tag + " ✅ כל הבדיקות עברו (" + checks + " בדיקות, " +
      WORD_BANK.length + " מילים, " + summary.length * ROUNDS + " סבבים)",
      "color:#2f9a45;font-weight:bold");
  } else {
    console.warn(tag + " ❌ נמצאו " + errors.length + " כשלים", "color:#c0392b;font-weight:bold");
    errors.forEach(e => console.warn("  • " + e));
  }
  if (console.table) console.table(summary);
  return { passed: errors.length === 0, checks, errors, summary };
}

/* בדיקת סבב בודד */
function checkRound(round, mode, range, allowListen, check) {
  const where = mode + "/" + range + (allowListen ? "" : " (בלי הקראה)");
  check(Array.isArray(round) && round.length === ROUND_LENGTH, where + ": אורך הסבב אינו " + ROUND_LENGTH);
  if (!Array.isArray(round)) return;

  const effRange = mode === "confusing" ? BDPQ : RANGES[range].letters;
  round.forEach((q, i) => {
    const w = where + " שאלה " + (i + 1);
    check(q.options.length === 4, w + ": אין בדיוק 4 אפשרויות");
    check(new Set(q.options).size === q.options.length, w + ": אפשרויות כפולות");
    check(q.options.includes(q.answer), w + ": התשובה הנכונה חסרה");
    q.options.forEach(o => check(/^[a-z]$/.test(o), w + ": אפשרות לא תקינה " + o));
    if (q.type === "upper") check(q.upper.toLowerCase() === q.answer && q.upper === q.answer.toUpperCase(),
                                  w + ": האות הקטנה לא מתאימה לגדולה");
    if (q.type === "phonics") check(q.word.charAt(0) === q.answer, w + ": המילה לא מתחילה בתשובה");
    if (q.type === "listen") check(allowListen, w + ": שאלת האזנה בלי הקראה");
    if (mode === "confusing") check(BDPQ.every(l => q.options.includes(l)), w + ": האפשרויות אינן b,d,p,q");
    check(effRange.includes(q.answer), w + ": התשובה מחוץ לטווח");
    if (i > 0) {
      check(q.key !== round[i - 1].key, w + ": אותה שאלה פעמיים ברצף");
      if (mode === "confusing") check(q.answer !== round[i - 1].answer, w + ": אותה אות פעמיים ברצף");
    }
  });

  // אין חזרות כשיש מספיק פריטים בטווח
  let available;
  if (mode === "match") available = effRange.length;
  else if (mode === "phonics") available = WORD_BANK.filter(x => effRange.includes(x.letter)).length;
  else available = Infinity;   // במצב 3 תמיד יש מספיק שילובים
  const keys = round.map(q => q.key);
  if (available >= ROUND_LENGTH) {
    check(new Set(keys).size === keys.length, where + ": שאלה חוזרת בסבב למרות שיש מספיק פריטים");
  } else if (mode === "match") {
    // טווח קטן: פיזור שווה בין האותיות
    const counts = {};
    keys.forEach(k => { counts[k] = (counts[k] || 0) + 1; });
    const vals = Object.values(counts);
    check(Math.max(...vals) - Math.min(...vals) <= 1 && vals.length === effRange.length,
          where + ": האותיות לא מפוזרות באופן שווה");
  }
}

/* הפעלה – רק בדפדפן */
if (typeof document !== "undefined") {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
}
