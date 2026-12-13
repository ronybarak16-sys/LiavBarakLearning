'use strict';

/* =========================================================
   בינגו לוח הכפל – game logic, UI, sounds and self-test
   ========================================================= */

/* ---------- Settings & constants ---------- */
const NOT_ON_BOARD_CHANCE = 0.29;  // share of exercises whose answer is NOT on the board
const MAX_NOT_ON_BOARD_STREAK = 2; // never more than 2 "not on board" in a row
const TRIVIAL_CHANCE = 0.06;       // occasional ×1, ÷1, ×10 exercises (≤ ~10%)
const HINT_AFTER_MISTAKES = 3;
const NEXT_EXERCISE_DELAY = 1000;

const PRAISE = ['כל הכבוד!', 'מצוין!', 'נכון!', 'יופי!', 'נהדר!'];

/* Type weights per mode: mult = a × b, div = 56 ÷ 7, divMissing = ? ÷ 7 = 8 */
const TYPE_WEIGHTS = {
  mult: { mult: 1 },
  div:  { div: 0.6, divMissing: 0.4 },
  mix:  { mult: 0.45, div: 0.3, divMissing: 0.25 }
};

/* Share of small numbers (1–10) on the board per mode */
const SMALL_SHARE = { mult: 0, div: 0.4, mix: 0.3 };

const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const isTrivialFactor = n => n === 1 || n === 10;

/* All products of the multiplication table (1–10) */
const ALL_PRODUCTS = [...new Set(range(1, 10).flatMap(a => range(1, 10).map(b => a * b)))].sort((x, y) => x - y);
/* Products with non-trivial factors (2–9) – good board numbers */
const NT_PRODUCTS = [...new Set(range(2, 9).flatMap(a => range(2, 9).map(b => a * b)))].sort((x, y) => x - y);
const SMALL_POOL = range(2, 9);                       // regular-division answers
const LARGE_POOL = NT_PRODUCTS.filter(v => v > 10);   // missing-dividend answers

/* ---------- Random helpers ---------- */
const randInt = n => Math.floor(Math.random() * n);
const pick = arr => arr[randInt(arr.length)];
function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = randInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const sample = (arr, k) => shuffle(arr).slice(0, k);

/* =========================================================
   Exercise building
   ========================================================= */

/* Every exercise (any type) in the given mode whose answer equals `value`.
   Each option has a normalized `key` (6×8 and 8×6 → "mul:6x8") and `blockKeys`:
   keys that, once used, block the option. A regular division and its matching
   missing-dividend exercise share a fact key ("48 ÷ 6 = ?" ↔ "? ÷ 6 = 8"). */
const optionsCache = {};
function buildOptions(value, mode) {
  const cacheKey = mode + ':' + value;
  if (!optionsCache[cacheKey]) optionsCache[cacheKey] = computeOptions(value, mode);
  return optionsCache[cacheKey];
}

function computeOptions(value, mode) {
  const opts = [];
  const add = (type, parts, trivial, key, factKey) => opts.push({
    type, parts, answer: value, trivial, key,
    blockKeys: factKey ? [key, factKey] : [key]
  });

  if (mode === 'mult' || mode === 'mix') {
    for (let a = 1; a <= 10; a++) {
      const b = value / a;
      if (Number.isInteger(b) && b >= 1 && b <= 10) {
        add('mult', [a, '×', b, '=', '?'], isTrivialFactor(a) || isTrivialFactor(b),
          `mul:${Math.min(a, b)}x${Math.max(a, b)}`);
      }
    }
  }
  if (mode === 'div' || mode === 'mix') {
    // Regular: (value × b) ÷ b = ?   → answer is the quotient (1–10)
    if (value >= 1 && value <= 10) {
      for (let b = 1; b <= 10; b++) {
        add('div', [value * b, '÷', b, '=', '?'], isTrivialFactor(b) || isTrivialFactor(value),
          `div:${value * b}/${b}`, `divfact:${b}:${value}`);
      }
    }
    // Missing dividend: ? ÷ b = q   → answer is b × q
    for (let b = 1; b <= 10; b++) {
      const q = value / b;
      if (Number.isInteger(q) && q >= 1 && q <= 10) {
        add('divMissing', ['?', '÷', b, '=', q], isTrivialFactor(b) || isTrivialFactor(q),
          `missing:?/${b}=${q}`, `divfact:${b}:${q}`);
      }
    }
  }
  return opts;
}

