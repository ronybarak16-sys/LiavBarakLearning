/* =========================================================
   מספרים ראשוניים ופריקים
   משחק 1: מפעל המלבנים  •  משחק 2: קוביית המספרים
   ========================================================= */

const ROUNDS = 10;
const ROW_OPTIONS = [2, 3, 4, 5];
const ANSWER_LOCK_MS = 900;   // חסימת לחיצות קצרה אחרי תשובה
const ROLL_MS = 1750;

const GAME_INFO = {
  1: { title: "מפעל המלבנים 🧱", min: 2, max: 30, primes: 4 },
  2: { title: "קוביית המספרים 🎲", min: 2, max: 50, primes: 5 },
};

/* מספרים "מבלבלים" */
const TRICKY_COMPOSITES = [9, 15, 21, 25, 27, 33, 35, 39, 45, 49]; // אי-זוגיים שנראים ראשוניים
const TRICKY_PRIMES = [2, 23, 29, 31, 37, 41, 43, 47];             // ראשוניים שנראים פריקים
const REMINDER_NUMBERS = [9, 15, 21, 25, 27, 49];

/* צבע לכל שורה של קוביות; הכתום שמור לשארית */
const TILE_COLORS = ["#ffc2dc", "#ffe27a", "#a9e8b4", "#a5d6ff", "#d0bfff"];
const LEFTOVER_COLOR = "#ffc78f";

const $ = (id) => document.getElementById(id);
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

/* =================== מתמטיקה =================== */

/* המחלק הקטן ביותר שגדול מ-1 (אצל ראשוני – המספר עצמו) */
function smallestFactor(n) {
  for (let d = 2; d * d <= n; d++) if (n % d === 0) return d;
  return n;
}
function isPrime(n) {
  return n >= 2 && smallestFactor(n) === n;
}
/* "3 × 5 = 15" – תמיד עם המחלק הקטן ביותר */
function factorization(n) {
  const f = smallestFactor(n);
  return `${f} × ${n / f} = ${n}`;
}
/* כל המחלקים חוץ מ-1 ומהמספר עצמו (אצל ראשוני – רשימה ריקה) */
function innerDivisors(n) {
  return range(2, n - 1).filter((d) => n % d === 0);
}
/* מה יוצא כשמסדרים n קוביות ב-r שורות */
function arrange(n, r) {
  const cols = Math.floor(n / r);
  const rem = n % r;
  let kind = "rectangle";
  if (rem > 0) kind = "remainder";
  else if (cols < 2) kind = "column";   // טור אחד הוא לא מלבן
  return { rows: r, cols, rem, kind };
}

/* =================== בחירת מספרים =================== */

function shuffle(list) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const sample = (list, k) => shuffle(list).slice(0, k);

function range(min, max) {
  return Array.from({ length: max - min + 1 }, (_, i) => min + i);
}
/* בוחר count מספרים מהמאגר, ומתוכם בדיוק trickyCount מבלבלים */
function pickMixed(pool, trickyList, count, trickyCount) {
  const tricky = pool.filter((n) => trickyList.includes(n));
  const plain = pool.filter((n) => !trickyList.includes(n));
  return [...sample(tricky, trickyCount), ...sample(plain, count - trickyCount)];
}
/* יש יותר משלוש תשובות זהות ברצף? */
function hasLongStreak(numbers) {
  return numbers.some((_, i) =>
    i >= 3 && [1, 2, 3].every((k) => isPrime(numbers[i - k]) === isPrime(numbers[i])));
}
/* 10 מספרים שונים למשחק אחד */
function buildRounds(game) {
  const { min, max, primes } = GAME_INFO[game];
  const all = range(min, max);
  const trickyCount = () => 2 + Math.floor(Math.random() * 2); // 2–3 מכל סוג, כלומר לפחות 4 יחד
  const numbers = [
    ...pickMixed(all.filter(isPrime), TRICKY_PRIMES, primes, trickyCount()),
    ...pickMixed(all.filter((n) => !isPrime(n)), TRICKY_COMPOSITES, ROUNDS - primes, trickyCount()),
  ];
  let order = shuffle(numbers);
  while (hasLongStreak(order)) order = shuffle(numbers);
  return order;
}

/* =================== טקסטים =================== */

function tryText(n, r) {
  const a = arrange(n, r);
  if (a.kind === "rectangle") return `יצא מלבן שלם! ${r} שורות של ${a.cols} – כלומר ${r} × ${a.cols} = ${n} ✨`;
  if (a.kind === "column") return "יצא רק טור אחד – זה לא מלבן 🙂";
  return "נשארה שארית – לא יצא מלבן שלם";
}

function correctText(n) {
  return isPrime(n)
    ? `נכון! ${n} הוא מספר ראשוני – מתחלק רק ב־1 וב־${n} 🎉`
    : `כל הכבוד! ${n} הוא מספר פריק כי ${factorization(n)} 🎉`;
}

