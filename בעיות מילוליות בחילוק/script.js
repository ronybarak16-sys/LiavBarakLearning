/* =========================================================
   בעיות מילוליות בחילוק – לוגיקת המשחק
   (תבניות הבעיות נמצאות ב-problems.js)
   ========================================================= */
"use strict";

const PROBLEMS_PER_GAME = 10;
const OTHER_KINDS = ["multiply", "subtract", "add"]; // במשחק 2: סיפור אחד מכל סוג, והשאר חילוק

/* מגבלות כלליות (לוח הכפל) ומגבלות נוספות למשחק 1, כדי שההמחשה תיכנס למסך */
const GENERAL_LIMITS = { n: [2, 10], answer: [2, 10], maxTotal: 100 };
const VISUAL_LIMITS  = { n: [2, 6],  answer: [2, 8],  maxTotal: 48 };

const GAME_NAMES = {
  1: "חלוקה שווה עם המחשה 🍽️",
  2: "מזהים את התרגיל 🔍",
};

const KIND_INFO = {
  sharing:  { icon: "🧺", tag: "🧺 חלוקה לקבוצות שוות – מחפשים כמה יש בכל קבוצה" },
  grouping: { icon: "📦", tag: "📦 חלוקה לפי כמות – מחפשים כמה קבוצות יש" },
  multiply: { icon: "✖️", tag: "✖️ כפל – מחפשים כמה יש בכל הקבוצות ביחד" },
  subtract: { icon: "➖", tag: "➖ חיסור – מחפשים כמה נשאר" },
  add:      { icon: "➕", tag: "➕ חיבור – מחפשים כמה יש ביחד" },
};

/* הפעולות: הסימן והחישוב. שני סוגי החילוק משתמשים באותה פעולה */
const OPERATIONS = {
  divide:   { sign: "÷", compute: (a, b) => a / b },
  multiply: { sign: "×", compute: (a, b) => a * b },
  subtract: { sign: "−", compute: (a, b) => a - b },
  add:      { sign: "+", compute: (a, b) => a + b },
};
const isDivision = (kind) => kind === "sharing" || kind === "grouping";
const operationOf = (kind) => (isDivision(kind) ? "divide" : kind);

const FLY_MS = 450;          // זמן המעבר של פריט אחד בהמחשה
const CLICK_BLOCK_MS = 500;  // חסימת לחיצות קצרה אחרי תשובה שגויה

/* ================= כלי עזר ================= */

const $ = (id) => document.getElementById(id);
const randInt = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = randInt(0, i);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** עוטף מספר או תרגיל באלמנט dir="ltr" */
const ltr = (content, cls = "") => `<span class="ltr ${cls}" dir="ltr">${content}</span>`;

/** התרגיל של הבעיה, עם התוצאה או עם סימן שאלה */
const exerciseText = (p, result) => `${p.total} ${OPERATIONS[operationOf(p.kind)].sign} ${p.n} = ${result}`;
const fullExercise = (p) => exerciseText(p, p.answer);

/* ================= יצירת בעיות ================= */

/**
 * מגריל מספרים לתבנית. המחלק והתשובה תמיד שונים זה מזה:
 * כך "מספר הקבוצות" הוא תמיד מסיח אמיתי, והרמזים לא חושפים את התשובה.
 */
function makeProblem(template, extra = GENERAL_LIMITS) {
  if (!isDivision(template.kind)) return makeOtherProblem(template);
  const range = (key) => [
    Math.max(template.limits[key][0], extra[key][0]),
    Math.min(template.limits[key][1], extra[key][1]),
  ];
  const [nLo, nHi] = range("n");
  const [aLo, aHi] = range("answer");
  const pairs = [];
  for (let n = nLo; n <= nHi; n++) {
    for (let a = aLo; a <= aHi; a++) {
      if (n !== a && n * a <= extra.maxTotal) pairs.push([n, a]);
    }
  }
  const [n, answer] = pick(pairs);
  return { template, kind: template.kind, total: n * answer, n, answer };
}

/**
 * סיפור כפל, חיסור או חיבור. המספר הגדול תמיד מתחלק בקטן,
 * כדי שגם כאן תרגילי החילוק ייראו הגיוניים ואי אפשר יהיה לפסול אותם בלי לקרוא.
 */
function makeOtherProblem(template) {
  const { kind, limits } = template;
  const choices = [];
  for (let n = limits.n[0]; n <= limits.n[1]; n++) {
    for (let total = n * 2; total <= limits.total[1]; total += n) {
      const problem = { template, kind, total, n, answer: OPERATIONS[kind].compute(total, n) };
      if (total >= limits.total[0] && problem.answer <= GENERAL_LIMITS.maxTotal &&
        problem.answer !== n && wrongDivisors(problem).length) choices.push(problem);
    }
  }
  return pick(choices);
}

/** מחלקים אחרים (2–10) של המספר הגדול, שהתוצאה שלהם שונה מהתשובה הנכונה */
function wrongDivisors({ total, n, answer }) {
  const list = [];
  for (let d = 2; d <= 10; d++) if (d !== n && total % d === 0 && total / d !== answer) list.push(d);
  return list;
}

