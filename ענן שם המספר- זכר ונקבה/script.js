/* =========================================================
   ענן שם המספר: זכר או נקבה? – לוגיקת המשחק
   ========================================================= */

"use strict";

const QUESTIONS_PER_GAME = 10;
const ALLOWED_QUANTITIES = [1, 2, 3, 4, 5, 6, 7, 9, 10]; // אין 8: "שמונה" זהה בזכר ובנקבה

/* צורות המספר לפני שם עצם (2 = צורת הסמיכות שני/שתי) */
const NUMBER_WORDS = {
  1:  { m: "אֶחָד",     f: "אַחַת" },
  2:  { m: "שְׁנֵי",     f: "שְׁתֵּי" },
  3:  { m: "שְׁלוֹשָׁה",  f: "שָׁלוֹשׁ" },
  4:  { m: "אַרְבָּעָה",  f: "אַרְבַּע" },
  5:  { m: "חֲמִשָּׁה",   f: "חָמֵשׁ" },
  6:  { m: "שִׁשָּׁה",    f: "שֵׁשׁ" },
  7:  { m: "שִׁבְעָה",    f: "שֶׁבַע" },
  9:  { m: "תִּשְׁעָה",   f: "תֵּשַׁע" },
  10: { m: "עֲשָׂרָה",    f: "עֶשֶׂר" },
};

/* מסיר ניקוד (וטעמים) – כל ההשוואות בקוד נעשות על מילים בלי ניקוד */
const stripNiqqud = (text) => text.replace(/[֑-ׇֽֿׁׂׅׄ]/g, "");
const hasNiqqud = (text) => /[ְ-ׇ]/.test(text);

/* כל מילות המספר (בלי ניקוד) – כדי לבדוק שהתווית לעולם לא מסגירה את התשובה */
const ALL_NUMBER_WORDS = [
  "אחד", "אחת", "שניים", "שתיים", "שני", "שתי", "שלושה", "שלוש", "ארבעה", "ארבע",
  "חמישה", "חמש", "שישה", "שש", "שבעה", "שבע", "שמונה", "תשעה", "תשע", "עשרה", "עשר",
];

/* ציורי SVG לפריטים שאין להם אימוג'י של פריט אחד */
const SVG_ICONS = {
  // גרב אחת (האימוג'י 🧦 מראה זוג)
  sock: `<svg viewBox="0 0 64 64" aria-hidden="true">
    <path d="M24 4 H44 V36 L44 38 C44 44 40 48 34 52 L24 58 C17 62 9 59 7 52 C5 46 9 41 14 38 L24 32 Z"
          fill="#7EC8F2" stroke="#3F8FC4" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M24 4 H44 V13 H24 Z" fill="#FFFFFF" stroke="#3F8FC4" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M24 20 H44 M24 26 H44" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round"/>
    <path d="M7.5 50 C9 44 14 42 18 44 C20 50 17 56 13 58 C9 57.5 7 54 7.5 50 Z" fill="#FF8FC0" stroke="#3F8FC4" stroke-width="2" stroke-linejoin="round"/>
  </svg>`,
};

const STAR_SVG = (kind) => {
  const fill   = kind === "gold" ? "#FFD24D" : kind === "silver" ? "#DDE3EE" : "rgba(255,255,255,.6)";
  const stroke = kind === "gold" ? "#E0A800" : kind === "silver" ? "#97A3B8" : "#C9D6E6";
  return `<svg viewBox="0 0 40 40" aria-hidden="true"><path class="star-path" d="M20 3 L25 14.5 L37.5 15.6 L28 24 L30.9 36.4 L20 29.8 L9.1 36.4 L12 24 L2.5 15.6 L15 14.5 Z"
    fill="${fill}" stroke="${stroke}" stroke-width="2.2" stroke-linejoin="round"/></svg>`;
};

/* =========================================================
   עזרי שפה
   ========================================================= */
const genderWord = (g) => (g === "m" ? "זכר" : "נקבה");
const isWord     = (g) => (g === "m" ? "הוא" : "היא");
const other      = (g) => (g === "m" ? "f" : "m");

