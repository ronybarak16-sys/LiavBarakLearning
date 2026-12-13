'use strict';

/* =========================================================
   Multiplication-table domino – single player
   Each set = 14 exercises in chain order -> 15 tiles:
   tile 0: [⭐ start | ex1], tile i: [answer(ex i) | ex i+1], tile 14: [answer(ex14) | 🏁 end]
   ========================================================= */

const EXERCISES_PER_SET = 14;

// Hard-coded sets. Each pair is [a, b] meaning a × b. All answers in a set are unique.
const SETS = [
  [[7, 8], [3, 4], [6, 9], [2, 5], [8, 8], [4, 7], [9, 9], [3, 5], [6, 7], [2, 9], [5, 10], [4, 4], [7, 9], [3, 3]],
  [[6, 6], [2, 7], [8, 9], [3, 7], [5, 5], [4, 8], [7, 7], [2, 3], [9, 10], [3, 9], [6, 8], [2, 2], [5, 7], [10, 10]],
  [[8, 7], [4, 6], [9, 5], [3, 6], [7, 10], [2, 4], [6, 5], [9, 8], [4, 5], [7, 3], [10, 8], [2, 6], [9, 4], [5, 3]],
  [[9, 7], [2, 8], [5, 6], [4, 10], [3, 3], [8, 6], [7, 5], [2, 10], [9, 6], [4, 3], [10, 7], [8, 4], [6, 3], [5, 9]],
  [[4, 4], [7, 6], [3, 10], [8, 5], [9, 3], [2, 7], [6, 10], [5, 4], [8, 8], [3, 2], [7, 9], [10, 9], [4, 2], [6, 6]],
  [[5, 8], [3, 7], [9, 9], [2, 6], [6, 4], [7, 7], [10, 5], [3, 5], [8, 9], [4, 7], [2, 3], [6, 9], [10, 10], [5, 5]],
  [[6, 7], [8, 3], [5, 9], [2, 9], [7, 8], [4, 5], [9, 10], [3, 3], [8, 10], [6, 5], [2, 4], [7, 4], [9, 8], [10, 6]],
  [[3, 9], [8, 6], [2, 5], [7, 10], [4, 9], [6, 2], [9, 7], [5, 7], [8, 4], [3, 5], [10, 4], [7, 2], [9, 6], [5, 5]],
  [[7, 5], [4, 8], [9, 2], [6, 8], [3, 10], [8, 8], [5, 4], [2, 2], [9, 9], [7, 3], [10, 7], [6, 4], [8, 7], [4, 4]],
  [[9, 4], [5, 6], [8, 2], [7, 9], [3, 8], [10, 5], [6, 9], [2, 7], [8, 5], [4, 3], [7, 6], [9, 5], [3, 2], [10, 8]],
  [[8, 9], [2, 8], [6, 7], [5, 3], [9, 3], [4, 10], [7, 7], [3, 6], [10, 10], [5, 9], [2, 6], [8, 3], [6, 10], [4, 7]],
  [[6, 8], [9, 10], [3, 3], [7, 4], [2, 10], [8, 7], [5, 5], [4, 6], [9, 7], [3, 10], [6, 2], [8, 10], [7, 5], [4, 9]]
];

const CORRECT_MESSAGES = ['כל הכבוד!', 'מעולה!', 'יופי!', 'מצוין!', 'נהדר!', 'אלוף!', 'וואו, איזה יופי!'];
const WRONG_MESSAGES = ['נסה שוב 😊', 'כמעט! נסה שוב 😊', 'לא נורא, נסה אבן אחרת 😊', 'חשוב שוב, אתה יכול! 😊'];
const TILE_COLORS = 8;

/* ---------------- Validation ---------------- */

// Checks one set; returns a list of error strings (empty list = valid).
function validateSet(set) {
  const errors = [];
  if (!Array.isArray(set) || set.length !== EXERCISES_PER_SET) {
    errors.push(`expected ${EXERCISES_PER_SET} exercises, got ${Array.isArray(set) ? set.length : typeof set}`);
    return errors;
  }
  const answers = new Set();
  const exercises = new Set();
  set.forEach((pair, i) => {
    const [a, b] = Array.isArray(pair) ? pair : [];
    if (!Number.isInteger(a) || !Number.isInteger(b) || a < 1 || a > 10 || b < 1 || b > 10) {
      errors.push(`exercise ${i + 1}: factors must be integers between 1 and 10`);
      return;
    }
    if (a === 1 || b === 1) errors.push(`exercise ${i + 1}: trivial exercise ${a} × ${b}`);
    const answer = a * b;
    if (answer < 1 || answer > 100) errors.push(`exercise ${i + 1}: answer ${answer} out of range`);
    if (answers.has(answer)) errors.push(`exercise ${i + 1}: duplicate answer ${answer}`);
    answers.add(answer);
    const key = Math.min(a, b) + 'x' + Math.max(a, b);
    if (exercises.has(key)) errors.push(`exercise ${i + 1}: duplicate exercise ${a} × ${b}`);
    exercises.add(key);
  });
  return errors;
}