function wrongText(n) {
  if (n === 2) return "2 הוא המספר הראשוני הזוגי היחיד – מתחלק רק ב־1 וב־2";
  if (isPrime(n)) {
    // רק מחלקים שקטנים מהמספר: 3 ו-5 כן מתחלקים בעצמם
    const checks = [2, 3, 5].filter((p) => p < n).map((p) => `ב־${p}`);
    const last = checks.pop();
    const listText = checks.length ? `${checks.join(", ")} או ${last}` : last;
    return `${n} הוא דווקא ראשוני – הוא לא מתחלק ${listText}, ולכן מתחלק רק ב־1 ובעצמו`;
  }
  if (n % 2 === 0) return `${n} הוא מספר זוגי, אז הוא מתחלק ב־2: ${factorization(n)} ולכן הוא פריק 🔍`;
  return `${n} נראה אי־זוגי, אבל ${factorization(n)} ולכן הוא פריק 🔍`;
}

/* "גם ב־3 וגם ב־5"; כשיש יותר משניים: "ב־2, ב־3, ב־4 וגם ב־6" */
function divisorsText(n) {
  const parts = innerDivisors(n).map((d) => `ב־${d}`);
  if (parts.length <= 2) return parts.map((p) => `גם ${p}`).join(" ו");
  const last = parts.pop();
  return `${parts.join(", ")} וגם ${last}`;
}

/* המשוב בקוביית המספרים: לפריק – המחלקים שלו, לראשוני – תרגיל הכפל היחיד שלו */
function dieFeedbackText(n, correct) {
  if (!isPrime(n)) {
    return `${correct ? "כל הכבוד! " : ""}${n} הוא מספר פריק כי הוא מתחלק ${divisorsText(n)} ${correct ? "🎉" : "🔍"}`;
  }
  let opening = `${n} הוא דווקא מספר ראשוני`;
  if (correct) opening = `נכון! ${n} הוא מספר ראשוני 🎉`;
  else if (n === 2) opening = "2 הוא המספר הראשוני הזוגי היחיד";
  return `${opening}\nתרגיל הכפל היחיד שלו: 1 × ${n} = ${n}`;
}

/* רמזים בשלוש רמות. רמות 1–2 זהות לכל המספרים ולכן לא מגלות את התשובה */
function hintText(game, n, level) {
  if (level === 1) return "מספר ראשוני מתחלק רק ב־1 ובעצמו. נסו למצוא מחלק נוסף!";
  if (level === 2) {
    return "מספר זוגי מתחלק ב־2 • אם סכום הספרות מתחלק ב־3, המספר מתחלק ב־3 • " +
      "מספר שנגמר ב־0 או ב־5 מתחלק ב־5 • עד 50 מספיק לבדוק 2, 3, 5 ו־7";
  }
  const f = smallestFactor(n);
  if (game === 1) {
    return isPrime(n) ? "נסו את כל השורות – האם יוצא מלבן אמיתי?" : `נסו לסדר ב־${f} שורות`;
  }
  if (!isPrime(n)) return `נסו לחלק ב־${f}`;
  const note = n <= 7 ? " (לא סופרים את המספר עצמו)" : "";
  return "בדקו אחד אחד: האם הוא מתחלק ב־2? ב־3? ב־5? ב־7?" + note;
}

function summaryText(gold) {
  if (gold >= 9) return "🏆 אלוף המספרים!";
  if (gold >= 6) return "🌟 מצוין! עבודה נהדרת!";
  if (gold >= 3) return "👍 יפה מאוד! ממשיכים להתאמן!";
  return "💪 כל הכבוד שסיימת! נתרגל שוב ונשתפר!";
}

/* כותב טקסט כך שכל מספר או תרגיל נמצא בתוך span עם dir="ltr" */
function setRich(el, text) {
  el.textContent = "";
  let last = 0;
  for (const m of text.matchAll(/\d+(?: [×=] \d+)*/g)) {
    el.append(text.slice(last, m.index));
    const span = document.createElement("span");
    span.dir = "ltr";
    span.className = "num";
    span.textContent = m[0];
    el.append(span);
    last = m.index + m[0].length;
  }
  el.append(text.slice(last));
}

/* =================== מצב המשחק =================== */

const state = {
  game: 1,
  numbers: [],
  round: 0,
  stars: [],          // "gold" / "silver" לכל סיבוב שנענה
  phase: "idle",      // idle (לפני הטלה) / rolling / asking / answered
  rows: 0,            // סידור הקוביות הנוכחי; 0 = ערימה חופשית
  hintLevel: 0,
  hintShown: false,
  feedback: null,     // ההסבר של הסיבוב (כדי לחזור אליו אחרי רמז)
  sound: true,
};
const currentNumber = () => state.numbers[state.round];

