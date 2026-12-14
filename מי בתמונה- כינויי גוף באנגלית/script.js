/* ============================================================
   script.js – מי בתמונה: English subject pronouns
   Needs scenes.js (SCENES, EMOJI_KIND) loaded first.
   ============================================================ */

/* ---------------- Constants ---------------- */
const PRONOUNS = ["I", "you", "he", "she", "it", "we", "they"];
const QUESTIONS_PER_GAME = 10;
const OPTIONS_PER_QUESTION = 4;

/* Hebrew meaning + example emoji for the summary list */
const PRONOUN_INFO = {
  I:    { he: "אני",          emoji: "🙋" },
  you:  { he: "אתה / את",     emoji: "👉" },
  he:   { he: "הוא",          emoji: "👦" },
  she:  { he: "היא",          emoji: "👧" },
  it:   { he: "זה / זאת",     emoji: "🐶" },
  we:   { he: "אנחנו",        emoji: "🙋👫" },
  they: { he: "הם / הן",      emoji: "👫👦" }
};

/* Confusion groups: every question gets at least one distractor from here */
const CONFUSION = {
  I:    ["you"],
  you:  ["I"],
  he:   ["she", "it", "they"],
  she:  ["he", "it"],
  it:   ["he", "she", "they"],
  we:   ["they"],
  they: ["we", "it", "he"]
};

/* Hebrew words that would give the answer away inside a helper label */
const HEBREW_PRONOUNS = ["אני", "אתה", "את", "הוא", "היא", "אנחנו", "הם", "הן"];

/* Positive messages after a correct answer (English part goes in an LTR span) */
const CORRECT_MSG = {
  I:    ["מעולה!", "I", "– כשמי שמדבר מדבר על עצמו 🎉"],
  you:  ["כל הכבוד!", "you", "– למי שמדברים אליו 🎉"],
  he:   ["נכון!", "he", "– לבן אחד, לאיש אחד 🎉"],
  she:  ["נכון!", "she", "– לבת אחת, לאישה אחת 🎉"],
  it:   ["נכון!", "it", "– לחפץ אחד או לחיה אחת 🎉"],
  we:   ["מעולה!", "we", "– כשאני חלק מהקבוצה 🎉"],
  they: ["כל הכבוד!", "they", "מתאים לקבוצה של כמה אנשים, חיות או חפצים 🎉"]
};