/* Every number that some exercise in this mode can produce */
const validCache = {};
function validAnswers(mode) {
  if (!validCache[mode]) validCache[mode] = range(1, 100).filter(v => buildOptions(v, mode).length > 0);
  return validCache[mode];
}

/* Answers that have at least one non-trivial exercise (preferred targets) */
function hasNonTrivial(value, mode) {
  return buildOptions(value, mode).some(o => !o.trivial);
}

/* Was this exercise (or its matching division fact) already shown in this game? */
const isUsed = (used, option) => option.blockKeys.some(k => used.has(k));
const freshOptions = (game, value, used = game.usedKeys) =>
  buildOptions(value, game.mode).filter(o => !isUsed(used, o));

/* Using `option` must not leave any other open cell without a fresh exercise,
   otherwise that cell could never be marked and might block a bingo line. */
function keepsBoardSolvable(game, option) {
  const used = new Set([...game.usedKeys, ...option.blockKeys]);
  return game.board.every((v, i) =>
    game.marked[i] || v === option.answer || freshOptions(game, v, used).length > 0);
}

/* Pick one option, honoring type weights */
function pickByType(options, mode) {
  const weights = TYPE_WEIGHTS[mode];
  const types = [...new Set(options.map(o => o.type))];
  const total = types.reduce((s, t) => s + (weights[t] || 0), 0);
  let r = Math.random() * total;
  let chosenType = types[types.length - 1];
  for (const t of types) {
    r -= weights[t] || 0;
    if (r <= 0) { chosenType = t; break; }
  }
  return pick(options.filter(o => o.type === chosenType));
}

/* Build a new (never shown this game) exercise whose answer is `value`.
   Returns null if every exercise for this value was already used. */
function buildExercise(game, value) {
  const pool = freshOptions(game, value).filter(o => keepsBoardSolvable(game, o));
  if (!pool.length) return null;
  const nonTrivial = pool.filter(o => !o.trivial);
  const trivial = pool.filter(o => o.trivial);
  const useTrivial = trivial.length && (!nonTrivial.length || Math.random() < TRIVIAL_CHANCE);
  return pickByType(useTrivial ? trivial : nonTrivial, game.mode);
}

/* =========================================================
   Game state
   ========================================================= */

/* Board: unique numbers, all valid answers for the mode */
function generateBoard(mode, size) {
  const n = size * size;
  if (mode === 'mult') return sample(NT_PRODUCTS, n);
  const small = Math.round(n * SMALL_SHARE[mode]);
  return shuffle([...sample(SMALL_POOL, small), ...sample(LARGE_POOL, n - small)]);
}

/* A new game always starts with an empty record of used exercises */
function createGame(mode, size) {
  return {
    mode, size,
    board: generateBoard(mode, size),
    marked: Array(size * size).fill(false),
    usedKeys: new Set(),   // normalized keys of every exercise shown this game
    lastAnswer: null,
    notStreak: 0,
    current: null,
    attempts: 0,     // wrong attempts on the current exercise
    solved: 0,
    mistakes: 0,
    repeatFallbacks: 0,
    locked: false,
    over: false
  };
}