/** בונה 10 בעיות למשחק, בלי לחזור על תבנית. במשחק 2: 7 סיפורי חילוק ו-3 אחרים */
function buildGame(game) {
  const ofKind = (kind) => shuffle(PROBLEM_TEMPLATES.filter((t) => t.kind === kind));
  if (game === 1) {
    return ofKind("sharing").slice(0, PROBLEMS_PER_GAME).map((t) => makeProblem(t, VISUAL_LIMITS));
  }
  const others = OTHER_KINDS.map((kind) => ofKind(kind)[0]);
  const divisions = PROBLEMS_PER_GAME - others.length;
  const sharing = Math.floor(divisions / 2) + randInt(0, 1); // 3 או 4, והשאר מהסוג השני
  return shuffle([
    ...ofKind("sharing").slice(0, sharing),
    ...ofKind("grouping").slice(0, divisions - sharing),
    ...others,
  ]).map((t) => makeProblem(t));
}

/* ================= אפשרויות תשובה ================= */

/** מוסיף לרשימה את המועמד הראשון שחיובי ועוד לא נמצא בה */
function addFirstFree(values, candidates) {
  const free = candidates.find((v) => v > 0 && !values.includes(v));
  if (free !== undefined) values.push(free);
}

/** משחק 1: נכון, מספר הקבוצות, ±1, ועוד מספר סביר */
function visualOptions({ n, answer }) {
  const values = [answer, n];
  addFirstFree(values, shuffle([answer - 1, answer + 1]));
  addFirstFree(values, [...shuffle([answer - 2, answer + 2]), answer + 3]);
  return toNumberOptions(values, { n, answer });
}

/** משחק 2, שלב 2: נכון + 3 מסיחים מתוך ±1, ±2 והמספר הקטן. בכפל: גם קבוצה אחת יותר או פחות */
function resultOptions({ kind, total, n, answer }) {
  const values = [answer];
  const pool = shuffle(kind === "multiply"
    ? [answer - total, answer + total, answer - n, answer + n]
    : [answer - 1, answer + 1, answer - 2, answer + 2, n]);
  for (let i = 0; i < 3; i++) addFirstFree(values, pool);
  return toNumberOptions(values, { n, answer });
}

function toNumberOptions(values, { n, answer }) {
  return shuffle(values).map((v) => ({
    label: String(v),
    value: v,
    correct: v === answer,
    type: v === answer ? "correct" : v === n ? "divisor" : "other",
  }));
}

/**
 * משחק 2, שלב 1: ארבעה תרגילים, רק אחד מתאים.
 * המבנה זהה בכל סיפור – שני תרגילי חילוק ושניים מתוך כפל/חיסור/חיבור –
 * כדי שאי אפשר יהיה לנחש את הפעולה לפי הכפתורים.
 */
function exerciseOptions(problem) {
  const { total, kind } = problem;
  const correctType = operationOf(kind);
  const others = shuffle(OTHER_KINDS.filter((k) => k !== kind));
  const shownOthers = isDivision(kind) ? others.slice(0, 2) : [kind, others[0]];
  const option = (type, operation, b) => ({
    type,
    label: `${total} ${OPERATIONS[operation].sign} ${b} = ?`,
    value: OPERATIONS[operation].compute(total, b),
    divisor: b,
    correct: type === correctType,
  });
  return shuffle([
    option("divide", "divide", problem.n),
    option("wrongDivisor", "divide", pick(wrongDivisors(problem))),
    ...shownOthers.map((k) => option(k, k, problem.n)),
  ]);
}

/* ================= טקסטים: סיפור, רמזים, הודעות ================= */

/** הסיפור כ-HTML. ברמז 1 מודגשים הביטויים, ברמז 2 גם המספרים */
function storyHtml(problem, hintLevel) {
  const { template, total, n } = problem;
  const phrases = template.keyPhrases.join("|");
  const re = new RegExp(`([^\\s{]*־)?\\{(total|n)\\}|${phrases}`, "g");
  return template.text.replace(re, (match, prefix, key) => {
    if (!key) return `<span class="phrase ${hintLevel >= 1 ? "on" : ""}">${match}</span>`;
    const role = key === "total" ? "num-total" : "num-given";
    const number = ltr(key === "total" ? total : n, `num ${role} ${hintLevel >= 2 ? "on" : ""}`);
    // אות שימוש עם מקף ("ל־") נשארת צמודה למספר באותה שורה
    return prefix ? `<span class="nb">${prefix}${number}</span>` : number;
  });
}

