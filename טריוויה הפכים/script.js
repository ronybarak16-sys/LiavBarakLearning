/* =========================================================
   טריוויה הפכים – לוגיקת המשחק
   ========================================================= */
"use strict";

/* ---------- הגדרות ---------- */
const ROUND_SIZE = 10;          // מספר שאלות בסיבוב
const POINTS_PER_CORRECT = 10;  // נקודות לכל תשובה נכונה
const LEVELS = [1, 2, 3];
const MAX_LEVEL = 3;
const NIQQUD_LEVELS = [1, 2];   // רמות שבהן כל המילים מנוקדות

const LEVEL_INFO = {
  1: { name: "רמה 1 – קל", emoji: "🌱" },
  2: { name: "רמה 2 – בינוני", emoji: "🌟" },
  3: { name: "רמה 3 – קשה", emoji: "🚀" }
};

const CORRECT_MESSAGES = ["נכון! 🎉", "כל הכבוד! 👏", "מצוין! 🌟", "יופי! ⭐", "בדיוק! 🎯"];
const WRONG_MESSAGES = [
  "כמעט! התשובה הנכונה מסומנת 😊",
  "לא נורא! התשובה הנכונה מסומנת בירוק 💚",
  "ננסה בפעם הבאה! התשובה הנכונה מסומנת 😊"
];

// הודעות סיום לפי מספר התשובות הנכונות
const RESULT_TIERS = [
  { min: 10, emoji: "🏆", text: "אתה אלוף ההפכים! מושלם!" },
  { min: 8,  emoji: "🌟", text: "מצוין! כמעט מושלם!" },
  { min: 6,  emoji: "👍", text: "יפה מאוד! עבודה טובה!" },
  { min: 4,  emoji: "🙂", text: "לא רע! עם עוד קצת תרגול תגיע רחוק!" },
  { min: 0,  emoji: "💪", text: "דרוש שיפור, אבל אל תוותר! נסה שוב!" }
];

/* ---------- מצב המשחק ---------- */
const state = {
  level: 1,
  questions: [],      // השאלות של הסיבוב הנוכחי
  index: 0,           // מספר השאלה הנוכחית (מ-0)
  correct: 0,         // מספר תשובות נכונות
  answered: false,    // האם כבר נענתה השאלה הנוכחית
  lastRound: { 1: [], 2: [], 3: [] },  // מילות הסיבוב הקודם בכל רמה
  muted: false
};

let validBanks = { 1: [], 2: [], 3: [] };

/* ---------- עזרים ---------- */
const $ = (id) => document.getElementById(id);

// נרמול מילה להשוואה: צורת Unicode אחידה (NFC) ורווחים אחידים.
// הניקוד נשמר – כך שהשוואה בין מילים מנוקדות מדויקת גם אם סדר הסימנים בקובץ שונה.
function normalizeWord(text) {
  return String(text).normalize("NFC").replace(/\s+/g, " ").trim();
}

// האם שתי מחרוזות הן אותה מילה בדיוק (כולל ניקוד)
function sameWord(a, b) {
  return normalizeWord(a) === normalizeWord(b);
}