/* Target answers to try, in order: open cells or numbers not on the board */
function targetCandidates(game) {
  const open = shuffle(game.board.filter((v, i) => !game.marked[i]));
  const notPool = validAnswers(game.mode).filter(v =>
    !game.board.includes(v) && v !== game.lastAnswer &&
    freshOptions(game, v).some(o => !o.trivial));
  const notList = shuffle(notPool);

  const streakOk = game.notStreak < MAX_NOT_ON_BOARD_STREAK;
  const wantNot = notList.length > 0 && streakOk &&
    (open.length === 0 || Math.random() < NOT_ON_BOARD_CHANCE);

  const onB = open.map(value => ({ value, onBoard: true }));
  const offB = notList.map(value => ({ value, onBoard: false }));
  if (wantNot) return [...offB, ...onB];
  // If no open cell has a fresh exercise left, a 3rd "not on board" beats a repeat
  return [...onB, ...offB];
}

/* Choose the next exercise: a fresh one, never repeated in this game */
function nextExercise(game) {
  let ex = null, target = null;
  for (const t of targetCandidates(game)) {
    ex = buildExercise(game, t.value);
    if (ex) { target = t; break; }
  }
  if (!ex) {
    // Safety net (never seen in the self-test): every exercise is used up,
    // so allow a repeat for an open cell rather than getting stuck.
    game.repeatFallbacks++;
    const value = pick(game.board.filter((v, i) => !game.marked[i]));
    ex = pickByType(buildOptions(value, game.mode), game.mode);
    target = { value, onBoard: true };
  }
  ex = { ...ex, onBoard: target.onBoard };
  ex.blockKeys.forEach(k => game.usedKeys.add(k));
  game.lastAnswer = ex.answer;
  game.notStreak = ex.onBoard ? 0 : game.notStreak + 1;
  game.current = ex;
  game.attempts = 0;
  return ex;
}

/* Answer checks – always by numeric value, never by exercise identity */
const isCellCorrect = (game, index) => game.board[index] === game.current.answer;
const isNotOnBoardCorrect = game => !game.board.includes(game.current.answer);

/* Returns the indices of a completed line, or null */
function findBingoLine(game) {
  const n = game.size;
  const lines = [];
  for (let r = 0; r < n; r++) lines.push(range(0, n - 1).map(c => r * n + c));
  for (let c = 0; c < n; c++) lines.push(range(0, n - 1).map(r => r * n + c));
  lines.push(range(0, n - 1).map(i => i * n + i));
  lines.push(range(0, n - 1).map(i => i * n + (n - 1 - i)));
  return lines.find(line => line.every(i => game.marked[i])) || null;
}

/* =========================================================
   Sound (Web Audio API)
   ========================================================= */
const Sound = {
  ctx: null,
  muted: false,
  init() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  },
  tone(freq, start, dur, type = 'sine', vol = 0.15) {
    if (this.muted || !this.ctx) return;
    const t = this.ctx.currentTime + start;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(vol, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  },
  correct() { this.tone(660, 0, 0.18); this.tone(880, 0.12, 0.25); },
  wrong()   { this.tone(330, 0, 0.2, 'triangle', 0.12); this.tone(262, 0.15, 0.28, 'triangle', 0.1); },
  bingo()   { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => this.tone(f, i * 0.13, 0.3, 'sine', 0.14)); }
};

/* =========================================================
   UI
   ========================================================= */
const settings = { mode: 'mult', size: 3 };
let game = null;
let nextTimer = null;
const $ = id => document.getElementById(id);

const ltr = x => `<span dir="ltr">${x}</span>`;

function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.toggle('active', s.id === id));
}

function setFeedback(html, kind) {
  $('feedback').innerHTML = html ? `<span class="msg ${kind}">${html}</span>` : '';
}

/* The exercise is always wrapped in dir="ltr" so it never flips */
function renderExercise(ex) {
  const html = ex.parts.map(p => p === '?' ? '<span class="q">?</span>' : p).join(' ');
  const el = $('exercise');
  el.innerHTML = `<span dir="ltr">${html}</span>`;
  el.classList.remove('pop');
  void el.offsetWidth;
  el.classList.add('pop');
}