// Runs validateSet on every set; returns indexes of the valid ones.
function getValidSetIndexes() {
  const valid = [];
  SETS.forEach((set, i) => {
    const errors = validateSet(set);
    if (errors.length) console.error(`Set #${i} is invalid and will not be used:`, errors);
    else valid.push(i);
  });
  console.info(`${valid.length}/${SETS.length} sets passed validation.`);
  return valid;
}

/* ---------------- Game state ---------------- */

const state = {
  validSets: [],
  setIndex: -1,
  tiles: [],
  placed: 0,      // number of tiles placed (not counting the start tile)
  attempts: 0,
  busy: false,    // true while an animation is running
  gameId: 0,      // bumped on every new game so stale animation callbacks are ignored
  drag: null,
  muted: false
};

const $ = (id) => document.getElementById(id);
const els = {};

/* ---------------- Helpers ---------------- */

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function randomItem(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

// Picks a random valid set that differs from the previous game's set.
function pickSetIndex() {
  const pool = state.validSets.filter((i) => i !== state.setIndex);
  return randomItem(pool.length ? pool : state.validSets);
}

// Builds 15 tiles from 14 exercises.
function buildTiles(set) {
  const tiles = [];
  for (let i = 0; i <= set.length; i++) {
    const prev = set[i - 1];
    const next = set[i];
    tiles.push({
      id: i,
      left: i === 0 ? { type: 'start' } : { type: 'answer', value: prev[0] * prev[1] },
      right: i === set.length ? { type: 'end' } : { type: 'exercise', a: next[0], b: next[1] }
    });
  }
  return tiles;
}

// HTML for one half of a tile. Exercises get dir="ltr" so RTL doesn't flip them.
function halfHTML(half) {
  switch (half.type) {
    case 'start': return '<span class="start-mark">⭐<small>התחלה</small></span>';
    case 'end': return '<span class="end-mark">🏁<small>סוף</small></span>';
    case 'answer': return `<span class="answer">${half.value}</span>`;
    default: return `<span class="exercise" dir="ltr">${half.a} × ${half.b}</span>`;
  }
}

// Creates a domino element. In RTL the first half sits on the right,
// so the "connecting" half faces the previous tile in the chain.
function createTileElement(tile, colorOffset) {
  const el = document.createElement('div');
  el.className = `domino color-${(tile.id + colorOffset) % TILE_COLORS}`;
  el.dataset.id = tile.id;
  el.innerHTML = `<div class="half">${halfHTML(tile.left)}</div><div class="half">${halfHTML(tile.right)}</div>`;
  return el;
}

/* ---------------- Screens & game flow ---------------- */

function showScreen(id) {
  document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('active', s.id === id));
}

function startNewGame() {
  cancelDrag();
  els.winOverlay.hidden = true;
  els.confetti.innerHTML = '';

  state.gameId++;
  state.setIndex = pickSetIndex();
  state.tiles = buildTiles(SETS[state.setIndex]);
  state.placed = 0;
  state.attempts = 0;
  state.busy = false;
  state.colorOffset = Math.floor(Math.random() * TILE_COLORS);

  renderBoard();
  renderStock();
  updateCounters();
  hideMessage();
}

function renderBoard() {
  els.board.innerHTML = '';
  const startEl = createTileElement(state.tiles[0], state.colorOffset);
  startEl.classList.add('first');
  els.board.appendChild(startEl);

  const slot = document.createElement('div');
  slot.className = 'slot';
  slot.id = 'slot';
  slot.textContent = '?';
  els.board.appendChild(slot);
}

function renderStock() {
  els.stock.innerHTML = '';
  shuffle(state.tiles.slice(1)).forEach((tile) => {
    const el = createTileElement(tile, state.colorOffset);
    el.addEventListener('pointerdown', onPointerDown);
    els.stock.appendChild(el);
  });
}

function updateCounters() {
  els.placedCount.textContent = state.placed;
  els.attemptCount.textContent = state.attempts;
  els.progressFill.style.width = (state.placed / EXERCISES_PER_SET) * 100 + '%';
}

/* ---------------- Feedback ---------------- */

let messageTimer = null;
function showMessage(text, kind) {
  clearTimeout(messageTimer);
  els.message.textContent = text;
  els.message.className = `message show ${kind}`;
  messageTimer = setTimeout(hideMessage, 1600);
}
function hideMessage() {
  els.message.className = 'message';
}

