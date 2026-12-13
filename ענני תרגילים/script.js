/* =========================================================
   ענני תרגילים – game logic
   Part 1: pure round-generation logic (no DOM) + self-test
   Part 2: UI, sound and interaction
   ========================================================= */
'use strict';

/* ---------------------------------------------------------
   Settings constants
   --------------------------------------------------------- */
const CLOUD_AMOUNTS = { few: [8, 10], many: [12, 15] };
const TYPES = ['mult', 'div', 'mixed'];
const RANGES = [36, 100];

/* ---------------------------------------------------------
   Small random helpers
   --------------------------------------------------------- */
function randInt(min, max) {           // inclusive
  return min + Math.floor(Math.random() * (max - min + 1));
}
function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
/* Pick one item using weights (weightFn returns a number >= 0) */
function weightedPick(items, weightFn) {
  const weights = items.map(weightFn);
  const total = weights.reduce((s, w) => s + w, 0);
  if (total <= 0) return items[Math.floor(Math.random() * items.length)];
  let r = Math.random() * total;
  for (let i = 0; i < items.length; i++) {
    r -= weights[i];
    if (r < 0) return items[i];
  }
  return items[items.length - 1];
}

/* ---------------------------------------------------------
   Exercises
   An exercise: { op: '×' | '÷', a, b, result, key, trivial }
   - multiplication key ignores order (2 × 6 and 6 × 2 share a key)
   --------------------------------------------------------- */
function makeMult(a, b) {
  const lo = Math.min(a, b), hi = Math.max(a, b);
  return { op: '×', a, b, result: a * b, key: 'm' + lo + 'x' + hi, trivial: a === 1 || b === 1 };
}
function makeDiv(dividend, divisor) {
  const q = dividend / divisor;
  return { op: '÷', a: dividend, b: divisor, result: q, key: 'd' + dividend + '/' + divisor,
           trivial: divisor === 1 || q === 1 };
}
function exerciseText(ex) { return ex.a + ' ' + ex.op + ' ' + ex.b; }

/* All valid exercises for a type + range (cached) */
const exerciseCache = {};
function getAllExercises(type, range) {
  const cacheKey = type + '|' + range;
  if (exerciseCache[cacheKey]) return exerciseCache[cacheKey];
  const list = [];
  if (type === 'mult' || type === 'mixed') {
    for (let a = 1; a <= 10; a++) {
      for (let b = a; b <= 10; b++) {          // one entry per unordered pair
        if (a * b <= range) list.push(makeMult(a, b));
      }
    }
  }
  if (type === 'div' || type === 'mixed') {
    for (let divisor = 1; divisor <= 10; divisor++) {
      for (let q = 1; q <= 10; q++) {
        const dividend = divisor * q;
        if (dividend <= range) list.push(makeDiv(dividend, divisor));
      }
    }
  }
  exerciseCache[cacheKey] = list;
  return list;
}

/* Group exercises by result: Map(result -> [exercises]) */
function groupByResult(list) {
  const map = new Map();
  list.forEach(ex => {
    if (!map.has(ex.result)) map.set(ex.result, []);
    map.get(ex.result).push(ex);
  });
  return map;
}

/* Targets that have at least 2 distinct valid exercises.
   "both" = targets that also have at least one × and one ÷ exercise. */
function getTargetInfo(type, range) {
  const groups = groupByResult(getAllExercises(type, range));
  const info = [];
  groups.forEach((exs, target) => {
    if (exs.length < 2) return;
    const mult = exs.filter(e => e.op === '×');
    const div = exs.filter(e => e.op === '÷');
    info.push({
      target,
      exercises: exs,
      nonTrivial: exs.filter(e => !e.trivial).length,
      canBoth: mult.length > 0 && div.length > 0,
      bothNonTrivial: mult.some(e => !e.trivial) && div.some(e => !e.trivial)
    });
  });
  return info.sort((x, y) => x.target - y.target);
}

/* ---------------------------------------------------------
   Session (keeps target history between rounds)
   --------------------------------------------------------- */
function createSession(settings) {
  return {
    settings,                 // { type, amount, range, hints }
    rounds: 0,                // rounds generated so far
    bothRounds: 0,            // mixed mode: rounds with both × and ÷ among the matches
    lastTarget: null,
    usedTargets: new Set()
  };
}