/** טקסט הרמז לפי רמה (1–3). אף רמה לא מציגה את התשובה */
function hintHtml(problem, level, game) {
  const { kind, total, n } = problem;
  if (level === 1) {
    return game === 1
      ? "💡 שימו לב למילים המסומנות בסיפור. הן מספרות לנו איך מחלקים."
      : "💡 שימו לב למילים המסומנות בסיפור. הן מספרות לנו מה קורה לכמות.";
  }
  if (level === 2) {
    const t = ltr(total, "num num-total on");
    const g = ltr(n, "num num-given on");
    return "💡 " + {
      sharing:  `המספר הכולל הוא ${t}. מספר הקבוצות הוא ${g} – מחפשים כמה בכל קבוצה`,
      grouping: `המספר הכולל הוא ${t}. בכל קבוצה יש ${g} – מחפשים כמה קבוצות`,
      multiply: `מספר הקבוצות הוא ${g}. בכל קבוצה יש ${t} – מחפשים כמה יש בסך הכול`,
      subtract: `הכמות בהתחלה היא ${t}. הכמות שירדה היא ${g} – מחפשים כמה נשאר`,
      add:      `כמות אחת היא ${t}. הכמות השנייה היא ${g} – מחפשים כמה יש ביחד`,
    }[kind];
  }
  const exercise = {
    multiply: `${Array(n).fill(total).join(" + ")} = ?`, // כפל כחיבור חוזר
    subtract: `${n} + ? = ${total}`,
    add: `${total} + ${n} = ?`,
  }[kind] || `${n} × ? = ${total}`;
  const link = `💡 חשבו: ${ltr(exercise, "eq")}`;
  return game === 1 ? `${link}<br>אפשר ללחוץ על 'הצג המחשה' 👀` : link;
}

/** הודעה מכוונת לפי סוג הטעות */
function wrongMessage(game, step, problem, option) {
  if (game === 1) {
    return option.type === "divisor"
      ? problem.template.confusion
      : "כמעט! נסו לחשב שוב או לחצו על 'הצג המחשה' 👀";
  }
  if (step === 1) {
    const storyHelp = {
      multiply: "בכל קבוצה יש אותה כמות, ומחפשים כמה יש בסך הכול – איזו פעולה מתאימה?",
      subtract: "חלק מהכמות ירד, ומחפשים כמה נשאר – איזו פעולה מתאימה?",
      add: "יש שתי כמויות, ומחפשים כמה יש ביחד – איזו פעולה מתאימה?",
    }[problem.kind];
    return storyHelp || {
      add: "כאן לא מוסיפים עוד – מחלקים כמות גדולה לחלקים שווים",
      multiply: "כאן מחלקים כמות גדולה לחלקים – משתמשים בחילוק, לא בכפל",
      subtract: "לא מורידים פעם אחת – מחלקים לקבוצות שוות",
      wrongDivisor: "בדקו בכמה מחלקים – איזה מספר כתוב בסיפור?",
    }[option.type];
  }
  return isDivision(problem.kind)
    ? "בדוק שוב מה מחלקים ובכמה חלקים, או לחץ על רמז 💡"
    : "כמעט! בדוק שוב את החישוב, או לחץ על רמז 💡";
}

/** הודעת ההצלחה: התרגיל המלא ומשפט שמחבר אותו לסיפור */
function successHtml(problem) {
  const line = problem.template.answerLine.replace("{a}", ltr(problem.answer));
  return `<b>כל הכבוד! <span class="nb">${ltr(fullExercise(problem), "eq")} 🎉</span></b><br>${line}`;
}

/* ================= צלילים (Web Audio) ================= */

let audioCtx = null;
let muted = false;

function tone(freq, duration, volume = 0.12, delay = 0, type = "sine") {
  if (muted) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === "suspended") audioCtx.resume();
    const t = audioCtx.currentTime + delay;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(volume, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(gain).connect(audioCtx.destination);
    osc.start(t);
    osc.stop(t + duration + 0.05);
  } catch (e) { /* אין תמיכה בשמע – ממשיכים בלי צליל */ }
}

const sounds = {
  land:    (group) => tone(440 + group * 45, 0.12, 0.05),
  correct: () => [523, 659, 784].forEach((f, i) => tone(f, 0.3, 0.11, i * 0.1)),
  wrong:   () => { tone(300, 0.2, 0.08, 0, "triangle"); tone(250, 0.28, 0.08, 0.13, "triangle"); },
  finish:  () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.38, 0.1, i * 0.15)),
};

function toggleMute() {
  muted = !muted;
  $("mute-btn").textContent = muted ? "🔇" : "🔊";
  $("mute-btn").setAttribute("aria-label", muted ? "הפעלת צלילים" : "השתקת צלילים");
}

/* ================= מסכים וטיימרים ================= */

let timers = [];

/** טיימר שמתבטל אוטומטית כשעוברים בעיה או מסך */
function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
function clearTimers() { timers.forEach(clearTimeout); timers = []; }

function showScreen(name) {
  document.querySelectorAll(".screen").forEach((s) => s.classList.toggle("active", s.id === `screen-${name}`));
}

function goToSelect() {
  clearTimers();
  $("confetti").innerHTML = "";
  showScreen("select");
}

/* ================= מהלך המשחק ================= */

const state = {
  game: 1,
  problems: [],
  index: 0,
  stars: [],        // "gold" / "silver" לכל בעיה שנפתרה
  step: 1,          // שלב במשחק 2
  options: [],
  wrongInStep: 0,
  mistakes: 0,      // טעויות בבעיה כולה
  hintLevel: 0,
  locked: false,
};

const currentProblem = () => state.problems[state.index];

function startGame(game) {
  clearTimers();
  $("confetti").innerHTML = "";
  Object.assign(state, { game, problems: buildGame(game), index: 0, stars: [] });
  $("game-panel").classList.toggle("game-1", game === 1);
  $("game-panel").classList.toggle("game-2", game === 2);
  $("hud-name").textContent = GAME_NAMES[game];
  showScreen("game");
  showProblem();
}

