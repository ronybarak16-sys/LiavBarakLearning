/* =========================================================
   קוביות החשבון עד 100 – game logic
   Pure logic first (generation, options, hints, self-test),
   then the UI, which runs only in a browser.
   ========================================================= */
'use strict';

/* ===== Settings ===== */
const ROUNDS = 10;          // rounds per game
const EASY_ROUNDS = 3;      // first rounds: no regrouping
const A_MIN = 15, A_MAX = 85;
const B_MIN = 4,  B_MAX = 35;
const MAX_SAME_OP = 3;      // never the same operation more than 3 times in a row
const MINUS = '−';     // real minus sign for display

/* ===== Small helpers ===== */
function randInt(min, max) {               // inclusive
  return Math.floor(Math.random() * (max - min + 1)) + min;
}
function shuffle(arr) {                    // Fisher–Yates, in place
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function signOf(op) { return op === '+' ? '+' : MINUS; }

/* =========================================================
   Exercises
   ========================================================= */
function solve(a, op, b) { return op === '+' ? a + b : a - b; }

/* Carrying (addition) or borrowing (subtraction) needed? */
function needsRegroup(a, op, b) {
  return op === '+' ? (a % 10) + (b % 10) >= 10 : (a % 10) < (b % 10);
}

function isValidExercise(a, op, b) {
  if (a < A_MIN || a > A_MAX || b < B_MIN || b > B_MAX) return false;
  return op === '+' ? a + b <= 100 : a - b >= 1;
}

function makeExercise(a, op, b) {
  return { a, op, b, answer: solve(a, op, b), regroup: needsRegroup(a, op, b) };
}
function exKey(ex) { return ex.a + ex.op + ex.b; }
function exText(ex, withAnswer) {
  return `${ex.a} ${signOf(ex.op)} ${ex.b} = ${withAnswer ? ex.answer : '?'}`;
}

/* All valid exercises, grouped by operation and regrouping (built once) */
let POOLS = null;
function getPools() {
  if (POOLS) return POOLS;
  POOLS = { '+': { true: [], false: [] }, '-': { true: [], false: [] } };
  for (let a = A_MIN; a <= A_MAX; a++) {
    for (let b = B_MIN; b <= B_MAX; b++) {
      for (const op of ['+', '-']) {
        if (isValidExercise(a, op, b)) {
          const ex = makeExercise(a, op, b);
          POOLS[op][ex.regroup].push(ex);
        }
      }
    }
  }
  return POOLS;
}

function maxRun(seq) {
  let best = 0, run = 0;
  seq.forEach((v, i) => { run = (i > 0 && v === seq[i - 1]) ? run + 1 : 1; best = Math.max(best, run); });
  return best;
}

/* Half addition, half subtraction, never more than 3 in a row */
function makeOpSequence() {
  const half = Math.floor(ROUNDS / 2);
  let seq;
  do {
    seq = shuffle([...Array(half).fill('+'), ...Array(ROUNDS - half).fill('-')]);
  } while (maxRun(seq) > MAX_SAME_OP);
  return seq;
}

/* First rounds without regrouping; the rest about half with regrouping */
function makeRegroupPlan() {
  const rest = ROUNDS - EASY_ROUNDS;
  const flags = [];
  for (let i = 0; i < rest; i++) flags.push(i < Math.floor(rest / 2));
  if (rest % 2 === 1) flags[rest - 1] = Math.random() < 0.5;   // odd count: random extra
  return [...Array(EASY_ROUNDS).fill(false), ...shuffle(flags)];
}

/* A full game: the exercises are chosen first, the dice just show them */
function generateGame() {
  const pools = getPools();
  const ops = makeOpSequence();
  const plan = makeRegroupPlan();
  const used = new Set();
  const game = [];
  for (let i = 0; i < ROUNDS; i++) {
    const pool = pools[ops[i]][plan[i]];        // hundreds of exercises, so a repeat is rare
    let ex;
    do { ex = { ...pick(pool) }; } while (used.has(exKey(ex)));
    used.add(exKey(ex));
    game.push(ex);
  }
  return game;
}

/* =========================================================
   Answer options: correct answer + 3 smart distractors
   ========================================================= */
function oppositeResult(ex) { return ex.op === '+' ? ex.a - ex.b : ex.a + ex.b; }
function inRange(v) { return Number.isInteger(v) && v >= 0 && v <= 100; }
function reverseDigits(n) { return n >= 10 && n <= 99 ? (n % 10) * 10 + Math.floor(n / 10) : -1; }

function buildOptions(ex) {
  const c = ex.answer;

  // Tens error: forgetting to carry gives −10, forgetting to borrow gives +10
  const tensMain = ex.regroup ? (ex.op === '+' ? c - 10 : c + 10) : pick([c - 10, c + 10]);
  const tensAlt = tensMain === c + 10 ? c - 10 : c + 10;
  const ones = shuffle([1, -1, 2, -2]).map(d => c + d);

  const primary = [
    { value: tensMain, type: 'tens' },
    { value: ones[0], type: 'ones' },
    { value: oppositeResult(ex), type: 'op' },
  ];
  // Replacements, used only when a primary distractor is invalid or repeated
  const fallback = [
    { value: tensAlt, type: 'tens' },
    ...ones.slice(1).map(v => ({ value: v, type: 'ones' })),
    { value: reverseDigits(c), type: 'other' },
    { value: c + 20, type: 'tens' },
    { value: c - 20, type: 'tens' },
    { value: c + 11, type: 'other' },
    { value: c - 11, type: 'other' },
    { value: c + 9, type: 'other' },
    { value: c - 9, type: 'other' },
  ];

  const seen = new Set([c]);
  const chosen = [];
  for (const cand of [...primary, ...fallback]) {
    if (chosen.length === 3) break;
    if (inRange(cand.value) && !seen.has(cand.value)) {
      seen.add(cand.value);
      chosen.push(cand);
    }
  }
  return shuffle([{ value: c, type: 'correct' }, ...chosen]);
}

/* =========================================================
   Hint steps (tens and ones). Never contain the final answer.
   A step is a list of parts: Hebrew text, or {m: 'math'} shown LTR.
   ========================================================= */
function hintSteps(ex) {
  const { a, b, op } = ex;
  const aT = a - a % 10, a1 = a % 10;
  const bT = b - b % 10, b1 = b % 10;
  const M = s => ({ m: s.replace(/-/g, MINUS) });

  if (op === '+') {
    if (a1 === 0 && b1 === 0) {                       // round tens only
      return [
        ['שני המספרים הם עשרות שלמות: ', M(`${a} = ${aT} + 0`), ', ', M(`${b} = ${bT} + 0`)],
        ['נחבר את העשרות: ', M(`${a} + ${b} = ?`)],
      ];
    }
    if (bT === 0) {                                   // second number has no tens
      return [
        ['נפרק לעשרות ואחדות: ', M(`${a} = ${aT} + ${a1}`)],
        ['נחבר את האחדות: ', M(`${a1} + ${b} = ${a1 + b}`)],
        ['עכשיו נחבר: ', M(`${aT} + ${a1 + b} = ?`)],
      ];
    }
    return [
      ['נפרק לעשרות ואחדות: ', M(`${a} = ${aT} + ${a1}`), ', ', M(`${b} = ${bT} + ${b1}`)],
      ['נחבר את העשרות: ', M(`${aT} + ${bT} = ${aT + bT}`)],
      ['נחבר את האחדות: ', M(`${a1} + ${b1} = ${a1 + b1}`)],
      ['עכשיו נחבר: ', M(`${aT + bT} + ${a1 + b1} = ?`)],
    ];
  }

  // Subtraction: tens first, then ones
  if (b1 === 0) {                                     // subtracting round tens
    return [
      ['נפרק את המספר שמחסירים: ', M(`${b} = ${bT} + 0`)],
      ['נחסיר את העשרות: ', M(`${a} - ${b} = ?`)],
    ];
  }

  let steps, x;                                       // x = what is left before the ones
  if (bT === 0) {
    x = a;
    steps = [
      ['נפרק לעשרות ואחדות: ', M(`${a} = ${aT} + ${a1}`)],
      ['אין עשרות להחסיר, נחסיר את האחדות: ', M(`${a} - ${b} = ?`)],
    ];
  } else {
    x = a - bT;
    steps = [
      ['נפרק את המספר שמחסירים: ', M(`${b} = ${bT} + ${b1}`)],
      ['נחסיר קודם את העשרות: ', M(`${a} - ${bT} = ${x}`)],
      ['עכשיו נחסיר את האחדות: ', M(`${x} - ${b1} = ?`)],
    ];
  }

  // Borrowing helper step
  const x1 = x % 10, xT = x - x1;
  if (x1 < b1) {
    if (x1 > 0) {
      steps.push(['אפשר לפרק: ', M(`${x} - ${x1} = ${xT}`), ', ואז ', M(`${xT} - ${b1 - x1} = ?`)]);
    } else if (xT > 10) {
      steps.push(['אפשר לפרק: ', M(`${x} = ${xT - 10} + 10`), ', ואז ', M(`10 - ${b1} = ${10 - b1}`),
        ', ובסוף ', M(`${xT - 10} + ${10 - b1} = ?`)]);
    }
  }
  return steps;
}

/* Plain text of a step (used by the self-test) */
function stepText(step) { return step.map(p => (typeof p === 'string' ? p : p.m)).join(''); }

/* =========================================================
   Self-test: simulates many full games and logs the results
   ========================================================= */
function selfTest(games = 1000) {
  const t0 = Date.now();
  const fails = {};
  const fail = (name, detail) => { (fails[name] = fails[name] || []).push(detail); };
  let total = 0, adds = 0, laterRounds = 0, laterRegroup = 0;

  for (let g = 0; g < games; g++) {
    const game = generateGame();
    if (game.length !== ROUNDS) fail('10 rounds per game', game.length);
    const keys = new Set();
    game.forEach((ex, i) => {
      total++;
      const label = `game ${g + 1} round ${i + 1}: ${exText(ex, true)}`;
      if (ex.a < A_MIN || ex.a > A_MAX) fail('first number 15–85', label);
      if (ex.b < B_MIN || ex.b > B_MAX) fail('second number 4–35', label);
      if (ex.answer !== solve(ex.a, ex.op, ex.b)) fail('stored answer is right', label);
      if (ex.op === '+') { adds++; if (ex.answer > 100) fail('sum ≤ 100', label); }
      else if (ex.answer < 1) fail('subtraction result ≥ 1', label);
      if (ex.regroup !== needsRegroup(ex.a, ex.op, ex.b)) fail('regroup flag is right', label);
      if (i < EASY_ROUNDS && ex.regroup) fail('first 3 rounds without regrouping', label);
      if (i >= EASY_ROUNDS) { laterRounds++; if (ex.regroup) laterRegroup++; }
      if (keys.has(exKey(ex))) fail('no repeats in a game', label);
      keys.add(exKey(ex));

      // Options
      const opts = buildOptions(ex);
      const values = opts.map(o => o.value);
      if (opts.length !== 4) fail('exactly 4 options', label);
      if (new Set(values).size !== values.length) fail('options are different', `${label} → ${values}`);
      if (!values.every(inRange)) fail('options between 0 and 100', `${label} → ${values}`);
      if (values.filter(v => v === ex.answer).length !== 1) fail('exactly one correct option', `${label} → ${values}`);

      // Hints: last step ends with "?", and no step computes the final answer
      const steps = hintSteps(ex);
      if (!steps.length || !stepText(steps[steps.length - 1]).trim().endsWith('?')) fail('last hint step ends with ?', label);
      steps.forEach(step => step.forEach(p => {
        if (typeof p === 'string') return;
        const m = p.m.match(/[+−]\s*\d+\s*=\s*(\d+)\s*$/);    // "expression = result"
        if (m && Number(m[1]) === ex.answer) fail('hint never shows the answer', `${label} → ${p.m}`);
      }));
    });
    const ops = game.map(ex => ex.op);
    if (maxRun(ops) > MAX_SAME_OP) fail('no operation more than 3 times in a row', ops.join(''));
  }

  const addShare = adds / total, regroupShare = laterRegroup / laterRounds;
  if (Math.abs(addShare - 0.5) > 0.05) fail('addition/subtraction balanced', addShare);
  if (Math.abs(regroupShare - 0.5) > 0.08) fail('later rounds ≈ half regrouping', regroupShare);

  const names = Object.keys(fails);
  const style = names.length ? 'color:#c05000;font-weight:bold' : 'color:#2E9E57;font-weight:bold';
  console.log(`%c🎲 selfTest: ${games} games, ${total} exercises – ${names.length ? 'FAILED' : 'all checks passed ✅'} (${Date.now() - t0} ms)`, style);
  console.log(`   addition share: ${(addShare * 100).toFixed(1)}%, regrouping in rounds 4–10: ${(regroupShare * 100).toFixed(1)}%`);
  names.forEach(n => console.warn(`   ❌ ${n}: ${fails[n].length} failures, e.g.`, fails[n].slice(0, 3)));
  return names.length === 0;
}

/* =========================================================
   Sound (Web Audio API, no files)
   ========================================================= */
const Sound = {
  ctx: null,
  muted: false,
  init() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  },
  tone(freq, start, dur, type = 'sine', vol = 0.1) {
    if (this.muted) return;
    const ctx = this.init();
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
  },
  roll(ms) {                       // soft ticks that slow down
    let t = 0, step = 0.07;
    while (t < ms / 1000 - 0.1) {
      this.tone(280 + Math.random() * 200, t, 0.05, 'triangle', 0.045);
      step *= 1.08;
      t += step;
    }
  },
  land()    { this.tone(196, 0, 0.14, 'sine', 0.08); },
  correct() { this.tone(659, 0, 0.18, 'sine', 0.1); this.tone(880, 0.12, 0.3, 'sine', 0.1); },
  wrong()   { this.tone(330, 0, 0.18, 'triangle', 0.06); this.tone(277, 0.15, 0.25, 'triangle', 0.06); },
  end()     { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, i * 0.16, 0.4, 'sine', 0.09)); },
};