/* טיימרים של הסיבוב – מתבטלים כשעוברים סיבוב או מסך */
let timers = [];
function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
function clearTimers() {
  timers.forEach(clearTimeout);
  timers = [];
}

/* =================== מסכים והודעות =================== */

function showScreen(id) {
  document.querySelectorAll(".screen").forEach((s) => s.classList.toggle("active", s.id === id));
}

function showMessage(text, kind) {
  const el = $("message");
  setRich(el, text);
  el.className = "message";
  if (!text) return;
  void el.offsetWidth; // הפעלה מחדש של האנימציה
  el.classList.add(kind, "show");
}

function goToSelect() {
  clearTimers();
  stopRollAnimations();
  removeFlyingStars();
  $("confetti").textContent = "";
  state.phase = "idle";
  showScreen("screen-select");
}

/* =================== כוכבים =================== */

function starSvg(kind) {
  return `<svg class="star ${kind}" viewBox="0 0 24 24" aria-hidden="true">` +
    '<polygon points="12,1.8 15.1,8.3 22.2,9.2 17,14.1 18.4,21.2 12,17.7 5.6,21.2 7,14.1 1.8,9.2 8.9,8.3"/></svg>';
}

function renderMeter(landedIndex = -1) {
  const meter = $("meter");
  meter.textContent = "";
  for (let i = 0; i < ROUNDS; i++) {
    const slot = document.createElement("span");
    slot.className = "slot";
    if (i === state.round) slot.classList.add("current");
    if (i === landedIndex) slot.classList.add("landed");
    slot.innerHTML = starSvg(state.stars[i] || "empty");
    meter.append(slot);
  }
  const gold = state.stars.filter((s) => s === "gold").length;
  meter.setAttribute("aria-label", `${gold} כוכבי זהב מתוך ${ROUNDS}`);
}

function removeFlyingStars() {
  document.querySelectorAll(".flying-star").forEach((s) => s.remove());
}

/* הכוכב "עף" מהכפתור אל המד */
function awardStar(kind, fromEl) {
  const index = state.round;
  const target = $("meter").children[index].getBoundingClientRect();
  const from = fromEl.getBoundingClientRect();
  state.stars[index] = kind;
  if (reducedMotion.matches) { renderMeter(index); return; }

  const star = document.createElement("div");
  star.className = "flying-star";
  star.innerHTML = starSvg(kind);
  document.body.append(star);
  const half = 27;
  const x0 = from.left + from.width / 2 - half, y0 = from.top - half;
  const x1 = target.left + target.width / 2 - half, y1 = target.top + target.height / 2 - half;
  const endScale = target.width / (half * 2);
  star.animate([
    { transform: `translate(${x0}px, ${y0}px) scale(0.3) rotate(0deg)`, opacity: 0 },
    { transform: `translate(${x0}px, ${y0 - 24}px) scale(1.15) rotate(0deg)`, opacity: 1, offset: 0.3 },
    { transform: `translate(${x1}px, ${y1}px) scale(${endScale}) rotate(360deg)`, opacity: 1 },
  ], { duration: 850, easing: "ease-in-out" }).onfinish = () => {
    if (!star.isConnected) return; // יצאו מהמשחק באמצע
    star.remove();
    renderMeter(index);
  };
}

/* =================== מהלך המשחק =================== */

function startGame(game) {
  removeFlyingStars();
  $("confetti").textContent = "";
  Object.assign(state, { game, numbers: buildRounds(game), round: 0, stars: [] });
  $("game-title").textContent = GAME_INFO[game].title;
  $("stage-tiles").hidden = $("row-buttons").hidden = game !== 1;
  $("stage-die").hidden = $("btn-roll").hidden = game !== 2;
  showScreen("screen-game");
  startRound();
}

/* מאפס את הכפתורים וההודעות לסיבוב חדש (משותף לשני המשחקים) */
function startRound() {
  clearTimers();
  Object.assign(state, { hintLevel: 0, hintShown: false, feedback: null, rows: 0 });
  $("round-num").textContent = state.round + 1;
  renderMeter();
  showMessage("");
  $("btn-next").hidden = true;
  for (const btn of answerButtons()) btn.classList.remove("correct", "wrong", "pop", "shake");

  if (state.game === 1) {
    state.phase = "asking";
    setAnswersEnabled(true);
    startTilesRound();
  } else {
    state.phase = "idle";
    setAnswersEnabled(false);
    resetDie();
    $("btn-roll").disabled = false;
  }
}

const answerButtons = () => [$("ans-prime"), $("ans-composite")];
function setAnswersEnabled(on) {
  answerButtons().forEach((b) => { b.disabled = !on; });
}