function showProblem() {
  clearTimers();
  Object.assign(state, { step: 1, mistakes: 0, hintLevel: 0 });
  const problem = currentProblem();
  $("hud-current").textContent = state.index + 1;
  $("story-emoji").textContent = problem.template.item.emoji;
  $("btn-next").hidden = true;
  renderStars($("star-meter"), state.stars);
  renderStory();
  setMessage("");
  if (state.game === 1) {
    buildStage(problem);
    showOptions(visualOptions(problem));
  } else {
    showExerciseStep(problem);
  }
}

function renderStory() {
  $("story").innerHTML = storyHtml(currentProblem(), state.hintLevel);
}

function showExerciseStep(problem) {
  $("solved-row").hidden = true;
  $("question").textContent = "איזה תרגיל מתאים לסיפור?";
  showOptions(exerciseOptions(problem), true);
}

function showResultStep(problem) {
  state.step = 2;
  $("chosen-exercise").textContent = exerciseText(problem, "?");
  $("kind-tag").textContent = KIND_INFO[problem.kind].tag;
  $("kind-tag").className = `kind-tag ${problem.kind}`;
  $("solved-row").hidden = false;
  $("question").innerHTML = `מה התוצאה? <span class="unit">${problem.template.ask}</span>`;
  setMessage("");
  showOptions(resultOptions(problem));
}

function showOptions(options, areExercises = false) {
  state.options = options;
  state.wrongInStep = 0;
  state.locked = false;
  const box = $("options");
  box.classList.toggle("exercises", areExercises);
  box.innerHTML = options
    .map((o, i) => `<button class="option" type="button" data-index="${i}">${ltr(o.label)}</button>`)
    .join("");
}

/** kind: good / soft / hint – קובע את צבע הרקע */
function setMessage(html, kind = "") {
  $("message").innerHTML = html;
  $("message-box").className = `message-box ${kind}`;
}

function onOptionClick(event) {
  const button = event.target.closest(".option");
  if (!button || button.disabled || state.locked) return;
  state.locked = true;
  const option = state.options[Number(button.dataset.index)];
  if (option.correct) handleCorrect(button);
  else handleWrong(button, option);
}

function handleWrong(button, option) {
  sounds.wrong();
  state.mistakes++;
  state.wrongInStep++;
  button.disabled = true;
  button.classList.add("wrong");
  setMessage(wrongMessage(state.game, state.step, currentProblem(), option), "soft");
  if (state.wrongInStep === 2) {
    const right = state.options.findIndex((o) => o.correct);
    $("options").children[right].classList.add("guide");
  }
  later(() => { state.locked = false; }, CLICK_BLOCK_MS);
}

function handleCorrect(button) {
  sounds.correct();
  const problem = currentProblem();
  [...$("options").children].forEach((b) => {
    b.disabled = true;
    b.classList.remove("guide");
    if (b !== button && !b.classList.contains("wrong")) b.classList.add("faded");
  });
  button.classList.add("right");

  if (state.game === 2 && state.step === 1) {
    setMessage("נכון! זה התרגיל שמתאים לסיפור 👏", "good");
    later(() => showResultStep(problem), 1100);
    return;
  }

  const star = state.mistakes === 0 ? "gold" : "silver";
  state.stars.push(star);
  flyStar(button, star);
  setMessage(successHtml(problem), "good");
  $("btn-next").textContent = state.index + 1 < PROBLEMS_PER_GAME ? "לשאלה הבאה" : "לסיכום 🌈";
  $("btn-next").hidden = false;
  $("btn-next").focus({ preventScroll: true });
}

function onNext() {
  $("btn-next").hidden = true;
  if (state.index + 1 < PROBLEMS_PER_GAME) {
    state.index++;
    showProblem();
  } else {
    showSummary();
  }
}

/** כל לחיצה נותנת את רמת העזרה הבאה. לא משפיע על כוכבים */
function onHint() {
  state.hintLevel = Math.min(3, state.hintLevel + 1);
  renderStory();
  setMessage(hintHtml(currentProblem(), state.hintLevel, state.game), "hint");
}

/* ================= כוכבים ================= */

/** מצייר 10 משבצות. newest = אינדקס של כוכב שזה עתה נחת (מקבל הנפשה) */
function renderStars(box, stars, newest = -1) {
  box.innerHTML = Array.from({ length: PROBLEMS_PER_GAME }, (_, i) =>
    `<span class="star-slot ${stars[i] || ""} ${i === newest ? "new" : ""}">${stars[i] ? "<span>⭐</span>" : ""}</span>`
  ).join("");
  const gold = stars.filter((s) => s === "gold").length;
  box.setAttribute("aria-label", `כוכבי זהב: ${gold}, כוכבי כסף: ${stars.length - gold}`);
}