function renderBoard() {
  const board = $('board');
  board.style.setProperty('--n', game.size);
  board.innerHTML = '';
  game.board.forEach((value, i) => {
    const r = Math.floor(i / game.size), c = i % game.size;
    const cell = document.createElement('button');
    cell.className = `cell tint${(r + c * 2) % 4}`;
    cell.dataset.index = i;
    cell.innerHTML = `<span class="value">${value}</span>`;
    cell.addEventListener('click', () => onCellClick(i, cell));
    board.appendChild(cell);
  });
}

function startGame() {
  clearTimeout(nextTimer);
  game = createGame(settings.mode, settings.size);
  renderBoard();
  setFeedback('', '');
  showScreen('screen-game');
  showNextExercise();
}

function showNextExercise() {
  document.querySelectorAll('.cell.hint').forEach(c => c.classList.remove('hint'));
  renderExercise(nextExercise(game));
  game.locked = false;
  $('notOnBoardBtn').disabled = false;
}

/* Correct answer: count it, then move on after a short delay */
function handleCorrect(message) {
  Sound.correct();
  game.solved++;
  game.locked = true;
  $('notOnBoardBtn').disabled = true;
  setFeedback(message, 'good');
  const line = findBingoLine(game);
  if (line) { celebrateBingo(line); return; }
  nextTimer = setTimeout(() => { setFeedback('', ''); showNextExercise(); }, NEXT_EXERCISE_DELAY);
}

/* Wrong answer: same exercise stays; hint after 3 mistakes */
function handleWrong(message) {
  Sound.wrong();
  game.mistakes++;
  game.attempts++;
  let html = message;
  if (game.attempts >= HINT_AFTER_MISTAKES) {
    html += `<br>רמז: התוצאה היא ${ltr(game.current.answer)}`;
    const idx = game.board.indexOf(game.current.answer);
    if (idx >= 0) document.querySelector(`.cell[data-index="${idx}"]`).classList.add('hint');
  }
  setFeedback(html, 'try');
}

function onCellClick(index, cell) {
  if (!game || game.locked || game.over) return;
  Sound.init();
  if (game.marked[index]) {
    setFeedback('המשבצת הזאת כבר סומנה 😊', 'info');
    return;
  }
  if (isCellCorrect(game, index)) {
    game.marked[index] = true;
    cell.classList.remove('hint', 'shake');
    cell.classList.add('marked');
    cell.insertAdjacentHTML('beforeend', '<span class="mark">⭐</span>');
    handleCorrect(pick(PRAISE));
  } else {
    cell.classList.remove('shake');
    void cell.offsetWidth;
    cell.classList.add('shake');
    setTimeout(() => cell.classList.remove('shake'), 550);
    handleWrong('נסה שוב, בדוק את החישוב 🙂');
  }
}

function onNotOnBoardClick() {
  if (!game || game.locked || game.over) return;
  Sound.init();
  if (isNotOnBoardCorrect(game)) {
    handleCorrect(`נכון מאוד! התוצאה היא ${ltr(game.current.answer)} והיא לא בלוח 👏`);
  } else {
    handleWrong('כמעט! התוצאה דווקא כן מסתתרת בלוח, חפש שוב 🔍');
  }
}

/* Bingo: glow the winning line, then show the win screen */
function celebrateBingo(line) {
  game.over = true;
  line.forEach(i => document.querySelector(`.cell[data-index="${i}"]`).classList.add('win'));
  setTimeout(() => Sound.bingo(), 350);
  nextTimer = setTimeout(showWinScreen, 1900);
}

function winMessage(mistakes) {
  if (mistakes === 0) return '🏆 מושלם! אתה אלוף לוח הכפל!';
  if (mistakes <= 3) return '🌟 מצוין! עבודה נהדרת!';
  if (mistakes <= 7) return '👍 יפה מאוד! ממשיכים להתאמן!';
  return '💪 כל הכבוד שהגעת לבינגו! עם עוד תרגול זה יהיה קל יותר!';
}