/* הצירוף "שם עצם + מספר" לפי מין נתון */
function phrase(item, quantity, gender) {
  if (quantity === 1) return `${item.singular} ${NUMBER_WORDS[1][gender]}`;
  return `${NUMBER_WORDS[quantity][gender]} ${item.plural}`;
}

/* האם סיומת הרבים "מטעה" (זכר עם ות / נקבה עם ים) */
function hasMisleadingPlural(item) {
  const plural = stripNiqqud(item.plural);
  return (item.gender === "m" && plural.endsWith("ות")) ||
         (item.gender === "f" && plural.endsWith("ים"));
}

/* עוטף מילים מנוקדות בגופן שתומך בניקוד */
const nq = (text) => `<span class="nq">${text}</span>`;

/* הערת "שימו לב" למילים מבלבלות (HTML) */
function trickyNote(item) {
  if (!item.tricky) return "";
  const one = nq(`${item.singular} ${NUMBER_WORDS[1][item.gender]}`);
  const sing = nq(item.singular);
  if (hasMisleadingPlural(item)) {
    return `שימו לב: אומרים ${nq(item.plural)}, אבל ${sing} ${isWord(item.gender)} ${genderWord(item.gender)} – ${one}`;
  }
  const wrongOne = nq(`${item.singular} ${NUMBER_WORDS[1][other(item.gender)]}`);
  return `שימו לב: הרבה מתבלבלים, אבל ${sing} ${isWord(item.gender)} ${genderWord(item.gender)} – ${one} (ולא "${wrongOne}")`;
}

/* =========================================================
   בניית שאלות
   ========================================================= */
function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const randInt = (min, max) => min + Math.floor(Math.random() * (max - min + 1));

/* כמות שכנה: אחת יותר או אחת פחות, בין 1 ל-10, ולעולם לא 8 */
function neighborQuantity(quantity) {
  const candidates = [quantity - 1, quantity + 1].filter((n) => ALLOWED_QUANTITIES.includes(n));
  return candidates[Math.floor(Math.random() * candidates.length)];
}

/* בונה שאלה אחת לפריט ולכמות נתונים.
   mode 2 – זכר/נקבה של הכמות הנכונה; mode 4 – גם זכר/נקבה של כמות שכנה */
function buildQuestion(item, quantity, mode = 2) {
  const makeOption = (qty, gender) => ({
    text: phrase(item, qty, gender),
    quantity: qty,
    gender,
    correct: qty === quantity && gender === item.gender,
  });
  const list = [makeOption(quantity, "m"), makeOption(quantity, "f")];
  let neighbor = null;
  if (mode === 4) {
    neighbor = neighborQuantity(quantity);
    list.push(makeOption(neighbor, "m"), makeOption(neighbor, "f"));
  }
  return {
    item,
    quantity,
    mode,
    neighbor,
    label: quantity === 1 ? item.singular : item.plural,
    correct: phrase(item, quantity, item.gender),
    options: shuffle(list),
  };
}

/* 10 כמויות: 1 ו-2 מופיעים פעם-פעמיים, שום כמות לא יותר מפעמיים, אין 8 */
function pickQuantities() {
  const ones = randInt(1, 2);
  const twos = randInt(1, 2);
  const rest = QUESTIONS_PER_GAME - ones - twos; // 6 עד 8
  const big = ALLOWED_QUANTITIES.filter((q) => q >= 3); // 7 ערכים
  let chosen = shuffle(big).slice(0, Math.min(rest, big.length));
  if (rest > big.length) chosen = chosen.concat(shuffle(big).slice(0, rest - big.length));
  const list = [...Array(ones).fill(1), ...Array(twos).fill(2), ...chosen];
  return shuffle(list);
}