/** כוכב שעף מהתשובה אל המקום שלו במד */
function flyStar(fromEl, star) {
  const slotIndex = state.stars.length - 1;
  const land = () => renderStars($("star-meter"), state.stars, slotIndex);
  const el = document.createElement("span");
  if (!el.animate) { land(); return; }
  el.className = `fly-star ${star}`;
  el.textContent = "⭐";
  document.body.appendChild(el);
  const center = (node) => {
    const r = node.getBoundingClientRect();
    return [r.left + r.width / 2 - 20, r.top + r.height / 2 - 20];
  };
  const [x1, y1] = center(fromEl);
  const [x2, y2] = center($("star-meter").children[slotIndex]);
  el.animate([
    { transform: `translate(${x1}px, ${y1}px) scale(0.5)`, opacity: 0 },
    { transform: `translate(${x1}px, ${y1 - 30}px) scale(1.3)`, opacity: 1, offset: 0.3 },
    { transform: `translate(${x2}px, ${y2}px) scale(0.7) rotate(360deg)`, opacity: 1 },
  ], { duration: 900, easing: "ease-in-out" }).onfinish = () => { el.remove(); land(); };
}

/* ================= המחשה (משחק 1) ================= */

/** מידות כל סוג כלי, ביחס לגודל הפריט: ראש, בסיס וריווח פנימי */
const CONTAINER_SHAPES = {
  plate:  { top: 0,    base: 0,    padX: 0.75, padY: 0.5 },
  bowl:   { top: 0,    base: 0,    padX: 0.6,  padY: 0.45 },
  box:    { top: 0.4,  base: 0,    padX: 0.3,  padY: 0.2 },
  basket: { top: 0.7,  base: 0,    padX: 0.35, padY: 0.25 },
  bucket: { top: 0.6,  base: 0,    padX: 0.35, padY: 0.3 },
  bag:    { top: 0.6,  base: 0,    padX: 0.35, padY: 0.25 },
  kid:    { top: 1.3,  base: 0,    padX: 0.3,  padY: 0.2 },
  page:   { top: 0,    base: 0,    padX: 0.3,  padY: 0.25 },
  vase:   { top: 0,    base: 1.2,  padX: 0.2,  padY: 0.05 },
  shelf:  { top: 0,    base: 0.25, padX: 0.25, padY: 0.1 },
  tray:   { top: 0,    base: 0,    padX: 0.35, padY: 0.3 },
  tank:   { top: 0,    base: 0,    padX: 0.35, padY: 0.35 },
  mat:    { top: 0,    base: 0,    padX: 0.4,  padY: 0.3 },
};
const KID_FACES = ["👧", "👦", "🧒", "👧🏽", "👦🏻", "🧒🏾"];
const COUNTER_H = 25;

const stage = { problem: null, items: [], groups: [], layout: null, mat: null, dealing: false, dealt: false };

/** סדר החלוקה: פריט אחד לכל קבוצה, ואז עוד סיבוב (כמו חלוקת קלפים) */
function dealOrder(total, groups) {
  return Array.from({ length: total }, (_, i) => i % groups);
}

/**
 * מוצא את הסידור הטוב ביותר שבו הערימה וכל הכלים נכנסים לשטח:
 * פריטים גדולים ככל האפשר, ועדיפות לכלים רחבים ולא גבוהים וצרים.
 */
function computeStageLayout(width, height, problem) {
  let best = null;
  for (const rows of problem.n > 3 ? [1, 2] : [1]) {
    for (let cols = 1; cols <= Math.min(problem.answer, 5); cols++) {
      for (let size = 46; size >= 9; size--) {
        const layout = tryStageLayout(width, height, problem, rows, cols, size);
        if (!layout) continue;
        const aspect = layout.box.w / layout.box.bodyH;
        const score = size * Math.sqrt(Math.min(1, aspect / 1.4));
        if (!best || score > best.score) best = { ...layout, score };
        break; // הגודל הגדול ביותר לסידור הזה
      }
    }
  }
  return best;
}

/** מחשב סידור אחד: rows שורות של כלים, cols פריטים בשורה בתוך כלי. null אם לא נכנס */
function tryStageLayout(width, height, { total, n, answer, template }, rows, cols, size) {
  const shape = CONTAINER_SHAPES[template.group.container];
  const cell = size * 1.12;
  const perRow = Math.ceil(n / rows);
  const slotW = width / perRow;
  const contentW = cols * cell + 2 * (shape.padX * size + 4);
  if (contentW > slotW - 12) return null;

  const pileCols = Math.min(Math.floor((width - 30) / cell), Math.ceil(Math.sqrt(total) * 2));
  const pileH = Math.ceil(total / pileCols) * cell + 8;
  const padY = shape.padY * size + 4;
  const unit = Math.max(size, 18);
  const box = {
    top: shape.top * unit,
    base: shape.base * unit,
    bodyH: Math.ceil(answer / cols) * cell + 2 * padY,
    w: Math.min(slotW - 12, Math.max(contentW, 84)),
  };
  box.h = box.top + box.bodyH + box.base + COUNTER_H;
  const free = height - pileH - rows * (box.h + 6) - 12;
  return free < 0 ? null : { width, size, cell, pileCols, pileH, rows, perRow, slotW, cols, padY, box, free };
}