function showWinScreen() {
  $('statSolved').textContent = game.solved;
  $('statMistakes').textContent = game.mistakes;
  $('winMessage').textContent = winMessage(game.mistakes);
  showScreen('screen-win');
  launchConfetti();
}

function launchConfetti() {
  const box = $('confetti');
  box.innerHTML = '';
  const colors = ['#FF8FB1', '#FFD166', '#7ED957', '#5CB8F2', '#B18CF0', '#FFA94D'];
  for (let i = 0; i < 70; i++) {
    const p = document.createElement('div');
    p.className = 'confetti-piece';
    p.style.left = `${Math.random() * 100}%`;
    p.style.background = pick(colors);
    p.style.animationDuration = `${3 + Math.random() * 3}s`;
    p.style.animationDelay = `${Math.random() * 2.5}s`;
    p.style.setProperty('--dx', `${(Math.random() - 0.5) * 30}vw`);
    p.style.setProperty('--rot', `${360 + randInt(720)}deg`);
    if (Math.random() < 0.4) { p.style.width = p.style.height = '10px'; p.style.borderRadius = '50%'; }
    box.appendChild(p);
  }
}

function goToSettings() {
  clearTimeout(nextTimer);
  game = null;
  $('confetti').innerHTML = '';
  showScreen('screen-start');
}

/* Selectable setting cards */
function setupOptionGroup(containerId, key, parse) {
  const buttons = $(containerId).querySelectorAll('.option');
  buttons.forEach(btn => btn.addEventListener('click', () => {
    buttons.forEach(b => b.classList.toggle('selected', b === btn));
    settings[key] = parse(btn.dataset[key]);
  }));
}

/* Scatter decorative flowers on the grass */
function drawFlowers() {
  const colors = ['#FF80AB', '#FFD54F', '#B388FF', '#FF6E6E', '#F48FB1', '#CE93D8', '#FFB74D'];
  const box = $('flowers');
  const count = 16;
  for (let i = 0; i < count; i++) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'flower');
    svg.setAttribute('viewBox', '0 0 40 60');
    svg.style.left = `${(i / count) * 100 + Math.random() * 4}%`;
    svg.style.bottom = `${10 + Math.random() * 45}%`;
    svg.style.color = colors[i % colors.length];
    svg.style.fill = colors[i % colors.length];
    svg.style.animationDelay = `${-Math.random() * 4}s`;
    const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    use.setAttribute('href', '#flower');
    svg.appendChild(use);
    box.appendChild(svg);
  }
}

function initUI() {
  drawFlowers();
  setupOptionGroup('modeOptions', 'mode', v => v);
  setupOptionGroup('sizeOptions', 'size', Number);
  $('startBtn').addEventListener('click', () => { Sound.init(); startGame(); });
  $('newGameBtn').addEventListener('click', startGame);
  $('newGameSmallBtn').addEventListener('click', startGame);
  $('settingsBtn').addEventListener('click', goToSettings);
  $('settingsSmallBtn').addEventListener('click', goToSettings);
  $('notOnBoardBtn').addEventListener('click', onNotOnBoardClick);
  $('muteBtn').addEventListener('click', () => {
    Sound.muted = !Sound.muted;
    $('muteBtn').textContent = Sound.muted ? '🔇' : '🔊';
    $('muteBtn').setAttribute('aria-label', Sound.muted ? 'הפעלת צלילים' : 'השתקה');
  });
}

/* =========================================================
   Self-test: simulates many full games per mode × size
   ========================================================= */