function onAnswer(saidPrime) {
  if (state.phase !== "asking") return;
  state.phase = "answered";
  clearTimers();
  setAnswersEnabled(false);

  const n = currentNumber();
  const correct = saidPrime === isPrime(n);
  const btn = saidPrime ? $("ans-prime") : $("ans-composite");
  btn.classList.add(...(correct ? ["correct", "pop"] : ["wrong", "shake"]));
  playSfx(correct ? "correct" : "wrong");
  awardStar(correct ? "gold" : "silver", btn);

  if (state.game === 1) showTilesProof(n);
  const explain = correct ? correctText : wrongText;
  state.feedback = {
    text: state.game === 2 ? dieFeedbackText(n, correct) : explain(n),
    kind: correct ? "good" : "try",
  };
  state.hintShown = false;
  showMessage(state.feedback.text, state.feedback.kind);
  offerNext();
}

/* אחרי תשובה: "לסיבוב הבא" במשחק 1, או הטלה נוספת במשחק 2 */
function offerNext() {
  const isLast = state.round === ROUNDS - 1;
  let btn = $("btn-next");
  if (state.game === 2 && !isLast) {
    btn = $("btn-roll");
  } else {
    btn.textContent = isLast ? "לסיכום 🏁" : "לסיבוב הבא";
    btn.disabled = true;
    btn.hidden = false;
  }
  later(() => { btn.disabled = false; }, ANSWER_LOCK_MS);
}

function nextRound() {
  if (state.phase !== "answered") return;
  if (state.round === ROUNDS - 1) { showSummary(); return; }
  removeFlyingStars();
  state.round++;
  startRound();
}

/* כל לחיצה – הרמה הבאה. אחרי רמה 3 חוזרים לרמה 1.
   לפני שיש מספר (הקובייה עוד לא נחתה) יש רק רמות 1–2. */
function onHint() {
  if (state.phase === "answered" && state.hintShown) {
    state.hintShown = false;
    showMessage(state.feedback.text, state.feedback.kind); // חזרה להסבר
    return;
  }
  const hasNumber = state.phase === "asking" || state.phase === "answered";
  state.hintLevel = state.hintLevel >= (hasNumber ? 3 : 2) ? 1 : state.hintLevel + 1;
  state.hintShown = true;
  showMessage("💡 " + hintText(state.game, currentNumber(), state.hintLevel), "hint");
}

/* =================== משחק 1: מפעל המלבנים =================== */

let tileEls = [];
let looseSpots = []; // סטייה אקראית קבועה לכל קובייה בערימה

function buildRowButtons() {
  for (const r of ROW_OPTIONS) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn btn-row btn-small";
    btn.dataset.rows = r;
    setRich(btn, `${r} שורות`);
    btn.addEventListener("click", () => onRowsChosen(r));
    $("row-buttons").append(btn);
  }
}
function updateRowButtons() {
  for (const btn of $("row-buttons").children) {
    const r = Number(btn.dataset.rows);
    btn.disabled = state.phase !== "asking" || r > currentNumber();
    btn.classList.toggle("active", r === state.rows);
  }
}

function startTilesRound() {
  const n = currentNumber();
  $("big-number").textContent = n;
  $("work-badge").textContent = "";
  $("tiles").textContent = "";
  const jitter = () => Math.random() - 0.5;
  looseSpots = Array.from({ length: n }, () => ({ dx: jitter(), dy: jitter(), turn: jitter() * 34 }));
  tileEls = looseSpots.map((_, i) => {
    const tile = document.createElement("div");
    tile.className = "tile";
    tile.style.setProperty("--i", i);
    $("tiles").append(tile);
    return tile;
  });
  updateRowButtons();
  layoutTiles(false);
}

function onRowsChosen(r) {
  if (state.phase !== "asking" || r > currentNumber()) return;
  clearTimers();
  state.rows = r;
  state.hintShown = false;
  updateRowButtons();
  playSfx("slide");
  showMessage("");
  layoutTiles(true);
  const kind = { rectangle: "good", column: "info", remainder: "try" }[arrange(currentNumber(), r).kind];
  later(() => showMessage(tryText(currentNumber(), r), kind), slideTime());
}

/* אחרי תשובה: המלבן המתאים, או הודעה שאין מלבן */
function showTilesProof(n) {
  state.rows = isPrime(n) ? 2 : smallestFactor(n);
  updateRowButtons();
  $("work-badge").textContent = isPrime(n) ? "אף מספר שורות לא נותן מלבן אמיתי" : "";
  layoutTiles(true);
}

/* הזמן עד שכל הקוביות מגיעות למקום */
function slideTime() {
  return reducedMotion.matches ? 160 : 700 + tileEls.length * 9;
}