// ערבוב מערך (Fisher–Yates) – מחזיר עותק חדש
function shuffle(array) {
  const copy = array.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function randomItem(array) {
  return array[Math.floor(Math.random() * array.length)];
}

// כל אפשרויות התשובה של שאלה (התשובה הנכונה + המסיחים)
function getOptions(question) {
  return [question.answer, ...question.distractors];
}

/* =========================================================
   בדיקת תקינות מאגרי השאלות
   ========================================================= */
function validateQuestions(banks) {
  const result = {};
  let problemCount = 0;

  LEVELS.forEach((level) => {
    const bank = banks && banks[level];
    result[level] = [];

    if (!Array.isArray(bank)) {
      console.error(`רמה ${level}: מאגר השאלות חסר או אינו מערך`);
      problemCount++;
      return;
    }

    const seenWords = new Set();

    bank.forEach((q, i) => {
      const errors = [];
      const hasText = (v) => typeof v === "string" && v.trim() !== "";

      if (!q || !hasText(q.word)) errors.push("חסרה מילת מטרה");
      if (!q || !hasText(q.answer)) errors.push("חסרה תשובה נכונה");
      if (!q || !Array.isArray(q.distractors) || q.distractors.length !== 3 || !q.distractors.every(hasText)) {
        errors.push("צריכים להיות בדיוק 3 מסיחים תקינים");
      }

      if (errors.length === 0) {
        const options = getOptions(q).map(normalizeWord);
        const wordKey = normalizeWord(q.word);

        if (options.length !== 4 || new Set(options).size !== 4) errors.push("4 האפשרויות אינן שונות זו מזו");
        if (!options.includes(normalizeWord(q.answer))) errors.push("התשובה הנכונה אינה בין האפשרויות");
        if (options.includes(wordKey)) errors.push("מילת המטרה מופיעה בין האפשרויות");
        if (seenWords.has(wordKey)) errors.push(`מילת המטרה "${q.word}" חוזרת ברמה הזו`);
        seenWords.add(wordKey);

        // ברמות המנוקדות – כל מילה (וכל חלק בצירוף) חייבת להכיל ניקוד
        if (NIQQUD_LEVELS.includes(level)) {
          const unvocalized = [q.word, ...getOptions(q)].filter((text) => !hasNiqqud(text));
          if (unvocalized.length > 0) errors.push(`חסר ניקוד ב: ${unvocalized.join(", ")}`);
        }
      }

      if (errors.length > 0) {
        problemCount++;
        console.warn(`⚠️ רמה ${level}, שאלה ${i + 1} (${q && q.word}): ${errors.join("; ")} – השאלה תדולג`);
      } else {
        result[level].push(q);
      }
    });

    if (result[level].length < ROUND_SIZE) {
      problemCount++;
      console.error(`רמה ${level}: יש רק ${result[level].length} שאלות תקינות (נדרשות לפחות ${ROUND_SIZE})`);
    }
  });

  const counts = LEVELS.map((l) => `רמה ${l}: ${result[l].length}`).join(", ");
  if (problemCount === 0) {
    console.info(`✅ validateQuestions: כל המאגרים תקינים (${counts})`);
  } else {
    console.warn(`validateQuestions: נמצאו ${problemCount} בעיות (שאלות תקינות – ${counts})`);
  }
  return result;
}

/* =========================================================
   בדיקת ניקוד – כל מילה ברמות המנוקדות חייבת להכיל סימני ניקוד
   (טווח U+05B0–U+05C7; בצירופים כמו "אַף פַּעַם" – כל חלק בנפרד)
   ========================================================= */
const NIQQUD_REGEX = /[\u05B0-\u05C7]/;

function hasNiqqud(text) {
  return String(text).trim().split(/\s+/).every((part) => NIQQUD_REGEX.test(part));
}

// סיכום ניקוד בקונסול (הבדיקה המחייבת נעשית ב-validateQuestions)
function checkNiqqud(banks) {
  let missing = 0;
  let checked = 0;

  NIQQUD_LEVELS.forEach((level) => {
    (banks[level] || []).forEach((q, i) => {
      if (!q) return;
      [q.word, q.answer].concat(Array.isArray(q.distractors) ? q.distractors : []).forEach((text) => {
        checked++;
        if (!hasNiqqud(text)) {
          missing++;
          console.warn(`⚠️ חסר ניקוד: רמה ${level}, שאלה ${i + 1} (${q.word}) – "${text}"`);
        }
      });
    });
  });

  if (missing === 0) {
    console.info(`✅ checkNiqqud: כל ${checked} המילים ברמות ${NIQQUD_LEVELS.join(" ו-")} מנוקדות`);
  } else {
    console.warn(`checkNiqqud: ${missing} מילים ללא ניקוד`);
  }
  return missing;
}

/* =========================================================
   צלילים (Web Audio API – בלי קבצי שמע)
   ========================================================= */
let audioCtx = null;

function getAudioContext() {
  if (state.muted) return null;
  if (!audioCtx) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    audioCtx = new AudioCtor();
  }
  if (audioCtx.state === "suspended") audioCtx.resume();
  return audioCtx;
}