/* ---------------- Small helpers ---------------- */
const $ = (id) => document.getElementById(id);
const rand = (n) => Math.floor(Math.random() * n);
const pick = (arr) => arr[rand(arr.length)];

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = rand(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* Creates an element with a class and optional text */
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

/* An English word inside its own LTR span, so mixed sentences don't scramble */
function enSpan(word) {
  const s = el("span", "en", word);
  s.dir = "ltr";
  return s;
}

/* ============================================================
   Question building
   ============================================================ */

/* 10 pronouns: all 7 once + 3 random, never the same one twice in a row */
function buildPronounOrder() {
  const list = PRONOUNS.slice();
  while (list.length < QUESTIONS_PER_GAME) list.push(pick(PRONOUNS));
  for (let attempt = 0; attempt < 1000; attempt++) {
    const order = shuffle(list);
    if (order.every((p, i) => i === 0 || p !== order[i - 1])) return order;
  }
  // practically unreachable – build greedily as a safe fallback
  return greedyOrder(list);
}

function greedyOrder(list) {
  const counts = {};
  list.forEach((p) => (counts[p] = (counts[p] || 0) + 1));
  const order = [];
  while (order.length < list.length) {
    const prev = order[order.length - 1];
    const options = Object.keys(counts).filter((p) => counts[p] > 0 && p !== prev);
    options.sort((a, b) => counts[b] - counts[a]);
    const next = options[0];
    order.push(next);
    counts[next]--;
  }
  return order;
}

/* Picks a different scene for every question (no repeats within a game) */
function buildGame() {
  const order = buildPronounOrder();
  const used = new Set();
  return order.map((pronoun) => {
    const pool = SCENES.filter((s) => s.pronoun === pronoun && !used.has(s));
    const scene = pick(pool);
    used.add(scene);
    return { scene, options: buildOptions(pronoun) };
  });
}

/* Correct answer + 3 distractors, at least one from the same confusion group */
function buildOptions(correct) {
  const close = pick(CONFUSION[correct]);
  const rest = shuffle(PRONOUNS.filter((p) => p !== correct && p !== close));
  return shuffle([correct, close, rest[0], rest[1]]);
}

/* ============================================================
   Scene rules – who is highlighted decides the pronoun
   ============================================================ */
function kindOf(emoji) { return EMOJI_KIND[emoji]; }
function isPerson(emoji) { const k = kindOf(emoji); return k === "male" || k === "female"; }

/* Returns the pronoun the highlighting describes, or null if it is ambiguous */
function derivePronoun(scene) {
  const hl = scene.figures.filter((f) => f.highlighted);
  const hasSpeaker = hl.some((f) => f.role === "speaker");
  const hasListener = hl.some((f) => f.role === "listener");
  if (hl.length === 0) return null;
  if (hl.length === 1) {
    const f = hl[0];
    if (f.role === "speaker") return "I";
    if (f.role === "listener") return "you";
    const k = kindOf(f.emoji);
    if (k === "male") return "he";
    if (k === "female") return "she";
    if (k === "animal" || k === "object") return "it";
    return null;
  }
  if (hasSpeaker) return "we";
  if (hasListener) return null;            // plural "you" is never used
  return "they";
}

/* ============================================================
   Speech (English reading)
   ============================================================ */
const speech = { voice: null, ready: false };

function initSpeech() {
  if (!("speechSynthesis" in window)) return;
  const choose = () => {
    const voices = speechSynthesis.getVoices();
    const en = voices.filter((v) => /^en/i.test(v.lang));
    const voice =
      en.find((v) => /en[-_]US/i.test(v.lang) && /natural|google|aria|jenny|samantha/i.test(v.name)) ||
      en.find((v) => /en[-_]US/i.test(v.lang)) ||
      en[0] || null;
    if (voice) {
      speech.voice = voice;
      speech.ready = true;
      document.body.classList.remove("no-voice");
    }
  };
  choose();
  speechSynthesis.addEventListener("voiceschanged", choose);
}

function speak(word) {
  if (!speech.ready) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(word);
  u.voice = speech.voice;
  u.lang = speech.voice.lang || "en-US";
  u.rate = 0.8;
  speechSynthesis.speak(u);
}

/* ============================================================
   Sound effects (Web Audio, no files)
   ============================================================ */
const sfx = { ctx: null, muted: false };

function audioCtx() {
  if (!sfx.ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    sfx.ctx = new AC();
  }
  if (sfx.ctx.state === "suspended") sfx.ctx.resume();
  return sfx.ctx;
}

/* One soft note: frequency, start offset, length, waveform, volume */
function tone(freq, start, dur, type = "sine", vol = 0.16) {
  const ctx = audioCtx();
  if (!ctx) return;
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
}

function playCorrect() {
  if (sfx.muted) return;
  tone(660, 0, 0.18, "sine"); tone(880, 0.1, 0.22, "sine"); tone(1320, 0.2, 0.25, "triangle", 0.08);
}
function playWrong() {
  if (sfx.muted) return;
  tone(330, 0, 0.18, "triangle", 0.12); tone(262, 0.14, 0.26, "triangle", 0.1);
}
function playEnd() {
  if (sfx.muted) return;
  [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.13, 0.3, "sine", 0.13));
}

function toggleMute() {
  sfx.muted = !sfx.muted;
  const btn = $("muteBtn");
  btn.textContent = sfx.muted ? "🔇" : "🔊";
  btn.setAttribute("aria-pressed", String(sfx.muted));
  btn.setAttribute("aria-label", sfx.muted ? "הפעל צלילים" : "השתק צלילים");
}

