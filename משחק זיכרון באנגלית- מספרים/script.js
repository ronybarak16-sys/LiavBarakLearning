/* =========================================================
   משחק זיכרון – מספרים באנגלית
   ========================================================= */

const WORDS = ["", "one", "two", "three", "four", "five", "six",
  "seven", "eight", "nine", "ten", "eleven", "twelve"];

const EMOJI_POOL = ["⭐", "🦋", "⚽", "🍎", "🎈", "🐟", "🌸", "🐞",
  "🍓", "🚗", "🌙", "❤️", "🐥", "🍪", "🎁", "🌈"];

const LEVELS = {
  1: { min: 1, max: 8 },
  2: { min: 1, max: 12 },
  3: { min: 5, max: 12 },
};

const PAIRS = 8;
const FLIP_BACK_MS = 1000;

/* ---------- מצב המשחק ---------- */
let soundOn = true;
let currentLevel = 1;
let firstCard = null;
let lockBoard = false;
let pairsFound = 0;
let moves = 0;
let foundNumbers = [];
let gameId = 0;

/* ---------- עזרים ---------- */
const $ = (sel) => document.querySelector(sel);

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function range(min, max) {
  const out = [];
  for (let n = min; n <= max; n++) out.push(n);
  return out;
}

function showScreen(id) {
  document.querySelectorAll(".screen").forEach((s) => s.classList.remove("active"));
  $("#" + id).classList.add("active");
  window.scrollTo(0, 0);
}

/* ---------- הקראה קולית ---------- */
let englishVoice = null;

function pickVoice() {
  if (!("speechSynthesis" in window)) return;
  const voices = speechSynthesis.getVoices();
  englishVoice =
    voices.find((v) => v.lang === "en-US" && /female|samantha|zira|jenny|aria|google us/i.test(v.name)) ||
    voices.find((v) => v.lang === "en-US") ||
    voices.find((v) => v.lang && v.lang.startsWith("en")) ||
    null;
}
if ("speechSynthesis" in window) {
  pickVoice();
  speechSynthesis.onvoiceschanged = pickVoice;
}