/* =========================================================
   UI (browser only)
   ========================================================= */
function initApp() {
  const $ = id => document.getElementById(id);
  const screens = { welcome: $('screen-welcome'), game: $('screen-game'), summary: $('screen-summary') };
  const rollBtn = $('rollBtn'), hintBtn = $('hintBtn');
  const exerciseEl = $('exercise'), answersEl = $('answers'), feedbackEl = $('feedback');
  const starMeter = $('starMeter'), roundNum = $('roundNum');
  const hintOverlay = $('hintOverlay'), hintStepsEl = $('hintSteps'), hintBlocks = $('hintBlocks');
  const hintNextBtn = $('hintNextBtn');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const state = {
    game: [], round: -1, stars: [], attempts: 0, firstTry: 0,
    phase: 'ready',          // ready | rolling | answering | solved | done
    locked: false, hintShown: 0,
  };

  /* --- timers that are cancelled on a new game --- */
  let timers = [], intervals = [];
  const later = (fn, ms) => { timers.push(setTimeout(fn, ms)); };
  const every = (fn, ms) => { const id = setInterval(fn, ms); intervals.push(id); return id; };
  const clearTimers = () => { timers.forEach(clearTimeout); intervals.forEach(clearInterval); timers = []; intervals = []; };

  /* --- DOM helpers --- */
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function ltr(text, cls = 'math') { const s = el('span', cls, text); s.dir = 'ltr'; return s; }
  function fill(node, parts) {
    node.replaceChildren(...parts.map(p =>
      typeof p === 'string' ? document.createTextNode(p) : (p.m != null ? ltr(p.m) : p)));
  }

  /* --- background flowers --- */
  function drawFlowers() {
    const box = $('flowers');
    box.innerHTML = '';
    const colors = ['#FF8FB8', '#FFD43B', '#B197FC', '#FF6B6B', '#FFA8D2', '#C9A8FF'];
    const count = Math.round(Math.min(26, Math.max(10, window.innerWidth / 60)));
    for (let i = 0; i < count; i++) {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', '0 0 40 60');
      svg.classList.add('flower');
      svg.style.left = ((i + 0.2 + Math.random() * 0.6) / count * 100) + '%';
      svg.style.bottom = (8 + Math.random() * 45) + '%';
      svg.style.fill = colors[i % colors.length];
      svg.style.animationDelay = (-Math.random() * 4) + 's';
      const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
      use.setAttribute('href', '#flower');
      svg.appendChild(use);
      box.appendChild(svg);
    }
  }

  /* --- dice --- */
  const dice = [...document.querySelectorAll('.die')].map(wrap => {
    const cube = el('div', 'cube');
    ['front', 'back', 'right', 'left', 'top', 'bottom'].forEach(f => cube.appendChild(el('div', 'face ' + f)));
    wrap.appendChild(cube);
    return { wrap, cube, faces: [...cube.children], kind: wrap.dataset.kind };
  });
  function setDie(die, text) { die.faces.forEach(f => { f.textContent = text; }); }
  function randomFace(die) {
    if (die.kind === 'op') return pick(['+', MINUS]);
    return String(die.kind === 'a' ? randInt(A_MIN, A_MAX) : randInt(B_MIN, B_MAX));
  }
  function resetDice() { dice.forEach(d => { d.wrap.classList.remove('rolling', 'settle'); setDie(d, '?'); }); }

  /* Animate the dice so they land on the chosen exercise */
  function rollDice(ex, done) {
    const reduce = reduceMotion.matches;
    const stops = reduce ? [300, 400, 500] : [1200, 1500, 1800];   // settle left → middle → right
    const values = [String(ex.a), signOf(ex.op), String(ex.b)];
    Sound.roll(stops[2]);
    dice.forEach((die, i) => {
      die.wrap.classList.remove('settle', 'rolling');
      void die.wrap.offsetWidth;                  // restart the CSS animation
      die.cube.style.animationDuration = stops[i] + 'ms';
      die.wrap.classList.add('rolling');
      const flip = every(() => setDie(die, randomFace(die)), reduce ? 150 : 120);
      later(() => {
        clearInterval(flip);
        setDie(die, values[i]);
        die.wrap.classList.remove('rolling');
        die.wrap.classList.add('settle');
        Sound.land();
      }, stops[i]);
    });
    later(done, stops[2] + (reduce ? 80 : 420));
  }

  /* --- screens --- */
  function showScreen(name) {
    Object.entries(screens).forEach(([key, s]) => s.classList.toggle('active', key === name));
  }

  /* --- star meter --- */
  function renderStars() {
    starMeter.replaceChildren();
    for (let i = 0; i < ROUNDS; i++) {
      const slot = el('div', 'star-slot');
      if (state.stars[i]) slot.classList.add(state.stars[i]);
      else if (i === state.round && state.phase !== 'ready') slot.classList.add('current');
      starMeter.appendChild(slot);
    }
  }

  function flyStar(fromEl, slotIndex, kind) {
    const slot = starMeter.children[slotIndex];
    const finish = () => { state.stars[slotIndex] = kind; renderStars(); };
    if (reduceMotion.matches || !slot) { finish(); return; }
    const from = fromEl.getBoundingClientRect(), to = slot.getBoundingClientRect();
    const star = el('div', 'fly-star' + (kind === 'silver' ? ' silver' : ''), '⭐');
    star.style.left = (from.left + from.width / 2) + 'px';
    star.style.top = (from.top + from.height / 2) + 'px';
    document.body.appendChild(star);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      star.style.left = (to.left + to.width / 2) + 'px';
      star.style.top = (to.top + to.height / 2) + 'px';
      star.style.transform = 'translate(-50%, -50%) scale(0.7)';
    }));
    setTimeout(() => { star.remove(); finish(); }, 850);
  }

  /* --- feedback line --- */
  function setFeedback(parts, kind) {
    feedbackEl.className = 'feedback' + (kind ? ' ' + kind : '');
    fill(feedbackEl, parts);
  }

  /* --- exercise line --- */
  function showExercise(ex, solved) {
    const box = ltr('', 'math');
    box.append(`${ex.a} ${signOf(ex.op)} ${ex.b} = `);
    box.append(solved ? el('span', 'ans', String(ex.answer)) : el('span', 'q', '?'));
    exerciseEl.replaceChildren(box);
  }
  function showPlaceholder() {
    exerciseEl.replaceChildren(el('span', 'placeholder', 'לחצו על „הטל קוביות” כדי לקבל תרגיל'));
  }

  /* =========================================================
     Game flow
     ========================================================= */
  function startGame() {
    clearTimers();
    closeHint();
    $('confetti').replaceChildren();
    document.querySelectorAll('.fly-star').forEach(s => s.remove());
    Object.assign(state, {
      game: generateGame(), round: -1, stars: [], attempts: 0, firstTry: 0,
      phase: 'ready', locked: false, hintShown: 0,
    });
    roundNum.textContent = '1';
    resetDice();
    showPlaceholder();
    answersEl.replaceChildren();
    answersEl.classList.add('empty');
    setFeedback([], '');
    rollBtn.disabled = false;
    hintBtn.disabled = true;
    renderStars();
    showScreen('game');
  }

  function goHome() {
    clearTimers();
    closeHint();
    state.phase = 'done';
    showScreen('welcome');
  }

  function onRoll() {
    if (state.phase !== 'ready' || state.round >= ROUNDS - 1) return;
    state.round++;
    state.attempts = 0;
    state.hintShown = 0;
    state.phase = 'rolling';
    rollBtn.disabled = true;
    hintBtn.disabled = true;
    roundNum.textContent = String(state.round + 1);
    renderStars();
    answersEl.replaceChildren();
    answersEl.classList.add('empty');
    setFeedback([], '');
    exerciseEl.replaceChildren(ltr('? ? ?', 'math q'));
    const ex = state.game[state.round];
    rollDice(ex, () => {
      state.phase = 'answering';
      showExercise(ex, false);
      exerciseEl.classList.remove('show'); void exerciseEl.offsetWidth; exerciseEl.classList.add('show');
      hintBtn.disabled = false;
      showAnswers(ex);
    });
  }

  function showAnswers(ex) {
    answersEl.replaceChildren();
    answersEl.classList.remove('empty');
    buildOptions(ex).forEach((opt, i) => {
      const btn = el('button', 'answer c' + i);
      btn.appendChild(ltr(String(opt.value), 'num'));
      btn.dataset.value = String(opt.value);
      btn.addEventListener('click', () => onAnswer(btn, opt, ex));
      answersEl.appendChild(btn);
    });
  }

  function lockBriefly(ms = 650) {
    state.locked = true;
    later(() => { state.locked = false; }, ms);
  }

  function onAnswer(btn, opt, ex) {
    if (state.phase !== 'answering' || state.locked || btn.disabled) return;
    lockBriefly();
    if (Number(btn.dataset.value) === ex.answer) onCorrect(btn, ex);
    else onWrong(btn, opt, ex);
  }

  function onCorrect(btn, ex) {
    state.phase = 'solved';
    Sound.correct();
    btn.classList.remove('reveal');
    btn.classList.add('correct');
    answersEl.querySelectorAll('.answer').forEach(b => { b.disabled = true; });
    showExercise(ex, true);
    setFeedback(['כל הכבוד! ', ltr(exText(ex, true)), ' 🎉'], 'good');

    const kind = state.attempts === 0 ? 'gold' : 'silver';
    if (kind === 'gold') state.firstTry++;
    flyStar(btn, state.round, kind);

    if (state.round === ROUNDS - 1) {
      later(showSummary, 2200);
    } else {
      later(() => { state.phase = 'ready'; rollBtn.disabled = false; }, 650);
    }
  }

  function onWrong(btn, opt, ex) {
    state.attempts++;
    Sound.wrong();
    btn.classList.add('wrong');
    btn.classList.remove('shake'); void btn.offsetWidth; btn.classList.add('shake');
    btn.disabled = true;

    if (state.attempts >= 3) {
      const right = answersEl.querySelector(`[data-value="${ex.answer}"]`);
      right.classList.add('reveal');
      setFeedback(['זאת התשובה הנכונה – לחצו עליה כדי להמשיך 💚'], 'info');
      return;
    }
    if (opt.type === 'tens') setFeedback(['בדוק שוב את העשרות 🔍 אפשר ללחוץ על רמז'], 'try');
    else if (opt.type === 'ones') setFeedback(['בדוק שוב את האחדות 🔍 אפשר ללחוץ על רמז'], 'try');
    else if (opt.type === 'op') {
      setFeedback(ex.op === '-'
        ? ['שים לב לסימן – זה תרגיל חיסור (', ltr(MINUS), ')']
        : ['שים לב לסימן – זה תרגיל חיבור (', ltr('+'), ')'], 'try');
    } else setFeedback(['בדוק שוב את העשרות והאחדות, או לחץ על רמז 💡'], 'try');
  }

  /* =========================================================
     Hint panel
     ========================================================= */
  function blocksFor(n) {
    const wrap = el('div', 'blocks-num');
    const row = el('div', 'blocks-row');
    for (let i = 0; i < Math.floor(n / 10); i++) row.appendChild(el('div', 'ten-bar'));
    if (n % 10) {
      const ones = el('div', 'ones-grid');
      for (let i = 0; i < n % 10; i++) ones.appendChild(el('div', 'one-cube'));
      row.appendChild(ones);
    }
    wrap.append(row, el('div', 'blocks-label', String(n)));
    return wrap;
  }

  function renderHint() {
    const ex = state.game[state.round];
    const steps = hintSteps(ex);
    hintStepsEl.replaceChildren();
    steps.slice(0, state.hintShown).forEach((step, i) => {
      const li = el('li', i === state.hintShown - 1 ? 'latest' : '');
      fill(li, step);
      hintStepsEl.appendChild(li);
    });
    hintNextBtn.hidden = state.hintShown >= steps.length;
    hintBlocks.replaceChildren(blocksFor(ex.a), el('div', 'blocks-sign', signOf(ex.op)), blocksFor(ex.b));
  }

  function openHint() {
    if (state.phase !== 'answering' && state.phase !== 'solved') return;
    if (state.hintShown === 0) state.hintShown = 1;
    renderHint();
    hintOverlay.hidden = false;
    hintNextBtn.hidden ? $('hintCloseBtn').focus() : hintNextBtn.focus();
  }
  function nextHintStep() { state.hintShown++; renderHint(); if (hintNextBtn.hidden) $('hintCloseBtn').focus(); }
  function closeHint() { hintOverlay.hidden = true; }

  /* =========================================================
     Summary
     ========================================================= */
  function showSummary() {
    state.phase = 'done';
    closeHint();
    const n = state.firstTry;
    let msg;
    if (n >= 9) msg = '🏆 אלוף החשבון! מושלם!';
    else if (n >= 6) msg = '🌟 מצוין! עבודה נהדרת!';
    else if (n >= 3) msg = '👍 יפה מאוד! ממשיכים להתאמן!';
    else msg = '💪 כל הכבוד שסיימת! נתרגל שוב ונשתפר!';
    $('summaryMessage').textContent = msg;

    const row = $('summaryStars');
    row.replaceChildren();
    for (let i = 0; i < ROUNDS; i++) row.appendChild(el('div', 'star-slot ' + (state.stars[i] || 'silver')));

    fill($('summaryLine'), ['פתרת נכון בניסיון הראשון ', ltr(String(n), 'num'), ' מתוך ', ltr(String(ROUNDS), 'num'), ' תרגילים']);
    showScreen('summary');
    Sound.end();
    if (n >= 9) launchConfetti();
  }

  function launchConfetti() {
    const layer = $('confetti');
    layer.replaceChildren();
    const colors = ['#FF8FB8', '#FFD43B', '#69DB7C', '#4DABF7', '#B197FC', '#FFA94D'];
    const count = reduceMotion.matches ? 0 : 70;
    for (let i = 0; i < count; i++) {
      const p = el('div', 'confetti');
      p.style.left = Math.random() * 100 + 'vw';
      p.style.background = colors[i % colors.length];
      p.style.setProperty('--sway', (Math.random() * 80 - 40) + 'px');
      p.style.animationDuration = (4.5 + Math.random() * 3) + 's';
      p.style.animationDelay = (Math.random() * 2.5) + 's';
      layer.appendChild(p);
    }
    later(() => layer.replaceChildren(), 10000);
  }

  /* =========================================================
     Wire up
     ========================================================= */
  $('startBtn').addEventListener('click', () => { Sound.init(); startGame(); });
  $('newGameBtn').addEventListener('click', startGame);
  $('summaryNewBtn').addEventListener('click', startGame);
  $('homeBtn').addEventListener('click', goHome);
  rollBtn.addEventListener('click', onRoll);
  hintBtn.addEventListener('click', openHint);
  hintNextBtn.addEventListener('click', nextHintStep);
  $('hintCloseBtn').addEventListener('click', closeHint);
  hintOverlay.addEventListener('click', e => { if (e.target === hintOverlay) closeHint(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeHint(); });

  const muteBtn = $('muteBtn');
  muteBtn.addEventListener('click', () => {
    Sound.muted = !Sound.muted;
    muteBtn.textContent = Sound.muted ? '🔇' : '🔊';
    muteBtn.setAttribute('aria-label', Sound.muted ? 'הפעלת צלילים' : 'השתקת צלילים');
  });

  let resizeTimer;
  window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(drawFlowers, 250); });

  drawFlowers();
  resetDice();
  renderStars();
}

/* ===== Start ===== */
if (typeof document !== 'undefined') {
  selfTest(1000);
  document.addEventListener('DOMContentLoaded', initApp);
} else if (typeof module !== 'undefined') {
  module.exports = { generateGame, buildOptions, hintSteps, stepText, selfTest, makeExercise };
}