/* ============================================================
   Game state
   ============================================================ */
const state = {
  questions: [],
  index: 0,
  wrongTries: 0,
  results: [],        // "gold" | "silver" per question
  locked: false,
  answered: false
};

/* ---------------- Screens ---------------- */
function showScreen(id) {
  document.querySelectorAll(".screen").forEach((s) => s.classList.toggle("active", s.id === id));
}

function startGame() {
  audioCtx();                          // unlock audio on this user click
  state.questions = buildGame();
  state.index = 0;
  state.results = [];
  clearConfetti();
  buildMeter();
  showScreen("gameScreen");
  showQuestion();
}

function goHome() {
  if ("speechSynthesis" in window) speechSynthesis.cancel();
  clearConfetti();
  showScreen("welcomeScreen");
}

/* ---------------- Progress meter ---------------- */
function buildMeter() {
  const meter = $("meter");
  meter.innerHTML = "";
  for (let i = 0; i < QUESTIONS_PER_GAME; i++) meter.append(el("div", "slot"));
}

function updateMeter() {
  [...$("meter").children].forEach((slot, i) => {
    slot.classList.toggle("current", i === state.index && !state.results[i]);
  });
}

function fillSlot(i, kind) {
  const slot = $("meter").children[i];
  slot.classList.remove("current");
  slot.classList.add("filled", kind);
  slot.innerHTML = "";
  slot.append(el("span", "", "⭐"));
}

/* A star flies from the answer button into its slot in the meter */
function flyStar(fromEl, slotIndex, kind) {
  const slot = $("meter").children[slotIndex];
  const a = fromEl.getBoundingClientRect();
  const b = slot.getBoundingClientRect();
  const star = el("div", "fly-star", "⭐");
  if (kind === "silver") star.style.filter = "grayscale(1) brightness(1.25)";
  document.body.append(star);
  const size = star.getBoundingClientRect();
  const x0 = a.left + a.width / 2 - size.width / 2, y0 = a.top + a.height / 2 - size.height / 2;
  const x1 = b.left + b.width / 2 - size.width / 2, y1 = b.top + b.height / 2 - size.height / 2;
  // if a new game started meanwhile, the old slot is gone – don't fill the new meter
  let finished = false;
  const done = () => {
    if (finished) return;
    finished = true;
    star.remove();
    if (slot.isConnected) fillSlot(slotIndex, kind);
  };
  setTimeout(done, 900);               // fallback, in case the animation never reports finishing
  if (!star.animate) { done(); return; }
  const anim = star.animate([
    { transform: `translate(${x0}px, ${y0}px) scale(1)`, opacity: 1 },
    { transform: `translate(${(x0 + x1) / 2}px, ${Math.min(y0, y1) - 60}px) scale(1.5)`, opacity: 1, offset: 0.45 },
    { transform: `translate(${x1}px, ${y1}px) scale(0.6)`, opacity: 0.9 }
  ], { duration: 750, easing: "ease-in-out" });
  anim.onfinish = done;
}