function spawnSparkles(rect) {
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const symbols = ['⭐', '✨', '🌟', '💫'];
  for (let i = 0; i < 10; i++) {
    const s = document.createElement('span');
    s.className = 'sparkle';
    s.textContent = randomItem(symbols);
    const angle = (Math.PI * 2 * i) / 10;
    const dist = 60 + Math.random() * 40;
    s.style.left = cx + 'px';
    s.style.top = cy + 'px';
    s.style.setProperty('--dx', Math.cos(angle) * dist + 'px');
    s.style.setProperty('--dy', Math.sin(angle) * dist + 'px');
    document.body.appendChild(s);
    setTimeout(() => s.remove(), 850);
  }
}

function launchConfetti() {
  const colors = ['#ff6b6b', '#ffa94d', '#ffd43b', '#51cf66', '#339af0', '#845ef7', '#f06595'];
  for (let i = 0; i < 140; i++) {
    const c = document.createElement('div');
    c.className = 'confetti';
    c.style.left = Math.random() * 100 + 'vw';
    c.style.background = randomItem(colors);
    c.style.animationDuration = 2.5 + Math.random() * 2.5 + 's';
    c.style.animationDelay = Math.random() * 1.2 + 's';
    c.style.setProperty('--drift', (Math.random() * 200 - 100) + 'px');
    c.style.setProperty('--spin', (Math.random() * 1080 - 540) + 'deg');
    if (Math.random() < 0.3) c.style.borderRadius = '50%';
    els.confetti.appendChild(c);
  }
  setTimeout(() => { els.confetti.innerHTML = ''; }, 6500);
}

function showWin() {
  els.winStats.textContent = `הנחת 14 אבנים ב-${state.attempts} ניסיונות`;
  els.winOverlay.hidden = false;
  launchConfetti();
  sound.win();
  els.winNewGameBtn.focus();
}

/* ---------------- Dragging (Pointer Events: mouse + touch) ---------------- */

function onPointerDown(e) {
  if (state.busy || state.drag) return;
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  e.preventDefault();

  const el = e.currentTarget;
  const rect = el.getBoundingClientRect();
  const ghost = el.cloneNode(true);
  ghost.classList.add('dragging');
  ghost.style.width = rect.width + 'px';
  ghost.style.height = rect.height + 'px';
  ghost.style.left = rect.left + 'px';
  ghost.style.top = rect.top + 'px';
  document.body.appendChild(ghost);
  el.classList.add('picked');

  state.drag = {
    el, ghost,
    pointerId: e.pointerId,
    offsetX: e.clientX - rect.left,
    offsetY: e.clientY - rect.top
  };
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerCancel);
}

function onPointerMove(e) {
  const d = state.drag;
  if (!d || e.pointerId !== d.pointerId) return;
  e.preventDefault();
  d.ghost.style.left = e.clientX - d.offsetX + 'px';
  d.ghost.style.top = e.clientY - d.offsetY + 'px';
  getSlot()?.classList.toggle('hover', isOverSlot(d.ghost, e));
}

function onPointerUp(e) {
  const d = state.drag;
  if (!d || e.pointerId !== d.pointerId) return;
  removeDragListeners();
  const slot = getSlot();
  slot?.classList.remove('hover');

  if (slot && isOverSlot(d.ghost, e)) {
    const tileId = Number(d.el.dataset.id);
    state.attempts++;
    if (tileId === state.placed + 1) placeCorrect(d, slot);
    else rejectWrong(d);
    updateCounters();
  } else {
    returnToStock(d);   // dropped elsewhere: just go back, no penalty
  }
}

function onPointerCancel(e) {
  const d = state.drag;
  if (!d || e.pointerId !== d.pointerId) return;
  removeDragListeners();
  getSlot()?.classList.remove('hover');
  returnToStock(d);
}

function removeDragListeners() {
  window.removeEventListener('pointermove', onPointerMove);
  window.removeEventListener('pointerup', onPointerUp);
  window.removeEventListener('pointercancel', onPointerCancel);
}

// Abort an in-progress drag immediately (used on new game).
function cancelDrag() {
  if (!state.drag) return;
  removeDragListeners();
  state.drag.ghost.remove();
  state.drag = null;
  state.busy = false;
}

function getSlot() {
  return document.getElementById('slot');
}