/** בונה את הכלים ואת ערימת הפריטים לבעיה */
function buildStage(problem) {
  const { template, total, n } = problem;
  const { container } = template.group;
  const el = $("stage");
  el.innerHTML = "";
  Object.assign(stage, { problem, dealing: false, dealt: false, items: [], groups: [] });

  for (let g = 0; g < n; g++) {
    const node = document.createElement("div");
    node.className = `group c-${container}`;
    node.innerHTML =
      `<div class="g-top">${container === "kid" ? KID_FACES[g % KID_FACES.length] : ""}</div>` +
      `<div class="g-body"></div><div class="g-base"></div><span class="g-count ltr" dir="ltr">0</span>`;
    el.appendChild(node);
    stage.groups.push({ node, counter: node.querySelector(".g-count"), count: 0 });
  }

  stage.mat = document.createElement("span");
  stage.mat.className = "pile-mat";
  el.appendChild(stage.mat);

  for (let i = 0; i < total; i++) {
    const node = document.createElement("span");
    node.className = "item";
    node.textContent = template.item.emoji;
    el.appendChild(node);
    // הטיה והסטה קטנות, כדי שהערימה תיראה טבעית
    stage.items.push({ node, group: null, slot: 0, tilt: randInt(-14, 14), dx: Math.random() - 0.5, dy: Math.random() - 0.5 });
  }
  updateVisualButton();
  layoutStage();
}

/** ממקם הכול לפי גודל האזור. נקרא גם כשגודל המסך משתנה */
function layoutStage() {
  const width = $("stage").clientWidth;
  const height = $("stage").clientHeight;
  if (!stage.problem || !width || !height) return;
  const L = computeStageLayout(width, height, stage.problem);
  if (!L) return;
  stage.layout = L;
  const gap = L.free / (L.rows + 2);
  L.pileY = 6 + gap * 0.6;
  L.groupY = (g) => L.pileY + L.pileH + 8 + gap + Math.floor(g / L.perRow) * (L.box.h + 6 + gap * 0.6);
  L.groupX = (g) => {
    const row = Math.floor(g / L.perRow);
    const inRow = Math.min(L.perRow, stage.groups.length - row * L.perRow);
    const slotW = Math.min(L.slotW, L.box.w + 70);
    // מימין לשמאל – הקבוצה הראשונה בצד ימין
    return width / 2 + (inRow / 2 - (g % L.perRow) - 0.5) * slotW - L.box.w / 2;
  };

  stage.groups.forEach(({ node }, g) => {
    const [top, body, base] = node.children;
    node.style.cssText = `left:${L.groupX(g)}px;top:${L.groupY(g)}px;width:${L.box.w}px`;
    top.style.cssText = `height:${L.box.top}px;font-size:${L.box.top * 0.9}px`;
    body.style.height = `${L.box.bodyH}px`;
    base.style.height = `${L.box.base}px`;
  });
  const matW = L.pileCols * L.cell + 24;
  stage.mat.style.cssText = `left:${(width - matW) / 2}px;top:${L.pileY - 3}px;width:${matW}px;height:${L.pileH + 6}px`;
  stage.items.forEach((item, i) => {
    item.node.style.width = item.node.style.height = `${L.cell}px`;
    item.node.style.fontSize = `${L.size * 0.92}px`;
    item.node.classList.remove("moving");
    placeItem(item, i);
  });
}

/** קובע את מקום הפריט: בערימה או בתוך הכלי שלו */
function placeItem(item, i) {
  const L = stage.layout;
  let x, y, tilt = 0;
  if (item.group === null) {
    const row = Math.floor(i / L.pileCols);
    const inRow = Math.min(L.pileCols, stage.items.length - row * L.pileCols);
    x = L.width / 2 + (i % L.pileCols - inRow / 2) * L.cell + item.dx * L.size * 0.16;
    y = L.pileY + 4 + row * L.cell + item.dy * L.size * 0.16;
    tilt = item.tilt;
  } else {
    const row = Math.floor(item.slot / L.cols);
    const inRow = Math.min(L.cols, stage.problem.answer - row * L.cols);
    x = L.groupX(item.group) + L.box.w / 2 + (item.slot % L.cols - inRow / 2) * L.cell;
    y = L.groupY(item.group) + L.box.top + L.padY + row * L.cell;
  }
  item.node.style.transform = `translate(${x}px, ${y}px) rotate(${tilt}deg)`;
}

/** מחזיר את כל הפריטים לערימה ומאפס את המונים */
function resetStage() {
  stage.items.forEach((item) => { item.group = null; });
  stage.groups.forEach((g) => {
    g.count = 0;
    g.counter.textContent = "0";
    g.counter.classList.add("on");
  });
  layoutStage();
}

/** הנפשת החלוקה: כ-3 עד 5 שניות, פריט אחרי פריט */
function playVisual() {
  if (stage.dealing) return;
  resetStage();
  stage.dealing = true;
  updateVisualButton();
  const { total, n } = stage.problem;
  const duration = 3000 + (total / VISUAL_LIMITS.maxTotal) * 1800;
  const gap = (duration - FLY_MS - 250) / (total - 1);
  dealOrder(total, n).forEach((g, i) => {
    const itemIndex = total - 1 - i; // לוקחים מסוף הערימה
    const item = stage.items[itemIndex];
    later(() => {
      item.group = g;
      item.slot = Math.floor(i / n);
      item.node.classList.add("moving");
      placeItem(item, itemIndex);
    }, 250 + i * gap);
    later(() => landItem(g), 250 + i * gap + FLY_MS);
  });
  later(finishVisual, duration + 60);
}