/* 10 פריטים: בלי חזרות, 4–6 מכל מין, לפחות 3 מבלבלים */
function pickItems(bank = ITEMS) {
  const males   = bank.filter((i) => i.gender === "m");
  const females = bank.filter((i) => i.gender === "f");
  for (let attempt = 0; attempt < 200; attempt++) {
    const m = randInt(4, 6);
    const picked = shuffle([
      ...shuffle(males).slice(0, m),
      ...shuffle(females).slice(0, QUESTIONS_PER_GAME - m),
    ]);
    if (picked.filter((i) => i.tricky).length >= 3) return picked;
  }
  throw new Error("לא הצלחתי לבחור פריטים מתאימים");
}

function generateGame(mode = 2) {
  const items = pickItems();
  const quantities = pickQuantities();
  return items.map((item, i) => buildQuestion(item, quantities[i], mode));
}

/* =========================================================
   צלילים (Web Audio)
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
  tone(freq, start, dur, type = "sine", vol = 0.16) {
    const ctx = this.ensure();
    if (!ctx || this.muted) return;
    const t = ctx.currentTime + start;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(vol, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  },
  correct() { this.tone(660, 0, 0.18); this.tone(880, 0.11, 0.28); },
  wrong()   { this.tone(330, 0, 0.22, "triangle", 0.12); this.tone(277, 0.14, 0.3, "triangle", 0.1); },
  end()     { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, i * 0.13, 0.35, "sine", 0.14)); },
};

/* =========================================================
   מצב המשחק וממשק
   ========================================================= */
const $ = (id) => document.getElementById(id);
const screens = { welcome: $("welcomeScreen"), game: $("gameScreen"), summary: $("summaryScreen") };
const els = {
  counter: $("counter"), stars: $("stars"), cloud: $("cloud"), items: $("items"),
  label: $("nounLabel"), feedback: $("feedback"), answersBox: $("answers"), answers: [],
  hint: $("hintBtn"), gameScreen: $("gameScreen"), modeCards: [...document.querySelectorAll(".mode-card")], summaryTitle: $("summaryTitle"), summaryStars: $("summaryStars"),
  summaryScore: $("summaryScore"), reviewList: $("reviewList"), confetti: $("confetti"), mute: $("muteBtn"),
};

const state = {
  mode: 2,         // 2 תשובות (זכר/נקבה) או 4 תשובות (ספירה + זכר/נקבה)
  questions: [],
  index: 0,
  mistakeThisQuestion: false,
  wrongCount: 0,   // טעויות בשאלה הנוכחית
  results: [],     // "gold" | "silver" לכל שאלה
  locked: false,
  done: false,     // השאלה הנוכחית נענתה נכון
};

function showScreen(name) {
  Object.entries(screens).forEach(([key, el]) => el.classList.toggle("is-active", key === name));
}

function itemIconHTML(item) {
  return item.svg ? SVG_ICONS[item.svg] : item.emoji;
}

function renderStars(container, results, currentIndex = -1) {
  container.innerHTML = "";
  for (let i = 0; i < QUESTIONS_PER_GAME; i++) {
    const li = document.createElement("li");
    const kind = results[i] || "empty";
    li.className = "star-slot" + (kind === "silver" ? " silver" : "") + (i === currentIndex ? " is-current" : "");
    li.innerHTML = STAR_SVG(kind);
    li.setAttribute("aria-label", kind === "gold" ? "כוכב זהב" : kind === "silver" ? "כוכב כסף" : "עוד לא");
    container.append(li);
  }
}

function setFeedback(kind, html) {
  const fb = els.feedback;
  fb.className = "feedback" + (kind ? " is-" + kind : "");
  fb.innerHTML = html;
  void fb.offsetWidth;
  if (kind) fb.classList.add("show");
}

function setMode(mode) {
  state.mode = mode;
  els.modeCards.forEach((card) => {
    const on = Number(card.dataset.mode) === mode;
    card.classList.toggle("is-selected", on);
    card.setAttribute("aria-checked", on ? "true" : "false");
    card.tabIndex = on ? 0 : -1;
  });
}

function startGame() {
  state.questions = generateGame(state.mode);
  state.index = 0;
  state.results = [];
  els.gameScreen.classList.toggle("mode-4", state.mode === 4);
  showScreen("game");
  showQuestion();
}