// צליל בודד עם התחלה וסיום רכים
function playTone(freq, start, duration, type = "sine", volume = 0.18) {
  const ctx = getAudioContext();
  if (!ctx) return;
  const t = ctx.currentTime + start;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(volume, t + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(t);
  osc.stop(t + duration + 0.05);
}

function playClickSound() {
  playTone(660, 0, 0.08, "sine", 0.08);
}

function playCorrectSound() {
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => playTone(f, i * 0.08, 0.25, "triangle", 0.16));
}

// צליל עדין ולא מפחיד לתשובה שגויה
function playWrongSound() {
  playTone(392, 0, 0.22, "sine", 0.13);
  playTone(311.13, 0.17, 0.35, "sine", 0.11);
}

function playResultsSound(correctCount) {
  if (correctCount >= 8) {
    // תרועת ניצחון
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => playTone(f, i * 0.13, 0.3, "triangle", 0.16));
    [523.25, 659.25, 783.99].forEach((f) => playTone(f, 0.6, 0.9, "triangle", 0.1));
  } else if (correctCount >= 4) {
    [392, 523.25, 659.25, 783.99].forEach((f, i) => playTone(f, i * 0.12, 0.28, "triangle", 0.14));
  } else {
    [392, 440, 523.25].forEach((f, i) => playTone(f, i * 0.15, 0.3, "sine", 0.13));
  }
}

function loadMutePreference() {
  try {
    state.muted = localStorage.getItem("antonymsMuted") === "1";
  } catch (e) { /* אחסון מקומי לא זמין – מתעלמים */ }
  updateMuteButton();
}

function toggleMute() {
  state.muted = !state.muted;
  try {
    localStorage.setItem("antonymsMuted", state.muted ? "1" : "0");
  } catch (e) { /* מתעלמים */ }
  updateMuteButton();
  playClickSound();
}

function updateMuteButton() {
  const btn = $("muteBtn");
  btn.textContent = state.muted ? "🔇" : "🔊";
  const label = state.muted ? "הפעלת צלילים" : "השתקת צלילים";
  btn.setAttribute("aria-label", label);
  btn.title = label;
}

/* =========================================================
   ניווט בין מסכים
   ========================================================= */
function showScreen(screenId) {
  document.querySelectorAll(".screen").forEach((screen) => {
    const isActive = screen.id === screenId;
    screen.classList.toggle("active", isActive);
    if (isActive) screen.querySelector(".card").scrollTop = 0;
  });
}

/* =========================================================
   מסך הטריוויה
   ========================================================= */

// בחירת שאלות אקראיות לסיבוב – בלי חזרות, ועדיפות לשאלות שלא היו בסיבוב הקודם
function pickRoundQuestions(level) {
  const bank = validBanks[level];
  const previous = new Set(state.lastRound[level]);
  const fresh = shuffle(bank.filter((q) => !previous.has(normalizeWord(q.word))));
  const repeated = shuffle(bank.filter((q) => previous.has(normalizeWord(q.word))));
  return fresh.concat(repeated).slice(0, Math.min(ROUND_SIZE, bank.length));
}

function startRound(level) {
  if (!validBanks[level] || validBanks[level].length === 0) return;
  clearConfetti();
  state.level = level;
  state.questions = pickRoundQuestions(level);
  state.index = 0;
  state.correct = 0;
  state.lastRound[level] = state.questions.map((q) => normalizeWord(q.word));

  const badge = $("levelBadge");
  badge.textContent = `${LEVEL_INFO[level].emoji} ${LEVEL_INFO[level].name}`;
  badge.className = `level-badge lv-${level}`;
  updateScore(false);

  showScreen("screen-game");
  renderQuestion();
}