/* Choose the target for the next round */
function chooseTarget(session, needBoth) {
  const { type, range } = session.settings;
  const all = getTargetInfo(type, range);
  let pool = needBoth ? all.filter(t => t.canBoth) : all;
  if (pool.length === 0) pool = all;
  // Targets with only trivial exercises (like 1 = 5 ÷ 5) appear only rarely
  if (Math.random() >= 0.04) {
    const good = pool.filter(t => t.nonTrivial > 0);
    if (good.length >= 2) pool = good;
  }

  // Never the same target twice in a row; prefer targets not used yet
  let candidates = pool.filter(t => t.target !== session.lastTarget && !session.usedTargets.has(t.target));
  if (candidates.length === 0) candidates = pool.filter(t => t.target !== session.lastTarget);

  // Targets that need trivial exercises (×1, ÷1, n÷n) are chosen less often
  const chosen = weightedPick(candidates, t => {
    if (needBoth) return t.bothNonTrivial && t.nonTrivial >= 2 ? 1 : (t.target === 1 ? 0.08 : 0.3);
    return t.nonTrivial >= 2 ? 1 : (t.target === 1 ? 0.08 : 0.3);
  });

  session.usedTargets.add(chosen.target);
  // Once most targets were used, start a fresh cycle
  if (session.usedTargets.size >= Math.ceil(all.length * 0.8)) {
    session.usedTargets = new Set([chosen.target]);
  }
  session.lastTarget = chosen.target;
  return chosen;
}

/* Choose 2–4 matching exercises for the target (prefer non-trivial ones) */
function chooseMatching(info, needBoth) {
  const nonTriv = shuffle(info.exercises.filter(e => !e.trivial));
  const triv = shuffle(info.exercises.filter(e => e.trivial));
  const ordered = nonTriv.concat(triv);           // preference order
  const maxK = Math.min(4, ordered.length);
  const prefMax = Math.min(maxK, Math.max(2, nonTriv.length));
  const k = Math.random() < 0.85 ? randInt(2, prefMax) : randInt(2, maxK);

  const chosen = [];
  if (needBoth && info.canBoth) {
    chosen.push(ordered.find(e => e.op === '×'));
    chosen.push(ordered.find(e => e.op === '÷'));
  }
  for (const ex of ordered) {
    if (chosen.length >= k) break;
    if (!chosen.includes(ex)) chosen.push(ex);
  }
  return chosen;
}

/* Choose non-matching "near-miss" exercises */
function chooseDistractors(target, matching, count, type, range) {
  const usedKeys = new Set(matching.map(e => e.key));
  const matchNums = new Set();
  matching.forEach(e => { matchNums.add(e.a); matchNums.add(e.b); });

  let pool = getAllExercises(type, range).filter(e => e.result !== target && !usedKeys.has(e.key));

  // Near-miss score: shares a number with a match, or has a result close to the target
  const score = e => {
    let s = 1;
    if (matchNums.has(e.a) || matchNums.has(e.b)) s += 3;
    const dist = Math.abs(e.result - target);
    const rel = dist / Math.max(target, 4);
    if (dist <= 2 || rel <= 0.2) s += 3;
    else if (dist <= 5 || rel <= 0.45) s += 2;
    else if (dist <= 10) s += 1;
    if (e.trivial) s *= 0.12;
    return s;
  };

  const chosen = [];
  const perResult = new Map();
  let trivialCount = 0;
  // Pass 1: varied results (max 2 per result) and at most one trivial exercise
  // Pass 2 (only if needed): relax those limits
  for (let pass = 1; pass <= 2 && chosen.length < count; pass++) {
    let candidates = pool.filter(e => !chosen.includes(e));
    while (chosen.length < count && candidates.length > 0) {
      const ex = weightedPick(candidates, score);
      candidates = candidates.filter(e => e !== ex);
      const n = perResult.get(ex.result) || 0;
      if (pass === 1 && (n >= 2 || (ex.trivial && trivialCount >= 1))) continue;
      chosen.push(ex);
      perResult.set(ex.result, n + 1);
      if (ex.trivial) trivialCount++;
    }
  }
  return chosen;
}