function showQuestion() {
  const q = state.questions[state.index];
  state.mistakeThisQuestion = false;
  state.wrongCount = 0;
  state.locked = false;
  state.done = false;

  els.counter.innerHTML = `שאלה <span dir="ltr">${state.index + 1}</span> מתוך <span dir="ltr">${QUESTIONS_PER_GAME}</span>`;
  renderStars(els.stars, state.results, state.index);

  // פריטים בשורות של עד 5
  els.items.innerHTML = "";
  let n = 0;
  for (let r = 0; r < Math.ceil(q.quantity / 5); r++) {
    const row = document.createElement("div");
    row.className = "item-row";
    for (let c = 0; c < 5 && n < q.quantity; c++, n++) {
      const span = document.createElement("span");
      span.className = "item";
      span.style.setProperty("--i", n);
      span.innerHTML = itemIconHTML(q.item);
      row.append(span);
    }
    els.items.append(row);
  }
  els.label.textContent = q.label;
  els.cloud.setAttribute("aria-label", `${q.quantity} ${q.label}`);

  els.cloud.classList.remove("float-in");
  void els.cloud.offsetWidth;
  els.cloud.classList.add("float-in");

  // כפתורי התשובות: 2 זה לצד זה, או 4 ברשת 2×2 – הצבע לפי המיקום בלבד
  const colorClasses = q.options.length === 2 ? ["answer-a", "answer-b"] : ["answer-a", "answer-b", "answer-c", "answer-d"];
  els.answersBox.classList.toggle("answers-4", q.options.length === 4);
  els.answersBox.innerHTML = "";
  els.answers = q.options.map((opt, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "btn answer-btn nq " + colorClasses[i];
    b.textContent = opt.text;
    b.dataset.index = i;
    b.addEventListener("click", () => answer(b));
    els.answersBox.append(b);
    return b;
  });

  setFeedback("", "ספרו את הפריטים, ובחרו איך אומרים נכון 👇");
}

/* "בודקים ביחיד" – משמש ברמז ובהסבר אחרי טעות */
function singularCheck(q) {
  const one = nq(`${q.item.singular} ${NUMBER_WORDS[1][q.item.gender]}`);
  const answerHTML = `<b>${nq(q.correct)}</b>`;
  if (q.quantity === 1) return `בודקים: ${nq(q.item.singular)} ${isWord(q.item.gender)} ${genderWord(q.item.gender)} – ולכן: ${answerHTML}`;
  return `בודקים ביחיד: ${one} (${genderWord(q.item.gender)}) – ולכן: ${answerHTML}`;
}

/* מדגיש את הפריטים בענן אחד אחרי השני, כדי לעודד ספירה */
function flashCount() {
  const items = [...els.items.querySelectorAll(".item")];
  items.forEach((el, i) => {
    el.classList.remove("count-flash");
    void el.offsetWidth;
    el.style.setProperty("--c", i);
    el.classList.add("count-flash");
  });
}

function noteHTML(q) {
  const note = trickyNote(q.item);
  return note ? `<span class="note">⚠️ ${note}</span>` : "";
}

function showHint() {
  if (state.done) return; // אחרי תשובה נכונה ההסבר כבר מוצג
  const q = state.questions[state.index];
  setFeedback("hint", `<span class="feedback-text">💡 ${singularCheck(q)}${noteHTML(q)}</span>`);
}