/* מיקום כל הקוביות לפי state.rows. animate=false – בלי החלקה (סיבוב חדש / שינוי גודל) */
let frameTimer = null;
function layoutTiles(animate) {
  const area = $("work-area");
  const n = tileEls.length;
  const badge = $("work-badge");
  const W = area.clientWidth - 24;
  const H = area.clientHeight - 24 - (badge.textContent ? badge.offsetHeight : 0);
  if (!n || W <= 0 || H <= 0) return;

  area.classList.toggle("no-slide", !animate);
  clearTimeout(frameTimer);
  $("rect-frame").classList.remove("show");
  $("rem-label").classList.remove("show");

  if (state.rows) layoutRows(n, arrange(n, state.rows), W, H);
  else layoutLoose(n, W, H);

  const reveal = () => {
    if (!state.rows) return;
    const { kind } = arrange(n, state.rows);
    $("rect-frame").classList.toggle("show", kind === "rectangle");
    $("rem-label").classList.toggle("show", kind === "remainder");
  };
  if (animate) frameTimer = setTimeout(reveal, slideTime());
  else reveal();
}

function placeTile(i, x, y, size, color, turn = 0) {
  const s = tileEls[i].style;
  s.width = s.height = size + "px";
  s.transform = `translate(${x}px, ${y}px) rotate(${turn}deg)`;
  s.setProperty("--tile", color);
}

const MAX_TILE = 74;

/* ערימה חופשית: רשת רחבה עם סטיות, כך שלא נראה מלבן מסודר */
function layoutLoose(n, W, H) {
  const spread = 1.42;
  let best = { size: 0 };
  for (let cols = 1; cols <= n; cols++) {
    const rows = Math.ceil(n / cols);
    const size = Math.min(MAX_TILE, W / ((cols + 0.5) * spread), H / (rows * spread));
    if (size > best.size) best = { size, cols, rows };
  }
  const { size, cols, rows } = best;
  const step = size * spread;
  for (let i = 0; i < n; i++) {
    const row = Math.floor(i / cols);
    const inRow = Math.min(cols, n - row * cols);
    const shift = rows > 1 ? (row % 2 ? 0.25 : -0.25) * step : 0;
    const p = looseSpots[i];
    const x = 12 + W / 2 + (i % cols - inRow / 2 + 0.5) * step + shift - size / 2 + p.dx * size * 0.3;
    const y = 12 + H / 2 + (row - rows / 2 + 0.5) * step - size / 2 + p.dy * size * 0.3;
    placeTile(i, x, y, size, TILE_COLORS[i % TILE_COLORS.length], p.turn);
  }
}

/* שורות שוות מימין, ושארית (אם יש) בנפרד משמאל */
function layoutRows(n, { rows, cols, rem }, W, H) {
  const label = $("rem-label");
  setRich(label, `שארית: ${rem}`);
  const labelW = rem ? label.offsetWidth : 0;
  const labelH = rem ? label.offsetHeight + 8 : 0;
  const GAP = 0.14;                         // רווח בין קוביות, יחסית לגודל
  const blockUnits = cols + (cols - 1) * GAP;
  const rowUnits = rows + (rows - 1) * GAP;
  const sideGap = rem ? 20 : 0;
  const size = Math.min(MAX_TILE, (W - sideGap) / (blockUnits + (rem ? 1 : 0)), (H - labelH) / rowUnits);
  const step = size * (1 + GAP);
  const blockW = size * blockUnits;
  const blockH = size * rowUnits;
  const sideW = rem ? size : 0;
  const left = 12 + (W - blockW - sideGap - sideW) / 2;
  const blockX = left + sideW + sideGap;
  const top = 12 + (H - blockH - labelH) / 2 + labelH;

  for (let i = 0; i < n; i++) {
    const extra = i - rows * cols;
    tileEls[i].classList.toggle("leftover", extra >= 0);
    if (extra >= 0) {
      placeTile(i, left, top + extra * step, size, LEFTOVER_COLOR);
    } else {
      const row = Math.floor(i / cols);
      placeTile(i, blockX + (i % cols) * step, top + row * step, size, TILE_COLORS[row]);
    }
  }
  // התווית מעל השארית (בשורה משלה), ולא יוצאת מהמסגרת כשהקוביות קטנות
  Object.assign(label.style, { left: Math.max(6, left + (sideW - labelW) / 2) + "px", top: top - labelH + "px" });
  const pad = 8;
  Object.assign($("rect-frame").style, {
    left: blockX - pad + "px", top: top - pad + "px",
    width: blockW + pad * 2 + "px", height: blockH + pad * 2 + "px",
  });
}

/* =================== משחק 2: קוביית המספרים =================== */

const DIE_FACES = [
  { name: "top",    turn: "rotateX(90deg)",  color: "#e9e0ff" },
  { name: "front",  turn: "rotateY(0deg)",   color: "#c9b8fb" },
  { name: "right",  turn: "rotateY(90deg)",  color: "#b7a2f3" },
  { name: "left",   turn: "rotateY(-90deg)", color: "#d6c8ff" },
  { name: "back",   turn: "rotateY(180deg)", color: "#c9b8fb" },
  { name: "bottom", turn: "rotateX(-90deg)", color: "#b7a2f3" },
];
const faceEls = [];
let rollAnimations = [];