/* Randomly show multiplication as a × b or b × a */
function orient(ex) {
  if (ex.op === '×' && ex.a !== ex.b && Math.random() < 0.5) {
    return Object.assign({}, ex, { a: ex.b, b: ex.a });
  }
  return Object.assign({}, ex);
}

/* Build one full round: { target, clouds, matchingCount, hasBoth } */
function generateRound(session) {
  const { type, amount, range } = session.settings;
  const roundIndex = session.rounds;

  // Mixed mode: at least half of the rounds have both × and ÷ among the matches
  let needBoth = false;
  if (type === 'mixed') {
    needBoth = session.bothRounds * 2 < roundIndex + 1 || Math.random() < 0.5;
  }

  const info = chooseTarget(session, needBoth);
  const matching = chooseMatching(info, needBoth);
  const [minC, maxC] = CLOUD_AMOUNTS[amount];
  const total = randInt(minC, maxC);
  const distractors = chooseDistractors(info.target, matching, total - matching.length, type, range);

  const hasBoth = matching.some(e => e.op === '×') && matching.some(e => e.op === '÷');
  if (hasBoth) session.bothRounds++;
  session.rounds++;

  const clouds = shuffle(matching.concat(distractors).map(orient));
  return { target: info.target, clouds, matchingCount: matching.length, hasBoth };
}

/* ---------------------------------------------------------
   Self-test: simulates many rounds for every settings combination
   --------------------------------------------------------- */
function selfTest(roundsPerCombo = 300) {
  const results = [];
  let allPassed = true;

  for (const type of TYPES) {
    for (const amount of Object.keys(CLOUD_AMOUNTS)) {
      for (const range of RANGES) {
        const session = createSession({ type, amount, range, hints: true });
        const errors = [];
        let prevTarget = null;
        const addErr = msg => { if (errors.length < 5) errors.push(msg); };

        for (let r = 0; r < roundsPerCombo; r++) {
          const round = generateRound(session);
          const { target, clouds } = round;
          const matches = clouds.filter(c => c.result === target);
          const [minC, maxC] = CLOUD_AMOUNTS[amount];

          if (matches.length < 2 || matches.length > 4) addErr(`round ${r}: ${matches.length} matching clouds`);
          if (matches.length !== round.matchingCount) addErr(`round ${r}: a non-matching cloud equals the target`);
          if (clouds.length < minC || clouds.length > maxC) addErr(`round ${r}: ${clouds.length} clouds`);

          const keys = new Set();
          for (const c of clouds) {
            // no duplicates (multiplication key ignores order)
            const k = c.op === '×' ? 'm' + Math.min(c.a, c.b) + 'x' + Math.max(c.a, c.b) : 'd' + c.a + '/' + c.b;
            if (keys.has(k)) addErr(`round ${r}: duplicate ${exerciseText(c)}`);
            keys.add(k);

            if (c.op === '×') {
              if (type === 'div') addErr(`round ${r}: × in division mode`);
              if (c.a < 1 || c.a > 10 || c.b < 1 || c.b > 10) addErr(`round ${r}: factor out of 1–10 in ${exerciseText(c)}`);
              if (c.a * c.b !== c.result) addErr(`round ${r}: wrong result ${exerciseText(c)}`);
              if (c.a * c.b > range) addErr(`round ${r}: product over range ${exerciseText(c)}`);
            } else {
              if (type === 'mult') addErr(`round ${r}: ÷ in multiplication mode`);
              const q = c.a / c.b;
              if (c.a % c.b !== 0) addErr(`round ${r}: remainder in ${exerciseText(c)}`);
              if (c.b < 1 || c.b > 10 || q < 1 || q > 10) addErr(`round ${r}: divisor/quotient out of 1–10 in ${exerciseText(c)}`);
              if (q !== c.result) addErr(`round ${r}: wrong result ${exerciseText(c)}`);
              if (c.a > range) addErr(`round ${r}: dividend over range ${exerciseText(c)}`);
            }
          }
          if (target === prevTarget) addErr(`round ${r}: target ${target} repeated`);
          prevTarget = target;
        }

        const bothShare = session.bothRounds / roundsPerCombo;
        if (type === 'mixed' && bothShare < 0.5) addErr(`only ${(bothShare * 100).toFixed(0)}% rounds with both × and ÷`);

        const passed = errors.length === 0;
        if (!passed) allPassed = false;
        results.push({
          type, amount, range, rounds: roundsPerCombo,
          'both ×÷ %': type === 'mixed' ? Math.round(bothShare * 100) : '-',
          result: passed ? 'PASS' : 'FAIL',
          errors: errors.join(' | ')
        });
      }
    }
  }

  console.log('%c☁️ ענני תרגילים – self-test ' + (allPassed ? 'PASSED ✓' : 'FAILED ✗'),
    'font-weight:bold;font-size:14px;color:' + (allPassed ? '#2e9d50' : '#d9480f'));
  if (console.table) console.table(results); else console.log(results);
  return allPassed;
}