function answer(btn) {
  if (state.locked || state.done || btn.disabled) return;
  const q = state.questions[state.index];
  const opt = q.options[Number(btn.dataset.index)];
  const isCorrect = opt.correct;
  state.locked = true;

  if (isCorrect) {
    state.done = true;
    const kind = state.mistakeThisQuestion ? "silver" : "gold";
    state.results[state.index] = kind;
    btn.classList.add("is-correct");
    els.answers.forEach((b) => { b.disabled = true; b.classList.remove("is-reveal"); if (b !== btn) b.classList.add("is-dim"); });
    Sound.correct();
    flyStar(btn, kind);

    const g = q.item.gender;
    const why = q.quantity === 1
      ? `${nq(q.item.singular)} ${isWord(g)} ${genderWord(g)}`
      : `${nq(q.item.singular)} ${isWord(g)} ${genderWord(g)} (${nq(`${q.item.singular} ${NUMBER_WORDS[1][g]}`)})`;
    const start = state.mistakeThisQuestion ? "יופי, תיקנת!" : "נכון מאוד!";
    const isLast = state.index === QUESTIONS_PER_GAME - 1;
    setFeedback("good",
      `<span class="feedback-text">${start} ${why}, לכן אומרים: <b>${nq(q.correct)}</b> 🎉</span>` +
      `<button class="btn next-btn" id="nextBtn" type="button">${isLast ? "לסיכום ⭐" : "לענן הבא ☁️"}</button>`);
    const next = $("nextBtn");
    next.addEventListener("click", goNext);
    setTimeout(() => { state.locked = false; next.focus({ preventScroll: true }); }, 700);
  } else {
    state.mistakeThisQuestion = true;
    state.wrongCount++;
    btn.classList.add("is-wrong");
    btn.disabled = true;
    Sound.wrong();

    const rightNumber = opt.quantity === q.quantity;
    const rightGender = opt.gender === q.item.gender;
    let message;
    if (rightNumber) {
      // מספר נכון, מין לא נכון – בדיקה ביחיד (בשני המצבים)
      message = `🤔 ${singularCheck(q)}${noteHTML(q)}`;
    } else if (rightGender) {
      message = "ספור שוב את הפריטים בענן 🔍";
      flashCount();
    } else {
      message = "ספור שוב את הפריטים, ואז בדוק ביחיד אם זה זכר או נקבה 🔍";
      flashCount();
    }
    setFeedback("oops", `<span class="feedback-text">${message}</span>`);

    // במצב 4 תשובות: אחרי 2 טעויות מדגישים בעדינות את התשובה הנכונה
    if (state.mode === 4 && state.wrongCount >= 2) {
      const right = els.answers.find((b) => q.options[Number(b.dataset.index)].correct);
      right.classList.add("is-reveal");
    }
    setTimeout(() => { state.locked = false; }, 800);
  }
}

function goNext() {
  if (state.locked || !state.done) return;
  state.locked = true;
  if (state.index < QUESTIONS_PER_GAME - 1) {
    state.index++;
    showQuestion();
  } else {
    showSummary();
  }
}

/* כוכב "עף" מהכפתור אל המשבצת שלו במד ההתקדמות */
function flyStar(fromEl, kind) {
  const slot = els.stars.children[state.index];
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
    slot.className = "star-slot filled" + (kind === "silver" ? " silver" : "");
    slot.innerHTML = STAR_SVG(kind);
    slot.setAttribute("aria-label", kind === "gold" ? "כוכב זהב" : "כוכב כסף");
  }, 820);
}

function showSummary() {
  const firstTry = state.results.filter((r) => r === "gold").length;
  let title;
  if (firstTry >= 9) title = "🏆 אלוף הזכר והנקבה! מושלם!";
  else if (firstTry >= 6) title = "🌟 מצוין! עבודה נהדרת!";
  else if (firstTry >= 3) title = "👍 יפה מאוד! ממשיכים להתאמן!";
  else title = "💪 כל הכבוד שסיימת! נתרגל שוב ונשתפר!";

  els.summaryTitle.textContent = title;
  renderStars(els.summaryStars, state.results);
  els.summaryScore.innerHTML =
    `ענית נכון בניסיון הראשון על <span dir="ltr">${firstTry}</span> מתוך <span dir="ltr">${QUESTIONS_PER_GAME}</span> שאלות`;

  els.reviewList.innerHTML = "";
  state.questions.forEach((q) => {
    const li = document.createElement("li");
    li.innerHTML = `<span class="review-icon">${itemIconHTML(q.item)}</span><span class="nq">${q.correct}</span>`;
    els.reviewList.append(li);
  });

  showScreen("summary");
  Sound.end();
  if (firstTry >= 9) confetti();
  setTimeout(() => { state.locked = false; }, 400);
}