/* ---------------- Scene drawing ---------------- */
function renderScene(scene) {
  const card = $("sceneCard");
  card.innerHTML = "";
  card.classList.remove("enter");
  void card.offsetWidth;               // restart the entrance animation
  card.classList.add("enter");

  const hasListener = scene.figures.some((f) => f.role === "listener");
  const front = el("div", "cluster");  // speaker (+ listener)
  const back = el("div", "cluster");   // everyone else

  // speaker first, then listener, then the others – the speaker faces the listener
  const ordered = [
    ...scene.figures.filter((f) => f.role === "speaker"),
    ...scene.figures.filter((f) => f.role === "listener"),
    ...scene.figures.filter((f) => f.role === "other")
  ];

  ordered.forEach((f, i) => {
    const fig = el("div", "fig " + f.role + (f.highlighted ? " hl" : " faded"));
    fig.style.setProperty("--i", i);
    if (f.role === "speaker" && hasListener) fig.classList.add("facing");
    fig.append(el("span", "glyph", f.emoji));
    if (f.prop) fig.append(el("span", "prop", f.prop));
    if (f.role === "speaker") {
      fig.append(el("span", "bubble", "💬"));
      if (hasListener) fig.append(el("span", "talk-arrow", "➜"));
    }
    if (f.highlighted) fig.append(el("span", "spark", "✨"));
    (f.role === "other" ? back : front).append(fig);
  });

  card.append(front);
  if (back.children.length) card.append(back);
  card.setAttribute("role", "img");
  card.setAttribute("aria-label", scene.label);
}

/* ---------------- Hints (guide, never reveal) ---------------- */
function hintFor(scene) {
  const hl = scene.figures.filter((f) => f.highlighted);
  if (hl.length > 1) {
    return "כמה דמויות מסומנות? האם מי שמדבר (עם בועת הדיבור 💬) הוא חלק מהקבוצה המסומנת?";
  }
  const f = hl[0];
  if (f.role === "speaker" || f.role === "listener") {
    return "בדוק: האם המסומן הוא מי שמדבר (עם בועת הדיבור 💬) או מי שמדברים אליו (החץ מצביע עליו)?";
  }
  return "בדוק: האם הדמות עם בועת הדיבור מסומנת? כמה דמויות מסומנות? האם מסומן אדם או חיה/חפץ? אם זה אדם – בן או בת?";
}

function toggleHint() {
  const box = $("hintBox");
  if (box.hidden) {
    box.textContent = "💡 " + hintFor(state.questions[state.index].scene);
    box.hidden = false;
  } else {
    box.hidden = true;
  }
}

/* ---------------- One question ---------------- */
function showQuestion() {
  const q = state.questions[state.index];
  state.wrongTries = 0;
  state.answered = false;
  state.locked = false;

  $("qNum").textContent = String(state.index + 1);
  $("sceneLabel").textContent = q.scene.label;
  $("hintBox").hidden = true;
  setFeedback("", "");
  $("nextBtn").hidden = true;
  renderScene(q.scene);
  renderAnswers(q.options);
  updateMeter();
}

function renderAnswers(options) {
  const box = $("answers");
  box.innerHTML = "";
  box.classList.remove("done");
  options.forEach((p) => {
    const wrap = el("div", "ans-wrap");
    const btn = el("button", "ans", p);
    btn.type = "button";
    btn.dir = "ltr";
    btn.dataset.pronoun = p;
    btn.addEventListener("click", () => onAnswer(btn));

    // 🔊 – only reads the word, never selects the answer
    const say = el("button", "say", "🔊");
    say.type = "button";
    say.setAttribute("aria-label", "השמע את " + p);
    say.addEventListener("click", (e) => { e.stopPropagation(); speak(p); });

    wrap.append(btn, say);
    box.append(wrap);
  });
}

function onAnswer(btn) {
  if (state.locked || state.answered) return;
  const q = state.questions[state.index];
  const chosen = btn.dataset.pronoun;
  const correct = q.scene.pronoun;

  state.locked = true;                 // block extra clicks for a moment
  setTimeout(() => (state.locked = false), 700);

  if (chosen === correct) {
    handleCorrect(btn, correct);
  } else {
    handleWrong(btn, chosen, correct);
  }
}