/* Allow running the logic in Node for testing (ignored in the browser) */
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { selfTest, generateRound, createSession, getAllExercises, getTargetInfo };
}

/* =========================================================
   Part 2: UI
   ========================================================= */
if (typeof document !== 'undefined') {
  initApp();
}

function initApp() {
  const $ = id => document.getElementById(id);

  const els = {
    startScreen: $('screen-start'),
    gameScreen: $('screen-game'),
    startBtn: $('startBtn'),
    hintToggle: $('hintToggle'),
    targetNum: $('targetNum'),
    progressText: $('progressText'),
    roundText: $('roundText'),
    totalText: $('totalText'),
    hintBtn: $('hintBtn'),
    newGameBtn: $('newGameBtn'),
    settingsBtn: $('settingsBtn'),
    feedback: $('feedback'),
    playArea: $('playArea'),
    summaryOverlay: $('summaryOverlay'),
    summaryList: $('summaryList'),
    summarySentence: $('summarySentence'),
    summaryHints: $('summaryHints'),
    nextRoundBtn: $('nextRoundBtn'),
    muteBtn: $('muteBtn'),
    confetti: $('confetti'),
    flowers: $('flowers')
  };

  const settings = { type: 'mixed', amount: 'few', range: 36, hints: true };

  // Current game state
  let session = null;
  let round = null;            // { target, clouds, matchingCount }
  let cloudEls = [];           // [{ el, ex, found, jx, jy }]
  let foundCount = 0;
  let totalFound = 0;
  let hintLevel = 0;
  let hintsUsed = 0;
  let roundDone = false;
  let muted = false;

  const OUTLINES = ['#9BD3F7', '#C3A8F0', '#F7A8C8', '#8FDDB0', '#FFC98B', '#9FB8F5'];
  const PRAISE = ['נכון!', 'כל הכבוד!', 'יופי!', 'מצוין!', 'נהדר!'];

  /* ---------- small DOM helpers ---------- */
  function ltr(text, cls = 'math') {
    const s = document.createElement('span');
    s.dir = 'ltr';
    s.className = cls;
    s.textContent = text;
    return s;
  }
  // Build a message from parts: strings are Hebrew text, {ltr: '...'} parts are math
  function setFeedback(parts, kind) {
    const msg = document.createElement('span');
    msg.className = 'msg';
    parts.forEach(p => msg.append(typeof p === 'string' ? document.createTextNode(p) : ltr(p.ltr)));
    els.feedback.className = 'feedback ' + (kind || '');
    els.feedback.replaceChildren(msg);
  }

  /* ---------- background flowers ---------- */
  function drawFlowers() {
    const colors = ['#FF8FB1', '#FFD43B', '#B197FC', '#FF6B6B', '#F783AC', '#FFA94D', '#9775FA'];
    const n = Math.max(8, Math.min(22, Math.round(window.innerWidth / 70)));
    els.flowers.replaceChildren();
    for (let i = 0; i < n; i++) {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', '0 0 40 60');
      svg.classList.add('flower');
      svg.style.left = ((i + 0.2 + Math.random() * 0.6) / n * 100) + '%';
      svg.style.bottom = (8 + Math.random() * 38) + '%';
      svg.style.fill = colors[i % colors.length];
      svg.style.animationDelay = (-Math.random() * 4) + 's';
      const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
      use.setAttribute('href', '#flower');
      svg.appendChild(use);
      els.flowers.appendChild(svg);
    }
  }

  /* ---------- sound (Web Audio, no files) ---------- */
  let audioCtx = null;
  function tone(freq, start, dur, type = 'sine', vol = 0.12) {
    if (muted) return;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const t0 = audioCtx.currentTime + start;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain).connect(audioCtx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    } catch (e) { /* audio not available – ignore */ }
  }
  const sounds = {
    found()   { tone(660, 0, 0.25); tone(880, 0.1, 0.35); },
    oops()    { tone(330, 0, 0.3, 'triangle', 0.08); tone(294, 0.14, 0.35, 'triangle', 0.07); },
    complete(){ [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.14, 0.5, 'sine', 0.1)); },
    click()   { tone(520, 0, 0.12, 'sine', 0.06); }
  };

  /* ---------- settings screen ---------- */
  function initSettings() {
    document.querySelectorAll('.options').forEach(group => {
      const key = group.dataset.setting;
      group.querySelectorAll('.option').forEach(btn => {
        const val = key === 'range' ? Number(btn.dataset.value) : btn.dataset.value;
        btn.classList.toggle('selected', settings[key] === val);
        btn.setAttribute('aria-pressed', settings[key] === val);
        btn.addEventListener('click', () => {
          settings[key] = val;
          group.querySelectorAll('.option').forEach(b => {
            b.classList.toggle('selected', b === btn);
            b.setAttribute('aria-pressed', b === btn);
          });
          sounds.click();
        });
      });
    });
    els.hintToggle.addEventListener('click', () => {
      settings.hints = !settings.hints;
      els.hintToggle.setAttribute('aria-checked', settings.hints);
      sounds.click();
    });
  }

  function showScreen(screen) {
    [els.startScreen, els.gameScreen].forEach(s => s.classList.toggle('active', s === screen));
  }

  /* ---------- game flow ---------- */
  function startNewGame() {
    session = createSession(Object.assign({}, settings));
    totalFound = 0;
    els.hintBtn.hidden = !settings.hints;
    showScreen(els.gameScreen);
    startRound();
  }

  function startRound() {
    round = generateRound(session);
    foundCount = 0;
    hintLevel = 0;
    hintsUsed = 0;
    roundDone = false;
    els.summaryOverlay.hidden = true;

    els.targetNum.textContent = round.target;
    updateStats();
    setFeedback(['בהצלחה! חפשו עננים שהתוצאה שלהם ', { ltr: String(round.target) }, ' ☁️'], 'info');
    buildClouds();
  }

  function updateStats() {
    els.progressText.replaceChildren('מצאת ', ltr(String(foundCount)), ' מתוך ', ltr(String(round.matchingCount)), ' עננים');
    els.roundText.replaceChildren('סיבוב ', ltr(String(session.rounds)));
    els.totalText.replaceChildren('סה״כ עננים שנמצאו: ', ltr(String(totalFound)));
  }

  /* ---------- clouds ---------- */
  function buildClouds() {
    els.playArea.replaceChildren();
    cloudEls = round.clouds.map((ex, i) => {
      const el = document.createElement('button');
      el.className = 'game-cloud';
      el.setAttribute('aria-label', exerciseText(ex));
      el.style.setProperty('--outline', OUTLINES[i % OUTLINES.length]);
      el.style.setProperty('--float-dur', (5 + Math.random() * 3).toFixed(2) + 's');
      el.style.setProperty('--float-delay', (-Math.random() * 6).toFixed(2) + 's');

      const body = document.createElement('span');
      body.className = 'cloud-body';
      body.innerHTML = '<svg viewBox="0 0 210 130" aria-hidden="true"><use href="#cloudShape"/></svg>';
      const text = document.createElement('span');
      text.className = 'exercise';
      text.dir = 'ltr';
      text.textContent = exerciseText(ex);
      body.appendChild(text);
      el.appendChild(body);

      const item = { el, body, ex, found: false, jx: Math.random() * 2 - 1, jy: Math.random() * 2 - 1, oopsTimer: null };
      el.addEventListener('click', () => onCloudClick(item));
      els.playArea.appendChild(el);
      return item;
    });
    layoutClouds();
  }

  /* Grid layout with small random offsets – clouds never leave their own cell, so they never overlap */
  const CLOUD_RATIO = 210 / 130;     // width / height of the cloud shape
  function layoutClouds() {
    const W = els.playArea.clientWidth;
    const H = els.playArea.clientHeight;
    const n = cloudEls.length;
    if (!n || W < 10 || H < 10) return;

    // Choose the column count that gives the largest clouds
    let best = null;
    for (let cols = 1; cols <= n; cols++) {
      const rows = Math.ceil(n / cols);
      const cellW = W / cols, cellH = H / rows;
      const cw = Math.min(cellW * 0.88, cellH * 0.86 * CLOUD_RATIO);
      if (!best || cw > best.cw + 0.5) best = { cols, rows, cellW, cellH, cw };
    }
    const { cols, rows, cellW, cellH } = best;
    const cw = Math.min(best.cw, 270);
    const ch = cw / CLOUD_RATIO;
    const slackX = Math.max(0, (cellW - cw) / 2 - 2) * 0.85;
    const slackY = Math.max(0, (cellH - ch) / 2 - 5) * 0.85;     // keep room for the gentle float
    const gridH = rows * cellH;

    cloudEls.forEach((item, i) => {
      const r = Math.floor(i / cols);
      const inRow = r === rows - 1 ? n - r * cols : cols;      // last row may be shorter → center it
      const c = i - r * cols;
      const rowStart = (W - inRow * cellW) / 2;
      const cx = rowStart + (c + 0.5) * cellW + item.jx * slackX;
      const cy = (H - gridH) / 2 + (r + 0.5) * cellH + item.jy * slackY;
      const el = item.el;
      el.style.width = cw + 'px';
      el.style.height = ch + 'px';
      el.style.transform = `translate(${(cx - cw / 2).toFixed(1)}px, ${(cy - ch / 2).toFixed(1)}px)`;
      const len = exerciseText(item.ex).length;
      el.style.setProperty('--fs', (cw * (len >= 7 ? 0.155 : 0.18)).toFixed(1) + 'px');
    });
  }

  function onCloudClick(item) {
    if (roundDone) return;
    const ex = item.ex;
    const math = exerciseText(ex) + ' = ' + ex.result;

    // Already found
    if (item.found) {
      setFeedback(['את הענן הזה כבר מצאת 😊 מצאת ', { ltr: String(foundCount) }, ' מתוך ', { ltr: String(round.matchingCount) }, ' עננים'], 'info');
      return;
    }

    // Always compare values, never ids
    if (ex.result === round.target) {
      item.found = true;
      foundCount++;
      totalFound++;
      item.el.classList.remove('oops', 'hinted');
      item.el.classList.add('found');
      item.el.setAttribute('aria-label', exerciseText(ex) + ' – נמצא');
      const badge = document.createElement('span');
      badge.className = 'badge';
      badge.textContent = '✓';
      item.body.appendChild(badge);
      sounds.found();
      setFeedback([PRAISE[Math.floor(Math.random() * PRAISE.length)] + ' ', { ltr: math }, ' 👏'], 'good');
      updateStats();
      if (foundCount === round.matchingCount) completeRound();
    } else {
      sounds.oops();
      item.el.classList.remove('oops');
      void item.el.offsetWidth;                // restart the shake animation
      item.el.classList.add('oops');
      clearTimeout(item.oopsTimer);
      item.oopsTimer = setTimeout(() => item.el.classList.remove('oops'), 1400);
      setFeedback([{ ltr: math }, ', ואנחנו מחפשים עננים שהתוצאה שלהם ', { ltr: String(round.target) }, ' 🔍'], 'oops');
    }
  }

  /* ---------- hints ---------- */
  function onHint() {
    if (roundDone || !round) return;
    hintLevel++;
    hintsUsed++;
    const t = String(round.target);
    if (hintLevel === 1) {
      const type = session.settings.type;
      const parts = ['חשוב: '];
      const askMult = type !== 'div';
      const askDiv = type !== 'mult' && round.target <= 10;   // division results are always 1–10
      if (askMult) parts.push('איזה מספר כפול איזה מספר שווה ', { ltr: t }, '?');
      if (askMult && askDiv) parts.push(' ו');
      if (askDiv) parts.push('איזה מספר חלקי מספר אחר שווה ', { ltr: t }, '?');
      parts.push(' 💡');
      setFeedback(parts, 'info');
      return;
    }
    // Level 2+: gently highlight one unfound matching cloud (a different one each time when possible)
    const unfound = cloudEls.filter(c => !c.found && c.ex.result === round.target);
    if (!unfound.length) return;
    const current = cloudEls.find(c => c.el.classList.contains('hinted'));
    cloudEls.forEach(c => c.el.classList.remove('hinted'));
    let pick = unfound[(hintLevel - 2) % unfound.length];
    if (pick === current && unfound.length > 1) pick = unfound[(hintLevel - 1) % unfound.length];
    pick.el.classList.add('hinted');
    setFeedback(['הסתכלו על הענן הזוהר – אולי התוצאה שלו היא ', { ltr: t }, '? 👀'], 'info');
  }

  /* ---------- round complete ---------- */
  function completeRound() {
    roundDone = true;
    cloudEls.forEach(c => c.el.classList.remove('hinted'));
    setTimeout(() => {
      sounds.complete();
      launchConfetti();
      const found = cloudEls.filter(c => c.found).map(c => c.ex);
      els.summaryList.replaceChildren(...found.map(ex =>
        ltr(exerciseText(ex) + ' = ' + ex.result, 'summary-item')));
      els.summarySentence.replaceChildren('כל התרגילים האלה שווים ל־', ltr(String(round.target)), '! 🎉');
      if (hintsUsed > 0) {
        els.summaryHints.replaceChildren('נעזרת ב־', ltr(String(hintsUsed)), hintsUsed === 1 ? ' רמז – ' : ' רמזים – ', 'מצוין לבקש עזרה כשצריך 💡');
      } else {
        els.summaryHints.replaceChildren();
      }
      els.summaryOverlay.hidden = false;
      els.nextRoundBtn.focus({ preventScroll: true });
    }, 750);
  }

  function launchConfetti() {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const colors = ['#FF8FB1', '#FFD43B', '#69DB7C', '#4DABF7', '#B197FC', '#FFA94D'];
    for (let i = 0; i < 40; i++) {
      const p = document.createElement('span');
      p.className = 'confetti' + (i % 3 === 0 ? ' round' : '');
      p.style.left = Math.random() * 100 + 'vw';
      p.style.background = colors[i % colors.length];
      p.style.setProperty('--dx', (Math.random() * 120 - 60) + 'px');
      p.style.setProperty('--rot', (Math.random() * 540 - 270) + 'deg');
      p.style.animationDuration = (3 + Math.random() * 2) + 's';
      p.style.animationDelay = (Math.random() * 0.8) + 's';
      els.confetti.appendChild(p);
      setTimeout(() => p.remove(), 6500);
    }
  }

  /* ---------- events ---------- */
  initSettings();
  drawFlowers();

  els.startBtn.addEventListener('click', () => { sounds.click(); startNewGame(); });
  els.nextRoundBtn.addEventListener('click', () => { sounds.click(); startRound(); });
  els.newGameBtn.addEventListener('click', () => { sounds.click(); startNewGame(); });
  els.settingsBtn.addEventListener('click', () => { sounds.click(); showScreen(els.startScreen); });
  els.hintBtn.addEventListener('click', onHint);
  els.muteBtn.addEventListener('click', () => {
    muted = !muted;
    els.muteBtn.textContent = muted ? '🔇' : '🔊';
    els.muteBtn.setAttribute('aria-label', muted ? 'הפעלת צלילים' : 'השתקת צלילים');
  });

  let resizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => { layoutClouds(); drawFlowers(); }, 120);
  });
  if (window.ResizeObserver) new ResizeObserver(() => layoutClouds()).observe(els.playArea);

  // Run the self-test once on page load (results in the console)
  setTimeout(() => selfTest(300), 0);

  // Expose a few hooks for manual testing in the console
  window.cloudGame = { settings, startNewGame, selfTest, layoutClouds };
}