function buildDie() {
  for (const f of DIE_FACES) {
    for (const layer of ["core", f.name]) {
      const face = document.createElement("div");
      face.className = `face ${layer}`;
      face.dir = "ltr";
      face.style.setProperty("--turn", f.turn);
      face.style.setProperty("--face", f.color);
      $("die").append(face);
      if (layer !== "core") faceEls.push(face);
    }
  }
}
/* הפאה העליונה מציגה את המספר; בצדדים יש מספרים רק בזמן הגלגול */
function setFaces(topText, sideText = () => "") {
  faceEls.forEach((face, i) => { face.textContent = i === 0 ? topText : sideText(); });
}
const randomDieNumber = () => 2 + Math.floor(Math.random() * 49);

function stopRollAnimations() {
  rollAnimations.forEach((a) => a.cancel());
  rollAnimations = [];
}
function resetDie() {
  stopRollAnimations();
  setFaces("?");
}

/* לחיצה על "הטל קובייה" – בתחילת המשחק, או כמעבר לסיבוב הבא */
function onRoll() {
  if (state.phase === "answered" && state.round < ROUNDS - 1) nextRound();
  if (state.phase !== "idle") return;
  state.phase = "rolling";
  $("btn-roll").disabled = true;
  rollDie(() => {
    state.phase = "asking";
    setAnswersEnabled(true);
  });
}

function rollDie(onDone) {
  const n = currentNumber();
  playSfx("roll");

  if (reducedMotion.matches) {
    // אנימציה קצרה ופשוטה: דהייה בלבד
    setFaces(n);
    rollAnimations = [$("die-jump").animate([{ opacity: 0.2 }, { opacity: 1 }], 350)];
    later(onDone, 350);
    return;
  }

  // סיבובים שלמים – כך שהקובייה נעצרת בדיוק במצב המנוחה
  const side = Math.random() < 0.5 ? 1 : -1;
  const rest = "rotateX(-58deg) rotateY(-14deg) rotateZ(0deg)";
  const landed = `rotateX(${-58 - 720}deg) rotateY(${-14 + side * 360}deg) rotateZ(${side * 360}deg)`;
  rollAnimations = [
    $("die").animate([
      { transform: rest, easing: "cubic-bezier(0.3, 0.4, 0.4, 1)" },
      { transform: landed, offset: 0.78 },
      { transform: landed },
    ], ROLL_MS),
    // קפיצה, נחיתה וקפיצונת קטנה
    $("die-jump").animate([
      { transform: "translateY(0)", easing: "ease-out" },
      { transform: "translateY(-22%)", offset: 0.3, easing: "ease-in" },
      { transform: "translateY(0)", offset: 0.78, easing: "ease-out" },
      { transform: "translateY(-8%)", offset: 0.88, easing: "ease-in" },
      { transform: "translateY(0)" },
    ], ROLL_MS),
    $("die-shadow").animate([
      { transform: "scale(1)", opacity: 1 },
      { transform: "scale(0.7)", opacity: 0.5, offset: 0.3 },
      { transform: "scale(1)", opacity: 1, offset: 0.78 },
      { transform: "scale(1)", opacity: 1 },
    ], ROLL_MS),
  ];

  // מספרים מתחלפים, ולקראת הנחיתה – המספר שנבחר
  const settleAt = ROLL_MS * 0.6;
  for (let t = 0; t < settleAt; t += 110) later(() => setFaces(randomDieNumber(), randomDieNumber), t);
  later(() => setFaces(n), settleAt);
  later(onDone, ROLL_MS);
}

/* =================== סיכום =================== */

function showSummary() {
  clearTimers();
  removeFlyingStars();
  state.phase = "idle";
  const gold = state.stars.filter((s) => s === "gold").length;
  $("sum-game").textContent = GAME_INFO[state.game].title;
  $("sum-title").textContent = summaryText(gold);
  $("sum-gold").textContent = gold;
  $("sum-stars").innerHTML = state.stars
    .map((kind, i) => `<span class="sum-star" style="--i:${i}">${starSvg(kind)}</span>`).join("");
  showScreen("screen-summary");
  playSfx("end");
  if (gold >= 9) launchConfetti();
}

/* דוגמאות מבלבלות בכרטיס התזכורת: "9 = 3 × 3" */
function reminderFact(n) {
  const f = smallestFactor(n);
  return `${n} = ${f} × ${n / f}`;
}
function buildReminder() {
  for (const n of REMINDER_NUMBERS) {
    const item = document.createElement("span");
    setRich(item, reminderFact(n));
    $("rem-facts").append(item);
  }
}