function handleCorrect(btn, correct) {
  state.answered = true;
  const kind = state.wrongTries === 0 ? "gold" : "silver";
  state.results[state.index] = kind;

  btn.classList.remove("reveal");
  btn.classList.add("correct");
  $("answers").classList.add("done");
  document.querySelectorAll(".ans").forEach((b) => (b.disabled = true));

  playCorrect();
  speak(correct);

  const [start, word, end] = CORRECT_MSG[correct];
  setFeedback([start + " ", enSpan(word), " " + end], "good");
  flyStar(btn, state.index, kind);

  setTimeout(() => {
    const next = $("nextBtn");
    next.textContent = state.index === QUESTIONS_PER_GAME - 1 ? "לסיכום" : "לשאלה הבאה";
    next.hidden = false;
  }, 500);
}

function handleWrong(btn, chosen, correct) {
  state.wrongTries++;
  playWrong();
  btn.classList.remove("wrong");
  void btn.offsetWidth;
  btn.classList.add("wrong");
  btn.disabled = true;
  setFeedback(wrongMessage(chosen, correct), "try");

  // after 2 mistakes, gently show the right answer
  if (state.wrongTries >= 2) {
    const right = document.querySelector(`.ans[data-pronoun="${correct}"]`);
    right.classList.add("reveal");
  }
}

/* A message that fits the specific mistake */
function wrongMessage(chosen, correct) {
  const set = (a, b) => (chosen === a && correct === b) || (chosen === b && correct === a);
  const isGroup = (p) => p === "we" || p === "they";
  const singleOther = (p) => p === "he" || p === "she" || p === "it";

  if (set("he", "she"))
    return ["בדוק שוב: מסומן בן או בת? לבן אומרים ", enSpan("he"), " ולבת אומרים ", enSpan("she")];
  if (chosen === "it" && (correct === "he" || correct === "she"))
    return [enSpan("it"), " משמש לחפץ או לחיה. כאן מסומן אדם 🙂"];
  if (correct === "it" && (chosen === "he" || chosen === "she"))
    return ["כאן מסומנים חיה או חפץ – לא אדם"];
  if (chosen === "they" && correct === "we")
    return ["שים לב: גם מי שמדבר מסומן! כשאני חלק מהקבוצה אומרים ", enSpan("we")];
  if (chosen === "we" && correct === "they")
    return ["מי שמדבר לא חלק מהקבוצה המסומנת"];
  if (set("I", "you"))
    return ["מי מסומן – מי שמדבר (עם בועת הדיבור) או מי שמדברים אליו?"];
  if (isGroup(chosen) !== isGroup(correct))
    return ["כמה דמויות מסומנות? אחת או יותר?"];
  if ((correct === "I" || correct === "you") && singleOther(chosen))
    return ["מי מסומן – מי שמדבר (עם בועת הדיבור) או מי שמדברים אליו?"];
  return ["בדוק אם מדובר בבן אחד, בבת אחת, בחפץ/חיה, או בקבוצה 🔍"];
}

/* Feedback text can mix Hebrew strings and LTR English spans */
function setFeedback(parts, kind) {
  const fb = $("feedback");
  fb.className = "feedback" + (kind ? " " + kind : "");
  fb.innerHTML = "";
  if (!parts) return;
  (Array.isArray(parts) ? parts : [parts]).forEach((p) => fb.append(p));
}

function nextQuestion() {
  if (!state.answered) return;
  state.index++;
  if (state.index >= QUESTIONS_PER_GAME) showSummary();
  else showQuestion();
}

/* ============================================================
   Summary
   ============================================================ */
function showSummary() {
  const gold = state.results.filter((r) => r === "gold").length;

  let title;
  if (gold >= 9) title = "🏆 אלוף כינויי הגוף!";
  else if (gold >= 6) title = "🌟 מצוין! עבודה נהדרת!";
  else if (gold >= 3) title = "👍 יפה מאוד! ממשיכים להתאמן!";
  else title = "💪 כל הכבוד שסיימת! נתרגל שוב ונשתפר!";
  $("summaryTitle").textContent = title;

  const stars = $("summaryStars");
  stars.innerHTML = "";
  state.results.forEach((r, i) => {
    const s = el("span", "s " + r, "⭐");
    s.style.setProperty("--i", i);
    stars.append(s);
  });

  const line = $("summaryLine");
  line.innerHTML = "";
  const n1 = el("span", "", String(gold)); n1.dir = "ltr";
  const n2 = el("span", "", String(QUESTIONS_PER_GAME)); n2.dir = "ltr";
  line.append("ענית נכון בניסיון הראשון על ", n1, " מתוך ", n2, " שאלות");

  renderPracticed();
  showScreen("summaryScreen");
  playEnd();
  if (gold >= 9) launchConfetti();
}