function updateScore(animate) {
  $("scoreValue").textContent = state.correct * POINTS_PER_CORRECT;
  const pill = $("scoreValue").parentElement;
  pill.classList.remove("pop");
  if (animate) {
    void pill.offsetWidth; // הפעלה מחדש של האנימציה
    pill.classList.add("pop");
  }
}

function updateProgress() {
  const total = state.questions.length;
  const current = state.index + 1;
  $("progressText").innerHTML =
    `שאלה <span dir="ltr">${current}</span> מתוך <span dir="ltr">${total}</span>`;
  $("progressFill").style.width = `${(current / total) * 100}%`;
}

function renderQuestion() {
  const question = state.questions[state.index];
  state.answered = false;

  updateProgress();
  const useNiqqudFont = NIQQUD_LEVELS.includes(state.level);
  const target = $("targetWord");
  target.textContent = `${question.word}?`;
  target.classList.toggle("niqqud", useNiqqudFont);

  // אנימציית כניסה לשאלה
  const box = $("questionBox");
  box.classList.remove("enter");
  void box.offsetWidth;
  box.classList.add("enter");

  // יצירת 4 כפתורי תשובה בסדר מעורבב
  const optionsEl = $("options");
  optionsEl.innerHTML = "";
  shuffle(getOptions(question)).forEach((text) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = useNiqqudFont ? "btn option niqqud" : "btn option";
    btn.textContent = text;
    btn.dataset.value = text;
    btn.addEventListener("click", () => handleAnswer(btn));
    optionsEl.appendChild(btn);
  });

  const feedback = $("feedback");
  feedback.textContent = "";
  feedback.className = "feedback";
  $("nextBtn").classList.add("hidden");
}

function handleAnswer(chosenBtn) {
  if (state.answered) return;
  state.answered = true;

  const question = state.questions[state.index];
  const isCorrect = sameWord(chosenBtn.dataset.value, question.answer);
  const buttons = Array.from(document.querySelectorAll("#options .option"));
  const feedback = $("feedback");

  buttons.forEach((btn) => { btn.disabled = true; });

  if (isCorrect) {
    state.correct++;
    chosenBtn.classList.add("correct");
    feedback.textContent = randomItem(CORRECT_MESSAGES);
    feedback.className = "feedback good";
    updateScore(true);
    playCorrectSound();
  } else {
    chosenBtn.classList.add("wrong");
    const correctBtn = buttons.find((btn) => sameWord(btn.dataset.value, question.answer));
    if (correctBtn) correctBtn.classList.add("reveal");
    feedback.textContent = randomItem(WRONG_MESSAGES);
    feedback.className = "feedback try";
    playWrongSound();
  }

  // עמעום כפתורים שלא קשורים לתשובה
  buttons.forEach((btn) => {
    if (!btn.classList.contains("correct") && !btn.classList.contains("wrong") && !btn.classList.contains("reveal")) {
      btn.classList.add("faded");
    }
  });

  // כפתור "השאלה הבאה" (או מעבר לתוצאות בשאלה האחרונה)
  const nextBtn = $("nextBtn");
  const isLast = state.index === state.questions.length - 1;
  nextBtn.textContent = isLast ? "לתוצאות 🏁" : "השאלה הבאה ⬅";
  nextBtn.classList.remove("hidden");
  nextBtn.focus({ preventScroll: true });
}

function nextQuestion() {
  playClickSound();
  state.index++;
  if (state.index >= state.questions.length) {
    showResults();
  } else {
    renderQuestion();
  }
}

/* =========================================================
   מסך התוצאות
   ========================================================= */
function getResultTier(correctCount) {
  return RESULT_TIERS.find((tier) => correctCount >= tier.min);
}