function launchConfetti() {
  if (reducedMotion.matches) return;
  const colors = ["#ff8fc8", "#ffd23f", "#8fe08a", "#7cc6ff", "#b39bff"];
  for (let i = 0; i < 45; i++) {
    const piece = document.createElement("div");
    piece.className = "confetti-piece";
    piece.style.left = Math.random() * 100 + "%";
    piece.style.background = colors[i % colors.length];
    piece.style.animationDuration = 4 + Math.random() * 3 + "s";
    piece.style.animationDelay = Math.random() * 1.5 + "s";
    piece.style.setProperty("--dx", Math.random() * 120 - 60 + "px");
    piece.style.setProperty("--rot", Math.random() * 720 - 360 + "deg");
    piece.addEventListener("animationend", () => piece.remove());
    $("confetti").append(piece);
  }
}

/* =================== צלילים (Web Audio) =================== */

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
  gain.gain.exponentialRampToValueAtTime(volume, t + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + duration + 0.05);
}
function playSfx(name) {
  if (!state.sound) return;
  if (name === "slide") {
    [420, 480, 540, 620].forEach((f, i) => tone(f, i * 0.09, 0.1, "triangle", 0.05));
  } else if (name === "roll") {
    if (reducedMotion.matches) { tone(260, 0, 0.15, "triangle", 0.08, 180); return; }
    // נקישות שמאטות בהדרגה, ונחיתה
    [0, 0.12, 0.25, 0.4, 0.57, 0.77, 1.0].forEach((t, i) => tone(240 - i * 12, t, 0.08, "triangle", 0.07, 150));
    tone(200, ROLL_MS * 0.78 / 1000, 0.16, "triangle", 0.12, 110);
  } else if (name === "correct") {
    tone(660, 0, 0.18, "sine", 0.1);
    tone(880, 0.12, 0.28, "sine", 0.1);
  } else if (name === "wrong") {
    tone(330, 0, 0.2, "sine", 0.07, 290);
    tone(294, 0.16, 0.26, "sine", 0.06, 262);
  } else if (name === "end") {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.14, 0.32, "triangle", 0.09));
  }
}
function toggleMute() {
  state.sound = !state.sound;
  if (audioCtx) { // משתיק גם צליל שכבר התחיל
    if (state.sound) audioCtx.resume();
    else audioCtx.suspend();
  }
  const btn = $("mute-btn");
  btn.textContent = state.sound ? "🔊" : "🔇";
  btn.setAttribute("aria-label", state.sound ? "השתקת צלילים" : "הפעלת צלילים");
}

/* =================== בדיקה עצמית (בטעינה, לקונסול) =================== */