/* The pronouns practiced in this game, in a compact 2-column grid */
function renderPracticed() {
  const box = $("practiced");
  box.innerHTML = "";
  const practiced = PRONOUNS.filter((p) => state.questions.some((q) => q.scene.pronoun === p));
  practiced.forEach((p) => {
    const row = el("div", "p-row");
    const en = el("span", "p-en", p); en.dir = "ltr";
    const say = el("button", "say", "🔊");
    say.type = "button";
    say.setAttribute("aria-label", "השמע את " + p);
    say.addEventListener("click", () => speak(p));
    row.append(en, el("span", "p-he", PRONOUN_INFO[p].he), el("span", "p-emoji", PRONOUN_INFO[p].emoji), say);
    box.append(row);
  });
}

/* ---------------- Confetti ---------------- */
function launchConfetti() {
  const box = $("confetti");
  box.innerHTML = "";
  const colors = ["#ff9aa2", "#ffc48a", "#fff08a", "#a8e6a1", "#9fd3ff", "#c7b3ff", "#ff8fc7"];
  for (let i = 0; i < 70; i++) {
    const c = el("i");
    c.style.left = Math.random() * 100 + "vw";
    c.style.background = pick(colors);
    c.style.setProperty("--t", 3 + Math.random() * 3 + "s");
    c.style.setProperty("--d", Math.random() * 1.5 + "s");
    c.style.setProperty("--dx", (Math.random() * 120 - 60) + "px");
    box.append(c);
  }
  setTimeout(clearConfetti, 8000);
}
function clearConfetti() { $("confetti").innerHTML = ""; }

/* ============================================================
   Self-test (runs on load, results in the console)
   ============================================================ */