function landItem(g) {
  const group = stage.groups[g];
  group.count++;
  group.counter.textContent = group.count;
  group.counter.classList.remove("bump");
  void group.counter.offsetWidth; // מפעיל מחדש את ההנפשה
  group.counter.classList.add("bump");
  sounds.land(g);
}

function finishVisual() {
  stage.dealing = false;
  stage.dealt = true;
  updateVisualButton();
  console.assert(stage.groups.every((g) => g.count === stage.problem.answer), "חלוקה לא שווה בהמחשה");
}

function updateVisualButton() {
  $("btn-visual").disabled = stage.dealing;
  $("btn-visual").textContent = stage.dealt ? "👀 הצג שוב" : "👀 הצג המחשה";
}

/* ================= סיכום ================= */

function summaryTitle(gold) {
  if (gold >= 9) return "🏆 אלוף החילוק!";
  if (gold >= 6) return "🌟 מצוין! עבודה נהדרת!";
  if (gold >= 3) return "👍 יפה מאוד! ממשיכים להתאמן!";
  return "💪 כל הכבוד שסיימת! נתרגל שוב ונשתפר!";
}

function showSummary() {
  clearTimers();
  const gold = state.stars.filter((s) => s === "gold").length;
  $("sum-title").textContent = summaryTitle(gold);
  $("sum-gold").textContent = gold;
  renderStars($("sum-stars"), state.stars);
  $("sum-list").innerHTML = state.problems.map((p) => {
    const tag = state.game === 2 ? `<span class="mini-tag ${p.kind}">${KIND_INFO[p.kind].icon}</span>` : "";
    return `<li>${ltr(fullExercise(p))}<span class="emoji">${p.template.item.emoji}</span>${tag}</li>`;
  }).join("");
  $("sum-kinds").hidden = state.game !== 2;
  showScreen("summary");
  sounds.finish();
  if (gold >= 9) launchConfetti();
}

function launchConfetti() {
  const colors = ["#ff9ec7", "#ffd36b", "#8ee59a", "#8fcbff", "#b39bff", "#ffb877"];
  const box = $("confetti");
  box.innerHTML = "";
  for (let i = 0; i < 60; i++) {
    const piece = document.createElement("span");
    piece.className = "confetti-piece";
    piece.style.cssText =
      `left:${Math.random() * 100}%;background:${pick(colors)};` +
      `animation-duration:${4 + Math.random() * 3}s;animation-delay:${Math.random() * 2}s;` +
      `--dx:${randInt(-80, 80)}px;--rot:${randInt(-540, 540)}deg`;
    piece.addEventListener("animationend", () => piece.remove());
    box.appendChild(piece);
  }
}

/* ================= בדיקה עצמית (התוצאות ב-console) ================= */

function selfTest(rounds = 500) {
  const failures = new Map(); // שם הבדיקה -> הדוגמה הראשונה שנכשלה
  let checks = 0;
  const check = (ok, name, detail) => {
    checks++;
    if (!ok && !failures.has(name)) failures.set(name, detail);
  };

  testTemplates(check);
  const perKind = { sharing: 0, grouping: 0, multiply: 0, subtract: 0, add: 0 };
  for (let r = 0; r < rounds; r++) {
    for (const game of [1, 2]) {
      const problems = buildGame(game);
      const sharing = problems.filter((p) => p.kind === "sharing").length;
      check(problems.length === PROBLEMS_PER_GAME, "10 בעיות במשחק", problems.length);
      check(new Set(problems.map((p) => p.template.id)).size === problems.length, "אין תבנית שחוזרת", `משחק ${game}`);
      if (game === 1) check(sharing === problems.length, "משחק 1: רק חלוקה לקבוצות שוות", sharing);
      else {
        const grouping = problems.filter((p) => p.kind === "grouping").length;
        check(sharing + grouping === 7 && Math.abs(sharing - grouping) === 1, "משחק 2: 7 סיפורי חילוק, כחצי מכל סוג", `${sharing}/${grouping}`);
        check(OTHER_KINDS.every((k) => problems.filter((p) => p.kind === k).length === 1), "משחק 2: סיפור אחד מכל פעולה אחרת", "");
      }
      problems.forEach((p) => { perKind[p.kind]++; testProblem(p, game, check); });
    }
  }

  const summary = `${checks} בדיקות, ${rounds} משחקים מכל אחד מ-2 המשחקים, ` +
    Object.keys(perKind).map((k) => `${KIND_INFO[k].icon} ${perKind[k]}`).join(", ");
  if (failures.size === 0) console.log(`✅ selfTest עבר: ${summary}`);
  else {
    console.error(`❌ selfTest נכשל (${failures.size} סוגי כשל): ${summary}`);
    failures.forEach((detail, name) => console.error(` • ${name}:`, detail));
  }
  return { ok: failures.size === 0, checks, failures: [...failures] };
}