function evalExercise(parts) {
  // Rebuild the answer from the exercise text and validate division rules
  const [x, op, y, , z] = parts;
  if (op === '×') {
    if (![x, y].every(n => Number.isInteger(n) && n >= 1 && n <= 10)) return { error: 'factor out of range' };
    return { answer: x * y };
  }
  if (op === '÷') {
    if (x === '?') {                       // ? ÷ y = z
      if (![y, z].every(n => n >= 1 && n <= 10)) return { error: 'divisor/quotient out of range' };
      return { answer: y * z, div: true };
    }
    if (x % y !== 0) return { error: 'remainder' };
    const q = x / y;
    if (y < 1 || y > 10 || q < 1 || q > 10) return { error: 'divisor/quotient out of range' };
    return { answer: q, div: true };
  }
  return { error: 'unknown operator' };
}

/* Independent "same exercise" keys, rebuilt from the exercise text */
function sameExerciseKeys(parts) {
  const [x, op, y, , z] = parts;
  if (op === '×') return [`mul:${Math.min(x, y)}x${Math.max(x, y)}`];
  if (x === '?') return [`missing:?/${y}=${z}`, `fact:${y}:${z}`];
  return [`div:${x}/${y}`, `fact:${y}:${x / y}`];
}

const TEST_COMBOS = ['mult', 'div', 'mix'].flatMap(mode => [3, 4].map(size => ({ mode, size })));
const ALLOWED_TYPES = { mult: ['mult'], div: ['div', 'divMissing'], mix: ['mult', 'div', 'divMissing'] };

/* Simulates many games for one mode × size and returns a summary row */
function testCombo(mode, size, gamesPerCombo, fullBoardGames) {
  const valid = new Set(validAnswers(mode));
  const allowedTypes = ALLOWED_TYPES;
  const errors = [];
  const err = msg => { if (errors.length < 5) errors.push(msg); };
  let exercises = 0, notOnBoard = 0, trivial = 0, smallCells = 0, cells = 0;
  let gameRepeats = 0, maxExercises = 0, fallbacks = 0, fullBoardMax = 0;
  const types = {};

  // Normal games play until bingo; stress games keep going until EVERY cell is marked
  for (let g = 0; g < gamesPerCombo + fullBoardGames; g++) {
    const fullBoard = g >= gamesPerCombo;
    const gm = createGame(mode, size);
    const n = size * size;

    // Board checks
    if (gm.board.length !== n) err(`board size ${gm.board.length}`);
    if (new Set(gm.board).size !== n) err(`duplicate on board ${gm.board}`);
    gm.board.forEach(v => { if (!valid.has(v)) err(`invalid board number ${v}`); });
    cells += n;
    smallCells += gm.board.filter(v => v <= 10).length;

    const seen = new Set();
    let count = 0, streak = 0;
    const done = () => fullBoard ? gm.marked.every(Boolean) : findBingoLine(gm);
    while (!done()) {
      if (++count > 300) { err('game stuck after 300 exercises'); break; }
      const ex = nextExercise(gm);
      if (!fullBoard) {
        exercises++;
        types[ex.type] = (types[ex.type] || 0) + 1;
        if (ex.trivial) trivial++;
      }
      if (!allowedTypes[mode].includes(ex.type)) err(`type ${ex.type} in mode ${mode}`);

      const res = evalExercise(ex.parts);
      if (res.error) err(`${ex.key}: ${res.error}`);
      else if (res.answer !== ex.answer) err(`${ex.key}: answer mismatch`);
      if (!valid.has(ex.answer)) err(`invalid answer ${ex.answer}`);

      const idx = gm.board.indexOf(ex.answer);
      if (idx >= 0 && gm.marked[idx]) err(`answer ${ex.answer} is already marked`);
      if ((idx >= 0) !== ex.onBoard) err(`onBoard flag wrong for ${ex.key}`);

      // No repeats in a game: 6×8 = 8×6, and 48÷6=? = ?÷6=8 count as the same
      const keys = sameExerciseKeys(ex.parts);
      if (keys.some(k => seen.has(k))) { gameRepeats++; err(`repeated exercise ${ex.parts.join(' ')}`); }
      keys.forEach(k => seen.add(k));

      // Simulated child answers correctly, sometimes after a wrong click
      if (Math.random() < 0.2) {
        const wrongIdx = gm.board.findIndex((v, i) => !gm.marked[i] && v !== ex.answer);
        if (wrongIdx >= 0 && isCellCorrect(gm, wrongIdx)) err('wrong cell accepted');
      }
      if (ex.onBoard) {
        if (!isCellCorrect(gm, idx)) err('correct cell rejected');
        gm.marked[idx] = true;
        streak = 0;
      } else {
        if (!fullBoard) notOnBoard++;
        if (!isNotOnBoardCorrect(gm)) err('"not on board" rejected');
        if (++streak > MAX_NOT_ON_BOARD_STREAK) err('more than 2 "not on board" in a row');
      }
    }
    fallbacks += gm.repeatFallbacks;
    if (fullBoard) fullBoardMax = Math.max(fullBoardMax, count);
    else maxExercises = Math.max(maxExercises, count);
  }
  if (fallbacks > 0) err(`${fallbacks} repeat fallbacks used`);

  const notShare = notOnBoard / exercises;
  const trivialShare = trivial / exercises;
  const smallShare = smallCells / cells;
  if (notShare < 0.24 || notShare > 0.31) err(`"not on board" share ${(notShare * 100).toFixed(1)}%`);
  if (trivialShare > 0.10) err(`trivial share ${(trivialShare * 100).toFixed(1)}%`);
  if (mode === 'div' && (smallShare < 0.35 || smallShare > 0.45)) err(`small-number share ${smallShare}`);
  if (mode === 'mix' && (smallShare < 0.25 || smallShare > 0.35)) err(`small-number share ${smallShare}`);

  const passed = errors.length === 0;
  return {
    mode, board: `${size}×${size}`, games: gamesPerCombo, exercises,
    notOnBoard: `${(notShare * 100).toFixed(1)}%`,
    trivial: `${(trivialShare * 100).toFixed(1)}%`,
    smallOnBoard: `${(smallShare * 100).toFixed(0)}%`,
    types: Object.entries(types).map(([k, v]) => `${k}:${v}`).join(' '),
    repeatsInGame: gameRepeats,
    maxExercisesToBingo: maxExercises,
    fullBoardGames: `${fullBoardGames} (max ${fullBoardMax} ex.)`,
    result: passed ? 'PASS' : 'FAIL: ' + errors.join(' | ')
  };
}