function confetti() {
  const colors = ["#FF8A8A", "#FFB870", "#FFE170", "#8FDB8F", "#7EC8F2", "#B99CF0", "#FF8FC0"];
  els.confetti.innerHTML = "";
  for (let i = 0; i < 70; i++) {
    const p = document.createElement("i");
    p.style.left = Math.random() * 100 + "vw";
    p.style.background = colors[i % colors.length];
    p.style.setProperty("--dx", (Math.random() * 30 - 15) + "vw");
    p.style.setProperty("--rot", (Math.random() * 720 - 360) + "deg");
    p.style.animationDuration = 3.5 + Math.random() * 3 + "s";
    p.style.animationDelay = Math.random() * 1.5 + "s";
    els.confetti.append(p);
  }
  setTimeout(() => { els.confetti.innerHTML = ""; }, 8500);
}

/* =========================================================
   חיבור כפתורים
   ========================================================= */
$("startBtn").addEventListener("click", () => { Sound.ensure(); startGame(); });
$("summaryNewBtn").addEventListener("click", () => { els.confetti.innerHTML = ""; startGame(); });
$("newGameBtn").addEventListener("click", startGame);
$("homeBtn").addEventListener("click", () => showScreen("welcome"));
els.hint.addEventListener("click", showHint);
els.modeCards.forEach((card, i) => {
  card.addEventListener("click", () => setMode(Number(card.dataset.mode)));
  card.addEventListener("keydown", (e) => {
    if (["ArrowRight", "ArrowLeft", "ArrowUp", "ArrowDown"].includes(e.key)) {
      e.preventDefault();
      const nextCard = els.modeCards[(i + 1) % els.modeCards.length];
      setMode(Number(nextCard.dataset.mode));
      nextCard.focus();
    }
  });
});
setMode(2);
els.mute.addEventListener("click", () => {
  Sound.muted = !Sound.muted;
  els.mute.textContent = Sound.muted ? "🔇" : "🔊";
  els.mute.setAttribute("aria-label", Sound.muted ? "הפעלת צלילים" : "השתקת צלילים");
});

/* =========================================================
   בדיקה עצמית (נכתבת לקונסול בטעינת הדף)
   ========================================================= */