// True if the pointer or the dragged tile's center is over the slot (with some tolerance).
function isOverSlot(ghost, e) {
  const slot = getSlot();
  if (!slot) return false;
  const s = slot.getBoundingClientRect();
  const g = ghost.getBoundingClientRect();
  const pad = 30;
  const inside = (x, y) => x > s.left - pad && x < s.right + pad && y > s.top - pad && y < s.bottom + pad;
  return inside(e.clientX, e.clientY) || inside(g.left + g.width / 2, g.top + g.height / 2);
}

// Smoothly move the ghost to a target rect, then run a callback.
function moveGhostTo(ghost, rect, cls, done) {
  const gameId = state.gameId;
  ghost.classList.add(cls);
  ghost.style.left = rect.left + 'px';
  ghost.style.top = rect.top + 'px';
  setTimeout(() => {
    if (gameId !== state.gameId) { ghost.remove(); return; }  // a new game started meanwhile
    done();
  }, 360);
}

function placeCorrect(d, slot) {
  state.busy = true;
  const slotRect = slot.getBoundingClientRect();
  moveGhostTo(d.ghost, slotRect, 'snapping', () => {
    d.ghost.remove();
    d.el.remove();
    state.drag = null;

    const tile = state.tiles[Number(d.el.dataset.id)];
    const placedEl = createTileElement(tile, state.colorOffset);
    placedEl.classList.add('snap');
    els.board.insertBefore(placedEl, slot);

    state.placed++;
    updateCounters();
    spawnSparkles(placedEl.getBoundingClientRect());
    sound.correct();

    if (state.placed === EXERCISES_PER_SET) {
      slot.remove();
      showMessage('ניצחת! 🎉', 'good');
      setTimeout(showWin, 700);
    } else {
      showMessage(randomItem(CORRECT_MESSAGES), 'good');
      slot.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
    state.busy = false;
  });
}

function rejectWrong(d) {
  state.busy = true;
  sound.wrong();
  showMessage(randomItem(WRONG_MESSAGES), 'try');
  d.ghost.classList.add('shake');
  const gameId = state.gameId;
  setTimeout(() => {
    if (gameId !== state.gameId) { d.ghost.remove(); return; }
    d.ghost.classList.remove('shake');
    returnToStock(d);
  }, 460);
}

function returnToStock(d) {
  state.busy = true;
  moveGhostTo(d.ghost, d.el.getBoundingClientRect(), 'returning', () => {
    d.ghost.remove();
    d.el.classList.remove('picked');
    state.drag = null;
    state.busy = false;
  });
}

/* ---------------- Sound (Web Audio API) ---------------- */

const sound = (() => {
  let ctx = null;

  function ensureContext() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  // Play a single soft note.
  function tone(freq, start, duration, type = 'sine', volume = 0.2) {
    if (state.muted) return;
    const c = ensureContext();
    if (!c) return;
    const t = c.currentTime + start;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(volume, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(gain).connect(c.destination);
    osc.start(t);
    osc.stop(t + duration + 0.05);
  }

  return {
    unlock: ensureContext,
    correct() {
      tone(523.25, 0, 0.18, 'triangle');
      tone(659.25, 0.1, 0.18, 'triangle');
      tone(783.99, 0.2, 0.3, 'triangle');
    },
    wrong() {
      tone(330, 0, 0.2, 'sine', 0.15);
      tone(262, 0.16, 0.3, 'sine', 0.15);
    },
    win() {
      [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5].forEach((f, i) =>
        tone(f, i * 0.14, i === 5 ? 0.6 : 0.2, 'triangle', 0.22));
    }
  };
})();

function toggleMute() {
  state.muted = !state.muted;
  els.muteBtn.textContent = state.muted ? '🔇' : '🔊';
  els.muteBtn.setAttribute('aria-label', state.muted ? 'הפעל צלילים' : 'השתק צלילים');
}

/* ---------------- Init ---------------- */

function init() {
  Object.assign(els, {
    board: $('board'),
    stock: $('stock'),
    message: $('message'),
    placedCount: $('placed-count'),
    attemptCount: $('attempt-count'),
    progressFill: $('progress-fill'),
    winOverlay: $('win-overlay'),
    winStats: $('win-stats'),
    winNewGameBtn: $('win-new-game-btn'),
    confetti: $('confetti-layer'),
    muteBtn: $('mute-btn')
  });

  state.validSets = getValidSetIndexes();
  if (!state.validSets.length) {
    $('start-btn').disabled = true;
    console.error('No valid sets available – cannot start the game.');
    return;
  }

  $('start-btn').addEventListener('click', () => {
    sound.unlock();
    showScreen('game-screen');
    startNewGame();
  });
  $('new-game-btn').addEventListener('click', startNewGame);
  els.winNewGameBtn.addEventListener('click', startNewGame);
  els.muteBtn.addEventListener('click', toggleMute);
}

document.addEventListener('DOMContentLoaded', init);