function testTemplates(check) {
  for (const kind of ["sharing", "grouping"]) {
    const count = PROBLEM_TEMPLATES.filter((t) => t.kind === kind).length;
    check(count >= 12, `לפחות 12 תבניות ${kind}`, count);
  }
  for (const kind of OTHER_KINDS) {
    check(PROBLEM_TEMPLATES.some((t) => t.kind === kind), `יש תבניות ${kind}`, "");
  }
  check(new Set(PROBLEM_TEMPLATES.map((t) => t.id)).size === PROBLEM_TEMPLATES.length, "מזהים ייחודיים", "");
  for (const t of PROBLEM_TEMPLATES) {
    const complete = t.id && KIND_INFO[t.kind] && t.text && t.item?.noun && t.item?.emoji &&
      t.unit && t.ask && t.answerLine?.includes("{a}") && t.keyPhrases?.length && t.limits?.n &&
      (isDivision(t.kind) ? t.group?.noun && t.limits.answer : t.limits.total) &&
      (t.kind !== "sharing" || t.confusion);
    check(complete, "כל השדות קיימים", t.id);
    if (isDivision(t.kind)) check(CONTAINER_STYLES.includes(t.group?.container) && CONTAINER_SHAPES[t.group.container], "סגנון כלי מוכר", t.id);
    check(t.text.split("{total}").length === 2 && t.text.split("{n}").length === 2, "שני המספרים בסיפור", t.id);
    check(!/\d/.test(t.text), "אין מספרים קבועים בסיפור", t.id);
    check(t.keyPhrases.every((k) => t.text.includes(k)), "ביטויי המפתח מופיעים בסיפור", t.id);
  }
}

function testProblem(p, game, check) {
  const info = `${p.template.id}: ${fullExercise(p)}`;
  check(p.total % p.n === 0, "המספר הגדול מתחלק בקטן בלי שארית", info);
  check(OPERATIONS[operationOf(p.kind)].compute(p.total, p.n) === p.answer, "התשובה נכונה", info);
  check(p.total <= 100 && p.n >= 2 && p.n <= 10 && p.answer >= 2 && p.answer <= (isDivision(p.kind) ? 10 : 100), "טווח מספרים", info);

  const testOptions = (options, name) => {
    const right = options.filter((o) => o.correct);
    // משווים את מה שהילד רואה: מספר, או תרגיל שלם בשלב 1
    check(options.length === 4 && new Set(options.map((o) => o.label)).size === 4, `${name}: 4 אפשרויות שונות`, info);
    check(right.length === 1 && right[0].value === p.answer, `${name}: בדיוק תשובה נכונה אחת`, info);
    check(options.filter((o) => o.value === p.answer).length === 1, `${name}: אין מסיח ששווה לתשובה`, info);
    check(options.every((o) => o.value > 0), `${name}: תשובות חיוביות`, info);
  };

  if (game === 1) {
    check(p.n >= 2 && p.n <= 6 && p.answer <= 8 && p.total <= 48, "משחק 1: נכנס להמחשה", info);
    const options = visualOptions(p);
    testOptions(options, "משחק 1");
    check(options.some((o) => o.value === p.n), "משחק 1: מספר הקבוצות הוא מסיח", info);
    const counts = Array(p.n).fill(0);
    dealOrder(p.total, p.n).forEach((g) => counts[g]++);
    check(counts.every((c) => c === p.answer), "המחשה: כמות שווה ונכונה בכל כלי", info);
    check(computeStageLayout(330, 200, p), "המחשה: נכנסת גם לאזור קטן", info);
  } else {
    const exercises = exerciseOptions(p);
    testOptions(exercises, "משחק 2 שלב 1");
    check(exercises.filter((o) => o.label.includes("÷")).length === 2, "משחק 2: תמיד שני תרגילי חילוק", info);
    const { divisor } = exercises.find((o) => o.type === "wrongDivisor");
    check(divisor >= 2 && divisor <= 10 && divisor !== p.n && p.total % divisor === 0,
      "משחק 2: המחלק השגוי מחלק בלי שארית", info);
    testOptions(resultOptions(p), "משחק 2 שלב 2");
  }

  for (const level of [1, 2, 3]) {
    const text = (hintHtml(p, level, game) + " " + storyHtml(p, level)).replace(/<[^>]*>/g, "");
    const shown = (text.match(/\d+/g) || []).map(Number);
    check(!shown.includes(p.answer), "הרמזים לא חושפים את התשובה", `${info} (רמז ${level})`);
  }
}

/* ================= הפעלה ================= */

function init() {
  $("btn-start").addEventListener("click", goToSelect);
  $("mute-btn").addEventListener("click", toggleMute);
  $("options").addEventListener("click", onOptionClick);
  $("btn-next").addEventListener("click", onNext);
  $("btn-hint").addEventListener("click", onHint);
  $("btn-visual").addEventListener("click", playVisual);
  $("btn-again").addEventListener("click", () => startGame(state.game));
  document.querySelectorAll(".js-to-select").forEach((b) => b.addEventListener("click", goToSelect));
  document.querySelectorAll(".game-card").forEach((b) =>
    b.addEventListener("click", () => startGame(Number(b.dataset.game))));
  if (window.ResizeObserver) new ResizeObserver(layoutStage).observe($("stage"));
  else window.addEventListener("resize", layoutStage);
  selfTest();
}

init();