function reportSelfTest(results, ms) {
  const allPassed = results.every(r => r.result === 'PASS');
  const title = `Bingo self-test: ${allPassed ? '✅ ALL PASSED' : '❌ FAILURES'} (${ms} ms)`;
  if (typeof console.table === 'function' && typeof window !== 'undefined') {
    console.log(title);
    console.table(results);
  } else {
    console.log(title);
    results.forEach(r => console.log(r));
  }
  return allPassed;
}

/* Synchronous run (used from Node) */
function selfTest(gamesPerCombo = 200, fullBoardGames = 100) {
  const t0 = Date.now();
  const results = TEST_COMBOS.map(c => testCombo(c.mode, c.size, gamesPerCombo, fullBoardGames));
  return reportSelfTest(results, Date.now() - t0);
}

/* Browser run: one combo per tick so the page never freezes */
function selfTestAsync(gamesPerCombo = 200, fullBoardGames = 100) {
  const results = [];
  let ms = 0, i = 0;
  (function step() {
    const t0 = Date.now();
    const c = TEST_COMBOS[i++];
    results.push(testCombo(c.mode, c.size, gamesPerCombo, fullBoardGames));
    ms += Date.now() - t0;
    if (i < TEST_COMBOS.length) setTimeout(step, 50);
    else reportSelfTest(results, ms);
  })();
}

/* ---------- Boot ---------- */
if (typeof document !== 'undefined') {
  document.addEventListener('DOMContentLoaded', () => {
    initUI();
    setTimeout(() => selfTestAsync(200, 100), 500);
  });
} else if (typeof module !== 'undefined') {
  module.exports = { selfTest };
}