function showResults() {
  const total = state.questions.length;
  const correct = state.correct;
  const tier = getResultTier(correct);

  $("resultEmoji").textContent = tier.emoji;
  $("resultMessage").textContent = tier.text;
  $("resultSummary").innerHTML =
    `ענית נכון על <b dir="ltr">${correct}</b> מתוך <b dir="ltr">${total}</b> שאלות`;
  $("resultFraction").textContent = `${correct}/${total}`;
  $("resultScore").textContent = correct * POINTS_PER_CORRECT;

  // כפתור הרמה הבאה – ברמה 3 מוחלף בחזרה לבחירת רמה
  const isTopLevel = state.level >= MAX_LEVEL;
  $("nextLevelBtn").classList.toggle("hidden", isTopLevel);
  $("chooseLevelBtn").classList.toggle("hidden", !isTopLevel);
  $("topLevelMsg").classList.toggle("hidden", !isTopLevel);

  showScreen("screen-results");
  playResultsSound(correct);
  if (correct >= 8) launchConfetti();
}

/* ---------- קונפטי ---------- */
let confettiTimer = null;

function launchConfetti() {
  const layer = $("confetti");
  clearConfetti();
  const colors = ["#ff8fc8", "#ffd23f", "#8fe08a", "#7cc8ff", "#b98cff", "#ff8a6b"];
  const count = window.innerWidth < 600 ? 80 : 140;

  for (let i = 0; i < count; i++) {
    const piece = document.createElement("span");
    piece.className = "confetti-piece";
    const size = 7 + Math.random() * 8;
    piece.style.left = `${Math.random() * 100}%`;
    piece.style.width = `${size}px`;
    piece.style.height = `${size * (Math.random() < 0.3 ? 1 : 1.6)}px`;
    if (Math.random() < 0.3) piece.style.borderRadius = "50%";
    piece.style.background = randomItem(colors);
    piece.style.animationDuration = `${2.6 + Math.random() * 2.2}s`;
    piece.style.animationDelay = `${Math.random() * 1.2}s`;
    piece.style.setProperty("--drift", `${(Math.random() - 0.5) * 240}px`);
    piece.style.setProperty("--rot", `${(Math.random() < 0.5 ? -1 : 1) * (360 + Math.random() * 720)}deg`);
    layer.appendChild(piece);
  }
  confettiTimer = setTimeout(clearConfetti, 6000);
}

function clearConfetti() {
  clearTimeout(confettiTimer);
  $("confetti").innerHTML = "";
}

/* =========================================================
   אתחול
   ========================================================= */
function setupLevelButtons() {
  document.querySelectorAll(".level-card").forEach((card) => {
    const level = Number(card.dataset.level);
    if (validBanks[level].length === 0) {
      card.disabled = true; // אין שאלות תקינות ברמה הזו
      return;
    }
    card.addEventListener("click", () => {
      playClickSound();
      startRound(level);
    });
  });
}

function goToLevels() {
  playClickSound();
  clearConfetti();
  showScreen("screen-levels");
}

function goHome() {
  playClickSound();
  clearConfetti();
  showScreen("screen-start");
}

function init() {
  validBanks = validateQuestions(typeof QUESTION_BANKS !== "undefined" ? QUESTION_BANKS : null);
  if (typeof QUESTION_BANKS !== "undefined") checkNiqqud(QUESTION_BANKS);
  loadMutePreference();
  setupLevelButtons();

  $("muteBtn").addEventListener("click", toggleMute);
  $("startBtn").addEventListener("click", goToLevels);
  $("levelsHomeBtn").addEventListener("click", goHome);
  $("quitBtn").addEventListener("click", goToLevels);
  $("nextBtn").addEventListener("click", nextQuestion);
  $("againBtn").addEventListener("click", () => { playClickSound(); startRound(state.level); });
  $("nextLevelBtn").addEventListener("click", () => {
    playClickSound();
    startRound(Math.min(state.level + 1, MAX_LEVEL));
  });
  $("chooseLevelBtn").addEventListener("click", goToLevels);
  $("resultsHomeBtn").addEventListener("click", goHome);
}

document.addEventListener("DOMContentLoaded", init);