function speak(text) {
  if (!soundOn || !("speechSynthesis" in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "en-US";
  if (englishVoice) u.voice = englishVoice;
  u.rate = 0.8;
  u.pitch = 1.1;
  speechSynthesis.speak(u);
}

function setSound(on) {
  soundOn = on;
  $("#sound-toggle").checked = on;
  const quick = $("#sound-quick");
  quick.textContent = on ? "🔊" : "🔇";
  quick.classList.toggle("off", !on);
  if (!on && "speechSynthesis" in window) speechSynthesis.cancel();
}

/* ---------- בניית הקלפים ---------- */
function pickNumbers(level) {
  const { min, max } = LEVELS[level];
  return shuffle(range(min, max)).slice(0, PAIRS);
}

function buildPictureFace(count, emoji) {
  const wrap = document.createElement("div");
  wrap.className = "pics";
  const cols = Math.min(count, 4);
  // ציורים מעטים – גדולים; הרבה ציורים – קטנים יותר (מתאים לרוחב הקלף)
  const size = Math.min(46, (90 - 1.5 * (cols - 1)) / cols / 1.1);
  wrap.style.fontSize = size + "cqw";
  wrap.dataset.size = size;
  for (let i = 0; i < count; i += 4) {
    const row = document.createElement("div");
    row.className = "row";
    const inRow = Math.min(4, count - i);
    for (let k = 0; k < inRow; k++) {
      const s = document.createElement("span");
      s.textContent = emoji;
      row.appendChild(s);
    }
    wrap.appendChild(row);
  }
  return wrap;
}

function buildWordFace(word) {
  const span = document.createElement("span");
  span.className = "word-text";
  span.dir = "ltr";
  span.lang = "en";
  span.textContent = word;
  span.style.fontSize = "28cqw";
  span.dataset.size = 28;
  return span;
}

function createCard(data) {
  const card = document.createElement("button");
  card.className = "card";
  card.type = "button";
  card.dataset.number = data.number;
  card.dataset.kind = data.kind;
  card.setAttribute("aria-label", "קלף סגור");

  const inner = document.createElement("div");
  inner.className = "card-inner";

  const back = document.createElement("div");
  back.className = "face back";
  back.innerHTML = '<span class="q">?</span>';

  const front = document.createElement("div");
  front.className = "face front " + data.kind;
  front.appendChild(
    data.kind === "pic"
      ? buildPictureFace(data.number, data.emoji)
      : buildWordFace(WORDS[data.number])
  );

  inner.append(back, front);
  card.appendChild(inner);
  card.addEventListener("click", () => onCardClick(card));
  return card;
}

/* מוודא שהציורים והמילים נכנסים לקלף ולא נחתכים.
   הגדלים ביחידות cqw, ולכן יחס ההקטנה נשמר גם כשהמסך משנה גודל. */
function fitContents() {
  document.querySelectorAll("#board .face.front").forEach((face) => {
    const el = face.firstElementChild;
    const base = parseFloat(el.dataset.size);
    el.style.fontSize = base + "cqw";
    const availW = face.clientWidth * 0.9;
    const availH = face.clientHeight * 0.9;
    let w, h;
    if (el.classList.contains("pics")) {
      w = Math.max(...[...el.children].map((r) => r.offsetWidth));
      h = [...el.children].reduce((sum, r) => sum + r.offsetHeight, 0);
    } else {
      w = el.scrollWidth;
      h = el.offsetHeight;
    }
    if (!w || !h) return;
    const factor = Math.min(1, availW / w, availH / h);
    if (factor < 1) el.style.fontSize = (base * factor * 0.97).toFixed(2) + "cqw";
  });
}

/* ---------- התחלת משחק ---------- */
function startGame(level) {
  currentLevel = level;
  gameId++;
  firstCard = null;
  lockBoard = false;
  pairsFound = 0;
  moves = 0;
  foundNumbers = [];
  $("#pairs-found").textContent = "0";
  setMessage("הפכו שני קלפים 👆");

  const numbers = pickNumbers(level);
  const emojis = shuffle(EMOJI_POOL).slice(0, PAIRS);
  const deck = [];
  numbers.forEach((n, i) => {
    deck.push({ kind: "pic", number: n, emoji: emojis[i] });
    deck.push({ kind: "word", number: n });
  });

  const board = $("#board");
  board.innerHTML = "";
  shuffle(deck).forEach((d) => board.appendChild(createCard(d)));

  showScreen("screen-game");
  requestAnimationFrame(fitContents);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitContents);
}

/* ---------- הודעות ---------- */
function setMessage(html) {
  const m = $("#message");
  m.innerHTML = html;
  m.classList.remove("show");
  void m.offsetWidth;
  m.classList.add("show");
}

/* ---------- לחיצה על קלף ---------- */
function onCardClick(card) {
  if (lockBoard) return;
  if (card.classList.contains("flipped")) return;

  flip(card);

  if (!firstCard) {
    firstCard = card;
    return;
  }

  const second = card;
  const a = firstCard;
  firstCard = null;
  moves++;

  const isMatch =
    a.dataset.kind !== second.dataset.kind &&
    a.dataset.number === second.dataset.number;

  if (isMatch) {
    handleMatch(a, second);
  } else {
    lockBoard = true;
    setMessage("נסה שוב 😊");
    const id = gameId;
    setTimeout(() => {
      if (id !== gameId) return;
      unflip(a);
      unflip(second);
      lockBoard = false;
    }, FLIP_BACK_MS);
  }
}

function flip(card) {
  card.classList.add("flipped");
  const n = +card.dataset.number;
  if (card.dataset.kind === "word") {
    card.setAttribute("aria-label", WORDS[n]);
    speak(WORDS[n]);
  } else {
    card.setAttribute("aria-label", "קבוצת ציורים");
  }
}

function unflip(card) {
  card.classList.remove("flipped");
  card.setAttribute("aria-label", "קלף סגור");
}

function handleMatch(a, b) {
  const n = +a.dataset.number;
  const word = WORDS[n];
  a.classList.add("matched");
  b.classList.add("matched");
  a.disabled = b.disabled = true;
  pairsFound++;
  foundNumbers.push(n);
  $("#pairs-found").textContent = pairsFound;

  setMessage(
    'מצאת זוג! <span dir="ltr"><span class="en" dir="ltr">' + word +
    '</span> = <span class="num" dir="ltr">' + n + "</span></span> 🎉"
  );
  // ההקראה של קלף המילה כבר התחילה – נקריא שוב רק אם הקלף השני היה ציור
  if (b.dataset.kind === "pic") setTimeout(() => speak(word), 350);

  setTimeout(() => { sparkle(a); sparkle(b); }, 350);

  if (pairsFound === PAIRS) {
    lockBoard = true;
    const id = gameId;
    setTimeout(() => {
      if (id === gameId && $("#screen-game").classList.contains("active")) showWin();
    }, 1600);
  }
}

function sparkle(card) {
  const rect = card.getBoundingClientRect();
  const symbols = ["✨", "⭐", "💫", "🌟"];
  for (let i = 0; i < 6; i++) {
    const s = document.createElement("span");
    s.className = "sparkle";
    s.textContent = symbols[i % symbols.length];
    const angle = (Math.PI * 2 * i) / 6;
    const dist = rect.width * 0.75;
    s.style.left = rect.left + rect.width / 2 + window.scrollX + "px";
    s.style.top = rect.top + rect.height / 2 + window.scrollY + "px";
    s.style.setProperty("--dx", Math.cos(angle) * dist + "px");
    s.style.setProperty("--dy", Math.sin(angle) * dist + "px");
    document.body.appendChild(s);
    setTimeout(() => s.remove(), 950);
  }
}

/* ---------- מסך ניצחון ---------- */
function showWin() {
  $("#moves").textContent = moves;
  const list = $("#win-pairs");
  list.innerHTML = "";
  foundNumbers.slice().sort((x, y) => x - y).forEach((n) => {
    const chip = document.createElement("button");
    chip.className = "chip";
    chip.dir = "ltr";
    chip.innerHTML = "<b>" + n + "</b> = " + WORDS[n];
    chip.addEventListener("click", () => speak(WORDS[n]));
    list.appendChild(chip);
  });
  showScreen("screen-win");
  speak("Great job!");
  confetti();
}

function confetti() {
  const box = $("#confetti");
  box.innerHTML = "";
  const colors = ["#ff8fc8", "#ffd23f", "#8ee59a", "#7cc6ff", "#b58cff", "#ffad5c"];
  for (let i = 0; i < 70; i++) {
    const c = document.createElement("i");
    c.style.left = Math.random() * 100 + "%";
    c.style.background = colors[i % colors.length];
    c.style.animationDuration = 2.5 + Math.random() * 2.5 + "s";
    c.style.animationDelay = Math.random() * 1.5 + "s";
    box.appendChild(c);
  }
}

/* ---------- אירועים ---------- */
$("#btn-start").addEventListener("click", () => showScreen("screen-levels"));
$("#sound-toggle").addEventListener("change", (e) => setSound(e.target.checked));
$("#sound-quick").addEventListener("click", () => setSound(!soundOn));

document.querySelectorAll(".level").forEach((btn) =>
  btn.addEventListener("click", () => startGame(+btn.dataset.level))
);

document.querySelectorAll("[data-goto]").forEach((btn) =>
  btn.addEventListener("click", () => {
    if ("speechSynthesis" in window) speechSynthesis.cancel();
    gameId++;
    showScreen(btn.dataset.goto);
  })
);

$("#btn-again").addEventListener("click", () => startGame(currentLevel));

let resizeTimer;
window.addEventListener("resize", () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(fitContents, 150);
});