function selfTest() {
  const errors = [];
  const fail = (msg) => { if (errors.length < 40) errors.push(msg); };
  const plain = stripNiqqud;
  const hasNumberWord = (text) => plain(text).split(/\s+/).some((w) => ALL_NUMBER_WORDS.includes(w));
  const report = [];

  // --- מאגר הפריטים ---
  const fields = ["singular", "plural", "gender", "category"];
  const singulars = new Set();
  const icons = new Set();
  ITEMS.forEach((it, i) => {
    fields.forEach((f) => { if (!it[f]) fail(`פריט ${i} חסר שדה ${f}`); });
    if (typeof it.tricky !== "boolean") fail(`פריט ${it.singular}: חסר דגל tricky`);
    if (!it.emoji && !(it.svg && SVG_ICONS[it.svg])) fail(`פריט ${it.singular}: אין אימוג'י או ציור`);
    if (!["m", "f"].includes(it.gender)) fail(`פריט ${it.singular}: מין לא תקין`);
    if (singulars.has(plain(it.singular))) fail(`פריט כפול: ${it.singular}`);
    singulars.add(plain(it.singular));
    const icon = it.emoji || "svg:" + it.svg;
    if (icons.has(icon)) fail(`אימוג'י כפול: ${icon}`);
    icons.add(icon);
    if (hasMisleadingPlural(it) && !it.tricky) fail(`${it.singular}: סיומת רבים מטעה אבל לא מסומן tricky`);
    // ניקוד: כל מילה (ובכל מילה – כל אות ש עם שין/שׂין)
    [it.singular, it.plural].forEach((w) => {
      if (!hasNiqqud(w)) fail(`${plain(w)}: אין ניקוד`);
      if (/ש(?![ְ-ׇּ]*[ׁׂ])/.test(w)) fail(`${w}: ש בלי נקודת שין/שׂין`);
    });
  });
  const mCount = ITEMS.filter((i) => i.gender === "m").length;
  const fCount = ITEMS.length - mCount;
  if (ITEMS.length < 24) fail(`במאגר רק ${ITEMS.length} פריטים`);
  if (Math.abs(mCount - fCount) > 2) fail(`המאגר לא מאוזן: ${mCount} זכר, ${fCount} נקבה`);
  Object.entries(NUMBER_WORDS).forEach(([n, forms]) => ["m", "f"].forEach((g) => {
    if (!hasNiqqud(forms[g])) fail(`מילת המספר ${n}/${g} בלי ניקוד`);
    if (/ש(?![ְ-ׇּ]*[ׁׂ])/.test(forms[g])) fail(`${forms[g]}: ש בלי נקודת שין/שׂין`);
  }));
  report.push(`מאגר: ${ITEMS.length} פריטים (${mCount} זכר, ${fCount} נקבה), ${ITEMS.filter((i) => i.tricky).length} מבלבלים, הכול מנוקד`);

  // --- בדיקת אפשרות אחת לפי כללי צורת המספר ---
  const checkOption = (name, item, o) => {
    if (!hasNiqqud(o.text)) fail(`${name}: "${o.text}" בלי ניקוד`);
    if (!ALLOWED_QUANTITIES.includes(o.quantity)) fail(`${name}: כמות ${o.quantity} באפשרות`);
    const words = o.text.split(" ");
    if (o.quantity === 1) {
      if (words.length !== 2 || words[0] !== item.singular || words[1] !== NUMBER_WORDS[1][o.gender]) fail(`${name}: "${o.text}" – ל-1 צריך יחיד + אֶחָד/אַחַת`);
    } else {
      if (words.length < 2 || words.slice(1).join(" ") !== item.plural) fail(`${name}: "${o.text}" – צריך מספר + רבים`);
      if (words[0] !== NUMBER_WORDS[o.quantity][o.gender]) fail(`${name}: מילת מספר שגויה "${words[0]}"`);
      if (o.quantity === 2 && !["שני", "שתי"].includes(plain(words[0]))) fail(`${name}: ל-2 צריך שְׁנֵי/שְׁתֵּי`);
    }
  };

  // --- בדיקת שאלה ---
  const checkQuestion = (q, mode) => {
    const { item, quantity } = q;
    const name = `[${mode}] ${plain(item.singular)}×${quantity}`;
    if (!ALLOWED_QUANTITIES.includes(quantity) || quantity === 8 || quantity < 1 || quantity > 10) fail(`${name}: כמות לא חוקית`);
    if (q.label !== (quantity === 1 ? item.singular : item.plural)) fail(`${name}: תווית שגויה "${q.label}"`);
    if (!hasNiqqud(q.label)) fail(`${name}: תווית בלי ניקוד`);
    if (hasNumberWord(q.label)) fail(`${name}: בתווית יש מילת מספר`);

    const texts = q.options.map((o) => plain(o.text));
    if (new Set(texts).size !== q.options.length) fail(`${name}: יש אפשרויות זהות`);
    const correctOpts = q.options.filter((o) => o.correct);
    if (correctOpts.length !== 1) fail(`${name}: ${correctOpts.length} תשובות נכונות`);
    else if (correctOpts[0].quantity !== quantity || correctOpts[0].gender !== item.gender ||
             correctOpts[0].text !== phrase(item, quantity, item.gender)) fail(`${name}: התשובה הנכונה לא תואמת כמות ומין`);
    q.options.forEach((o) => checkOption(name, item, o));

    if (mode === 2) {
      if (q.options.length !== 2) fail(`${name}: צריך 2 אפשרויות, יש ${q.options.length}`);
      if (q.options.some((o) => o.quantity !== quantity)) fail(`${name}: במצב 2 כל האפשרויות בכמות הנכונה`);
      if (new Set(q.options.map((o) => o.gender)).size !== 2) fail(`${name}: צריך זכר ונקבה`);
    } else {
      if (q.options.length !== 4) fail(`${name}: צריך 4 אפשרויות, יש ${q.options.length}`);
      const n = q.neighbor;
      if (Math.abs(n - quantity) !== 1 || n < 1 || n > 10 || n === 8) fail(`${name}: כמות שכנה לא חוקית ${n}`);
      [quantity, n].forEach((qty) => ["m", "f"].forEach((g) => {
        if (q.options.filter((o) => o.quantity === qty && o.gender === g).length !== 1) fail(`${name}: חסרה האפשרות ${qty}/${g}`);
      }));
    }
  };

  // כל שאלה אפשרית בשני המצבים
  [2, 4].forEach((mode) => ITEMS.forEach((it) => ALLOWED_QUANTITIES.forEach((qn) => {
    for (let r = 0; r < (mode === 4 ? 4 : 1); r++) checkQuestion(buildQuestion(it, qn, mode), mode);
  })));
  report.push(`כל השאלות האפשריות (${ITEMS.length}×${ALLOWED_QUANTITIES.length}) בשני המצבים`);

  // --- 500 משחקים מדומים לכל מצב ---
  const GAMES = 500;
  [2, 4].forEach((mode) => {
    const neighbors = {};
    for (let g = 0; g < GAMES; g++) {
      const game = generateGame(mode);
      const tag = `[${mode}] משחק ${g}`;
      if (game.length !== QUESTIONS_PER_GAME) fail(`${tag}: ${game.length} שאלות`);
      const nouns = new Set(game.map((q) => plain(q.item.singular)));
      if (nouns.size !== game.length) fail(`${tag}: שם עצם חוזר`);
      const m = game.filter((q) => q.item.gender === "m").length;
      if (m < 4 || m > 6) fail(`${tag}: ${m} שמות עצם בזכר`);
      const tricky = game.filter((q) => q.item.tricky).length;
      if (tricky < 3) fail(`${tag}: רק ${tricky} מילים מבלבלות`);
      const counts = {};
      game.forEach((q) => {
        counts[q.quantity] = (counts[q.quantity] || 0) + 1;
        if (q.mode !== mode) fail(`${tag}: שאלה במצב שגוי`);
        checkQuestion(q, mode);
        if (mode === 4) neighbors[`${q.quantity}→${q.neighbor}`] = true;
      });
      if (!(counts[1] >= 1 && counts[1] <= 2)) fail(`${tag}: הכמות 1 מופיעה ${counts[1] || 0} פעמים`);
      if (!(counts[2] >= 1 && counts[2] <= 2)) fail(`${tag}: הכמות 2 מופיעה ${counts[2] || 0} פעמים`);
      Object.entries(counts).forEach(([qn, c]) => { if (c > 2) fail(`${tag}: הכמות ${qn} מופיעה ${c} פעמים`); });
      if (counts[8]) fail(`${tag}: הופיעה הכמות 8`);
    }
    report.push(mode === 2
      ? `מצב "2 תשובות": ${GAMES} משחקים מדומים`
      : `מצב "4 תשובות": ${GAMES} משחקים מדומים (זוגות כמות→שכנה שהופיעו: ${Object.keys(neighbors).sort((a, b) => parseInt(a) - parseInt(b)).join(", ")})`);
  });

  console.group("selfTest – ענן שם המספר");
  if (errors.length) {
    console.error(`❌ selfTest: נמצאו בעיות (${errors.length}${errors.length >= 40 ? "+" : ""})`);
    errors.forEach((e) => console.error("  • " + e));
  } else {
    console.log("✅ selfTest עבר – כל הבדיקות תקינות:");
    report.forEach((line) => console.log("  ✓ " + line));
  }
  console.groupEnd();
  return errors.length === 0;
}

selfTest();