function selfTest() {
  const errors = [];

  /* 1. every scene in the bank */
  SCENES.forEach((s, i) => {
    const tag = `scene #${i + 1} (${s.pronoun}: ${s.label})`;
    const speakers = s.figures.filter((f) => f.role === "speaker");
    const listeners = s.figures.filter((f) => f.role === "listener");
    const hl = s.figures.filter((f) => f.highlighted);

    if (!PRONOUNS.includes(s.pronoun)) errors.push(`${tag}: unknown pronoun`);
    if (speakers.length !== 1) errors.push(`${tag}: has ${speakers.length} speakers`);
    else if (!["👦", "👧"].includes(speakers[0].emoji)) errors.push(`${tag}: speaker must be 👦 or 👧`);
    if (listeners.length > 1) errors.push(`${tag}: more than one listener`);
    s.figures.forEach((f) => { if (!kindOf(f.emoji)) errors.push(`${tag}: unknown emoji kind ${f.emoji}`); });
    if (s.pronoun === "you" && listeners.length !== 1) errors.push(`${tag}: "you" needs exactly one listener`);

    // the highlighting must describe this pronoun and only this pronoun
    const derived = derivePronoun(s);
    if (derived !== s.pronoun) errors.push(`${tag}: highlighting says "${derived}"`);

    // explicit rule checks
    const hasSpeaker = hl.some((f) => f.role === "speaker");
    const ok = {
      I:    hl.length === 1 && hasSpeaker,
      you:  hl.length === 1 && hl[0].role === "listener",
      he:   hl.length === 1 && hl[0].role === "other" && kindOf(hl[0].emoji) === "male",
      she:  hl.length === 1 && hl[0].role === "other" && kindOf(hl[0].emoji) === "female",
      it:   hl.length === 1 && hl[0].role === "other" && !isPerson(hl[0].emoji),
      we:   hl.length >= 2 && hasSpeaker,
      they: hl.length >= 2 && hl.every((f) => f.role === "other")
    }[s.pronoun];
    if (!ok) errors.push(`${tag}: breaks the "${s.pronoun}" highlighting rule`);

    // the helper label must exist and not contain a Hebrew pronoun as a word
    if (!s.label || !s.label.trim()) errors.push(`${tag}: missing label`);
    else {
      const words = s.label.split(/[\s,.!?–\-:;"'()]+/).filter(Boolean);
      const bad = words.filter((w) => HEBREW_PRONOUNS.includes(w));
      if (bad.length) errors.push(`${tag}: label contains the pronoun "${bad.join(", ")}"`);
    }
  });

  /* 2. at least 6 scenes per pronoun */
  const counts = {};
  PRONOUNS.forEach((p) => (counts[p] = SCENES.filter((s) => s.pronoun === p).length));
  PRONOUNS.forEach((p) => { if (counts[p] < 6) errors.push(`pronoun "${p}" has only ${counts[p]} scenes`); });

  /* 3. simulate many games */
  const GAMES = 1000;
  let gameErrors = 0;
  for (let g = 0; g < GAMES; g++) {
    const game = buildGame();
    const problems = [];
    const pronouns = game.map((q) => q.scene.pronoun);
    if (game.length !== QUESTIONS_PER_GAME) problems.push("wrong length");
    PRONOUNS.forEach((p) => { if (!pronouns.includes(p)) problems.push(`missing ${p}`); });
    if (new Set(game.map((q) => q.scene)).size !== game.length) problems.push("repeated scene");
    pronouns.forEach((p, i) => { if (i > 0 && p === pronouns[i - 1]) problems.push(`"${p}" twice in a row`); });
    game.forEach((q) => {
      const o = q.options, c = q.scene.pronoun;
      if (o.length !== OPTIONS_PER_QUESTION || new Set(o).size !== OPTIONS_PER_QUESTION) problems.push("options not 4 different");
      if (o.filter((p) => p === c).length !== 1) problems.push("not exactly one correct option");
      if (!o.some((p) => CONFUSION[c].includes(p))) problems.push(`no confusion-group distractor for ${c}`);
    });
    if (problems.length) {
      gameErrors++;
      if (gameErrors <= 5) errors.push(`simulated game ${g + 1}: ${problems.join("; ")}`);
    }
  }

  /* 4. summary */
  const title = "%c🧪 Self-test – מי בתמונה";
  console.groupCollapsed(title, "font-weight:bold;color:#5a4bd1");
  console.log(`Scenes: ${SCENES.length}`, counts);
  console.log(`Simulated games: ${GAMES}, games with problems: ${gameErrors}`);
  if (errors.length) errors.forEach((e) => console.error("❌ " + e));
  console.groupEnd();
  if (errors.length) console.error(`❌ Self-test FAILED with ${errors.length} problem(s)`);
  else console.log(`%c✅ Self-test passed: ${SCENES.length} scenes, ${GAMES} simulated games, no problems`, "color:#2e9a5a;font-weight:bold");
  return { ok: errors.length === 0, errors, counts, games: GAMES, gameErrors };
}

/* ============================================================
   Wiring
   ============================================================ */
function init() {
  initSpeech();
  $("startBtn").addEventListener("click", startGame);
  $("againBtn").addEventListener("click", startGame);
  $("newGameBtn").addEventListener("click", startGame);
  $("homeBtn").addEventListener("click", goHome);
  $("nextBtn").addEventListener("click", nextQuestion);
  $("hintBtn").addEventListener("click", toggleHint);
  $("muteBtn").addEventListener("click", toggleMute);
  window.selfTestResult = selfTest();
}

init();