function selfTest() {
  const GAMES_TO_SIMULATE = 500;
  const KNOWN_PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47];
  const knownPrime = (n) => KNOWN_PRIMES.includes(n);
  const results = [];
  const check = (name, fn) => {
    const errors = [];
    const info = fn((msg) => errors.push(msg)) || "";
    results.push({ name, errors, info });
  };

  check("isPrime נכון לכל 2–50 (וגם 1 אינו ראשוני)", (fail) => {
    for (const n of range(1, 50)) if (isPrime(n) !== knownPrime(n)) fail(`isPrime(${n})`);
  });

  check("מלבן אמיתי ב-2–5 שורות קיים אם ורק אם המספר פריק (2–30)", (fail) => {
    for (const n of range(2, 30)) {
      const real = ROW_OPTIONS.filter((r) => r <= n && arrange(n, r).kind === "rectangle");
      if (real.some((r) => n % r !== 0 || n / r < 2)) fail(`${n}: מלבן לא תקין`);
      if ((real.length > 0) === knownPrime(n)) fail(`${n}: שורות ${real}`);
      if (!knownPrime(n) && !real.includes(smallestFactor(n))) fail(`${n}: המחלק הקטן אינו בין הכפתורים`);
    }
  });

  check("כל פירוק במשוב נכון ומשתמש במחלק הקטן ביותר", (fail) => {
    let count = 0;
    const verify = (n, f, g) => {
      count++;
      const smallest = range(2, n).find((d) => n % d === 0); // חישוב בלתי תלוי
      if (f * g !== n || f !== smallest) fail(`${n}: ${f} × ${g}`);
    };
    for (const n of range(2, 50)) {
      for (const text of [correctText(n), wrongText(n)]) {
        const m = text.match(/(\d+) × (\d+) = (\d+)/);
        if (Boolean(m) === knownPrime(n)) fail(`${n}: פירוק חסר או מיותר`);
        if (m) {
          if (Number(m[3]) !== n) fail(`${n}: תוצאה שגויה`);
          verify(n, Number(m[1]), Number(m[2]));
        }
        if (text.includes("פריק") === knownPrime(n)) fail(`${n}: סוג שגוי`);
      }
      // "הוא לא מתחלק ב..." חייב להיות נכון
      const not = wrongText(n).match(/לא מתחלק (.*), ולכן/);
      if (not) for (const d of not[1].match(/\d+/g)) if (n % d === 0) fail(`${n} כן מתחלק ב-${d}`);
    }
    for (const n of REMINDER_NUMBERS) {
      const [product, f, g] = reminderFact(n).match(/\d+/g).map(Number);
      if (product !== n) fail(`תזכורת ${n}`);
      verify(n, f, g);
    }
    return `${count} פירוקים`;
  });

  check("משוב הקובייה: כל המחלקים לפריק, תרגיל 1 × n לראשוני", (fail) => {
    for (const n of range(2, 50)) {
      for (const correct of [true, false]) {
        const text = dieFeedbackText(n, correct);
        if (text.includes("פריק") === knownPrime(n)) fail(`${n}: סוג שגוי`);
        if (knownPrime(n)) {
          if (!text.endsWith(`1 × ${n} = ${n}`)) fail(`${n}: תרגיל שגוי`);
          continue;
        }
        const shown = text.match(/\d+/g).map(Number).slice(1);
        for (let d = 1; d < n; d++) {
          if (shown.includes(d) !== (d > 1 && n % d === 0)) fail(`${n}: מחלק ${d}`);
        }
      }
    }
  });

  for (const game of [1, 2]) {
    check(`משחק ${game}: ${GAMES_TO_SIMULATE} משחקים מדומים`, (fail) => {
      const { min, max } = GAME_INFO[game];
      const expected = game === 1 ? 0.4 : 0.5;
      const tricky = [...TRICKY_PRIMES, ...TRICKY_COMPOSITES];
      let primes = 0;
      let minTricky = ROUNDS;
      for (let i = 0; i < GAMES_TO_SIMULATE; i++) {
        const nums = buildRounds(game);
        if (nums.length !== ROUNDS) fail("מספר סיבובים שגוי");
        if (new Set(nums).size !== ROUNDS) fail(`חזרה: ${nums}`);
        if (nums.includes(1)) fail("המספר 1 הופיע");
        if (nums.some((n) => n < min || n > max)) fail(`מחוץ לטווח: ${nums}`);
        const p = nums.filter(knownPrime).length / ROUNDS;
        if (Math.abs(p - expected) > 0.1) fail(`יחס ראשוניים ${p}`);
        primes += p;
        minTricky = Math.min(minTricky, nums.filter((n) => tricky.includes(n)).length);
      }
      if (minTricky < 4) fail(`רק ${minTricky} מספרים מבלבלים`);
      return `${Math.round(primes / GAMES_TO_SIMULATE * 100)}% ראשוניים, לפחות ${minTricky} מבלבלים בכל משחק`;
    });
  }

  check("רמזים 1–2 לא מגלים את התשובה, ורמז 3 לא אומר אותה", (fail) => {
    for (const game of [1, 2]) {
      for (const n of range(GAME_INFO[game].min, GAME_INFO[game].max)) {
        for (const level of [1, 2]) {
          // טקסט זהה לכל מספר לא יכול לרמוז על התשובה
          if (hintText(game, n, level) !== hintText(game, 2, level)) fail(`רמז ${level} תלוי במספר ${n}`);
        }
        if (/ראשוני|פריק/.test(hintText(game, n, 3))) fail(`רמז 3 מגלה את ${n}`);
      }
    }
  });

  const failed = results.filter((r) => r.errors.length);
  console.log(failed.length
    ? `❌ בדיקה עצמית: ${failed.length} מתוך ${results.length} נכשלו`
    : `✅ בדיקה עצמית: כל ${results.length} הבדיקות עברו`);
  for (const r of results) {
    const line = `${r.errors.length ? "❌" : "✅"} ${r.name}${r.info ? " – " + r.info : ""}`;
    if (r.errors.length) console.error(line, r.errors.slice(0, 10));
    else console.log(line);
  }
  return failed.length === 0;
}

/* =================== הפעלה =================== */

function init() {
  document.querySelectorAll("[data-rich]").forEach((el) => setRich(el, el.textContent));
  buildRowButtons();
  buildDie();
  buildReminder();

  $("btn-start").addEventListener("click", goToSelect);
  document.querySelectorAll(".game-card").forEach((card) =>
    card.addEventListener("click", () => startGame(Number(card.dataset.game))));
  document.querySelectorAll(".back-btn").forEach((b) => b.addEventListener("click", goToSelect));
  $("ans-prime").addEventListener("click", () => onAnswer(true));
  $("ans-composite").addEventListener("click", () => onAnswer(false));
  $("btn-roll").addEventListener("click", onRoll);
  $("btn-next").addEventListener("click", nextRound);
  $("btn-hint").addEventListener("click", onHint);
  $("btn-again").addEventListener("click", () => startGame(state.game));
  $("mute-btn").addEventListener("click", toggleMute);

  // שינוי גודל חלון: מחשבים מחדש את גודל הקוביות
  let lastSize = "";
  new ResizeObserver(() => {
    const size = $("work-area").clientWidth + "x" + $("work-area").clientHeight;
    if (size === lastSize) return;
    lastSize = size;
    if (state.game === 1) layoutTiles(false);
  }).observe($("work-area"));

  selfTest();
}

init();
