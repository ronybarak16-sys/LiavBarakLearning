// ============================================================
// script.js – English vocabulary trivia for Hebrew-speaking kids
// Depends on words.js (TOPICS, MAIN_TOPICS, WORDS, LOOKALIKES).
// ============================================================
'use strict';

const QUESTIONS_PER_ROUND = 10;
const MAX_WRONG_BEFORE_REVEAL = 3;
const NEXT_QUESTION_DELAY = 1500;

// ------------------------------------------------------------
// Word-bank helpers
// ------------------------------------------------------------
const WORD_MAP = new Map(WORDS.map(w => [w.word, w]));

// word -> Set of words whose picture looks alike
const LOOKALIKE_MAP = (() => {
  const map = new Map();
  LOOKALIKES.forEach(group => group.forEach(a => {
    if (!map.has(a)) map.set(a, new Set());
    group.forEach(b => { if (a !== b) map.get(a).add(b); });
  }));
  return map;
})();

function getWord(word) { return WORD_MAP.get(word); }

function areLookalike(a, b) {
  return LOOKALIKE_MAP.has(a.word) && LOOKALIKE_MAP.get(a.word).has(b.word);
}

// Similar in either direction (a lists b, or b lists a)
function areSimilar(a, b) {
  return a.similar.includes(b.word) || b.similar.includes(a.word);
}

// Strip the emoji variation selector so ☀ and ☀️ count as equal
function normalizeEmoji(e) { return e.replace(/️/g, ''); }

// ------------------------------------------------------------
// Random helpers
// ------------------------------------------------------------
function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function sample(arr, n) { return shuffle(arr).slice(0, n); }

function randomItem(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

// ------------------------------------------------------------
// Round generation (pure logic – also used by selfTest)
// ------------------------------------------------------------

// Words a target may be drawn from
function getTargetPool(topic) {
  return topic === 'mix' ? WORDS.slice() : WORDS.filter(w => w.topic === topic);
}

// Easy mode: same topic (whole bank in mix), different first letter,
// not similar, and not a look-alike picture.
function getEasyCandidates(target, topic) {
  const pool = topic === 'mix' ? WORDS : WORDS.filter(w => w.topic === target.topic);
  return pool.filter(w =>
    w !== target &&
    w.word[0] !== target.word[0] &&
    !areSimilar(target, w) &&
    !areLookalike(target, w));
}

// Challenging mode: similar words usable as distractors
function getUsableSimilar(target) {
  return target.similar
    .map(getWord)
    .filter(w => w && w !== target && !areLookalike(target, w));
}

// Pick n items from candidates, skipping look-alikes of already chosen words
function pickDistinctPictures(candidates, n, chosen) {
  const picked = [];
  for (const w of shuffle(candidates)) {
    if (picked.length >= n) break;
    const all = chosen.concat(picked);
    if (all.includes(w) || all.some(c => areLookalike(c, w))) continue;
    picked.push(w);
  }
  return picked;
}

function pickEasyDistractors(target, topic) {
  const candidates = getEasyCandidates(target, topic);
  let picked = pickDistinctPictures(candidates, 3, [target]);
  // Safety net: if look-alike filtering among distractors was too strict
  if (picked.length < 3) {
    const rest = shuffle(candidates.filter(w => !picked.includes(w)));
    picked = picked.concat(rest.slice(0, 3 - picked.length));
  }
  return picked;
}

function pickHardDistractors(target) {
  const picked = sample(getUsableSimilar(target), 3);
  if (picked.length < 3) {
    // Fill from the target's own topic: same first letter or similar length first
    const pool = WORDS.filter(w =>
      w.topic === target.topic && w !== target &&
      !picked.includes(w) && !areLookalike(target, w));
    const preferred = shuffle(pool.filter(w =>
      w.word[0] === target.word[0] || Math.abs(w.word.length - target.word.length) <= 1));
    const others = shuffle(pool.filter(w => !preferred.includes(w)));
    for (const w of preferred.concat(others)) {
      if (picked.length >= 3) break;
      picked.push(w);
    }
  }
  return picked;
}

function pickDistractors(target, settings) {
  return settings.level === 'easy'
    ? pickEasyDistractors(target, settings.topic)
    : pickHardDistractors(target);
}

// Build a full round: 10 unique targets, each with 4 shuffled options
function buildRound(settings) {
  const targets = sample(getTargetPool(settings.topic), QUESTIONS_PER_ROUND);
  return targets.map(target => ({
    target,
    options: shuffle([target, ...pickDistractors(target, settings)])
  }));
}

// ------------------------------------------------------------
// Self-test (runs on load, prints to console)
// ------------------------------------------------------------
function selfTest(roundsPerCombo = 100) {
  const errors = [];
  const fail = msg => { if (errors.length < 50) errors.push(msg); };

  // --- Word bank integrity ---
  const seenWords = new Set(), seenEmoji = new Set();
  WORDS.forEach(w => {
    ['word', 'emoji', 'he', 'topic'].forEach(f => {
      if (typeof w[f] !== 'string' || !w[f].trim()) fail(`"${w.word}" missing field ${f}`);
    });
    if (!Array.isArray(w.similar)) fail(`"${w.word}" missing similar list`);
    if (w.word !== w.word.toLowerCase()) fail(`"${w.word}" is not lowercase`);
    if (seenWords.has(w.word)) fail(`duplicate word "${w.word}"`);
    seenWords.add(w.word);
    const e = normalizeEmoji(w.emoji);
    if (seenEmoji.has(e)) fail(`duplicate emoji ${w.emoji} ("${w.word}")`);
    seenEmoji.add(e);
    if (!MAIN_TOPICS.includes(w.topic) && w.topic !== 'extra') fail(`"${w.word}" has unknown topic ${w.topic}`);
    (w.similar || []).forEach(s => {
      if (!WORD_MAP.has(s)) fail(`"${w.word}" similar "${s}" is not in the bank`);
      if (s === w.word) fail(`"${w.word}" lists itself as similar`);
    });
  });
  LOOKALIKES.flat().forEach(s => { if (!WORD_MAP.has(s)) fail(`lookalike "${s}" is not in the bank`); });
  MAIN_TOPICS.forEach(t => {
    const n = WORDS.filter(w => w.topic === t).length;
    if (n < 15) fail(`topic ${t} has only ${n} words (need 15)`);
  });

  // --- Simulated rounds for every settings combination ---
  let rounds = 0, questions = 0;
  const directions = ['w2p', 'p2w'], levels = ['easy', 'hard'];
  const topics = MAIN_TOPICS.concat('mix');

  directions.forEach(direction => levels.forEach(level => topics.forEach(topic => {
    const settings = { direction, level, topic };
    const tag = `[${direction}/${level}/${topic}]`;
    for (let r = 0; r < roundsPerCombo; r++) {
      let round;
      try { round = buildRound(settings); } catch (e) { fail(`${tag} threw ${e.message}`); continue; }
      rounds++;
      if (round.length !== QUESTIONS_PER_ROUND) fail(`${tag} round has ${round.length} questions`);
      const targets = round.map(q => q.target.word);
      if (new Set(targets).size !== targets.length) fail(`${tag} repeated word in round`);

      round.forEach(q => {
        questions++;
        const t = q.target, opts = q.options;
        if (topic !== 'mix' && t.topic !== topic) fail(`${tag} target "${t.word}" is from ${t.topic}`);
        if (opts.length !== 4) fail(`${tag} "${t.word}" has ${opts.length} options`);
        if (new Set(opts.map(o => o.word)).size !== opts.length) fail(`${tag} "${t.word}" duplicate options`);
        if (new Set(opts.map(o => normalizeEmoji(o.emoji))).size !== opts.length) fail(`${tag} "${t.word}" duplicate emoji`);
        if (opts.filter(o => o === t).length !== 1) fail(`${tag} "${t.word}" not exactly one correct answer`);
        const ds = opts.filter(o => o !== t);
        ds.forEach(d => {
          if (areLookalike(t, d)) fail(`${tag} "${t.word}" has look-alike distractor "${d.word}"`);
        });
        if (level === 'easy') {
          ds.forEach(d => {
            if (t.similar.includes(d.word) || d.similar.includes(t.word)) fail(`${tag} easy: "${d.word}" is similar to "${t.word}"`);
            if (d.word[0] === t.word[0]) fail(`${tag} easy: "${d.word}" shares first letter with "${t.word}"`);
            const sameScope = topic === 'mix' ? true : d.topic === t.topic;
            if (!sameScope) fail(`${tag} easy: "${d.word}" is from another topic`);
          });
        } else {
          const expected = Math.min(3, getUsableSimilar(t).length);
          const used = ds.filter(d => t.similar.includes(d.word)).length;
          if (used !== expected) fail(`${tag} hard: "${t.word}" used ${used} similar words, expected ${expected}`);
        }
      });
    }
  })));

  const ok = errors.length === 0;
  const summary = `Self-test ${ok ? 'PASSED ✅' : 'FAILED ❌'} – ${WORDS.length} words, ` +
    `${rounds} rounds / ${questions} questions simulated (${roundsPerCombo} per combination, 20 combinations)`;
  if (ok) console.log(summary);
  else { console.error(summary); errors.forEach(e => console.error('  • ' + e)); }
  return { ok, errors, rounds, questions };
}

// Everything below needs a browser page
if (typeof document !== 'undefined') initGame();

function initGame() {

// ------------------------------------------------------------
// State
// ------------------------------------------------------------
const state = {
  settings: { direction: 'w2p', level: 'easy', topic: 'mix', reading: true },
  sfxOn: true,
  round: [],
  index: 0,
  wrongCount: 0,
  results: [],        // { word, firstTry }
  stars: 0,
  locked: false,
  timers: []
};

const $ = sel => document.querySelector(sel);
const $$ = sel => Array.from(document.querySelectorAll(sel));
const ltr = text => `<span class="en" dir="ltr">${text}</span>`;

function later(fn, ms) { state.timers.push(setTimeout(fn, ms)); }
function clearTimers() { state.timers.forEach(clearTimeout); state.timers = []; }

// ------------------------------------------------------------
// Speech (English reading)
// ------------------------------------------------------------
const speech = {
  supported: 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window,
  voice: null,
  voicesLoaded: false
};

function chooseVoice() {
  if (!speech.supported) return;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return;
  speech.voicesLoaded = true;
  const norm = v => v.lang.replace('_', '-').toLowerCase();
  const english = voices.filter(v => norm(v).startsWith('en'));
  speech.voice =
    english.find(v => norm(v) === 'en-us' && v.localService) ||
    english.find(v => norm(v) === 'en-us') ||
    english.find(v => norm(v) === 'en-gb') ||
    english[0] || null;
  updateSpeechUI();
}

function englishVoiceAvailable() {
  // Before voices finish loading we stay optimistic
  return speech.supported && (!!speech.voice || !speech.voicesLoaded);
}

function readingActive() { return state.settings.reading && englishVoiceAvailable(); }

function speak(word) {
  if (!readingActive()) return;
  const synth = window.speechSynthesis;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(word);
  u.lang = speech.voice ? speech.voice.lang : 'en-US';
  if (speech.voice) u.voice = speech.voice;
  u.rate = 0.8;
  synth.speak(u);
}

function stopSpeech() { if (speech.supported) window.speechSynthesis.cancel(); }

// Hide all speaker buttons when reading is off or no English voice exists
function updateSpeechUI() {
  document.body.classList.toggle('speech-off', !readingActive());
  const noVoice = !englishVoiceAvailable();
  const toggle = $('#readingToggle');
  toggle.disabled = noVoice;
  toggle.setAttribute('aria-checked', String(state.settings.reading && !noVoice));
  $('#noVoiceNote').hidden = !noVoice;
}

function initSpeech() {
  if (!speech.supported) { speech.voicesLoaded = true; updateSpeechUI(); return; }
  chooseVoice();
  window.speechSynthesis.addEventListener('voiceschanged', chooseVoice);
  // Some browsers never fire voiceschanged: decide after a short wait
  setTimeout(() => { if (!speech.voicesLoaded) { chooseVoice(); speech.voicesLoaded = true; updateSpeechUI(); } }, 2500);
  updateSpeechUI();
}

// ------------------------------------------------------------
// Sound effects (Web Audio API, no files)
// ------------------------------------------------------------
let audioCtx = null;

function getAudio() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  if (!audioCtx) audioCtx = new AC();
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

function tone(freq, start, dur, type = 'sine', vol = 0.12) {
  const ctx = getAudio();
  if (!ctx) return;
  const t0 = ctx.currentTime + start;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function playCorrect() {
  if (!state.sfxOn) return;
  tone(659, 0, 0.18); tone(880, 0.1, 0.25);
}

function playWrong() {
  if (!state.sfxOn) return;
  tone(330, 0, 0.18, 'triangle', 0.08); tone(262, 0.12, 0.25, 'triangle', 0.08);
}

function playFinish() {
  if (!state.sfxOn) return;
  [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.12, 0.3, 'sine', 0.1));
}

// ------------------------------------------------------------
// Screens
// ------------------------------------------------------------
function showScreen(id) {
  $$('.screen').forEach(s => s.classList.toggle('active', s.id === id));
}

// ------------------------------------------------------------
// Settings screen
// ------------------------------------------------------------
function renderTopicCards() {
  const wrap = $('#topicOptions');
  wrap.innerHTML = Object.entries(TOPICS).map(([key, t]) =>
    `<button type="button" class="choice topic-choice" data-group="topic" data-value="${key}">
       <span class="choice-emoji">${t.emoji}</span><span class="choice-label">${t.label}</span>
     </button>`).join('');
}

function syncSettingsUI() {
  $$('.choice').forEach(btn => {
    const on = state.settings[btn.dataset.group] === btn.dataset.value;
    btn.classList.toggle('selected', on);
    btn.setAttribute('aria-pressed', String(on));
  });
  updateSpeechUI();
}

function bindSettings() {
  $('#settingsScreen').addEventListener('click', e => {
    const choice = e.target.closest('.choice');
    if (!choice) return;
    state.settings[choice.dataset.group] = choice.dataset.value;
    syncSettingsUI();
  });
  $('#readingToggle').addEventListener('click', () => {
    state.settings.reading = !state.settings.reading;
    syncSettingsUI();
  });
  $('#startBtn').addEventListener('click', startGame);
}

// ------------------------------------------------------------
// Game flow
// ------------------------------------------------------------
function startGame() {
  getAudio();               // unlock audio on this user click
  clearTimers();
  stopSpeech();
  state.round = buildRound(state.settings);
  state.index = 0;
  state.results = [];
  state.stars = 0;
  updateSpeechUI();
  showScreen('gameScreen');
  renderQuestion();
}

function goToSettings() {
  clearTimers();
  stopSpeech();
  $('#confetti').innerHTML = '';
  syncSettingsUI();
  showScreen('settingsScreen');
}

function currentQuestion() { return state.round[state.index]; }

function renderQuestion() {
  const q = currentQuestion();
  const isW2P = state.settings.direction === 'w2p';
  state.wrongCount = 0;
  state.locked = false;

  // Progress + stars
  $('#progressText').innerHTML =
    `שאלה <span dir="ltr">${state.index + 1}</span> מתוך <span dir="ltr">${QUESTIONS_PER_ROUND}</span>`;
  $('#progressFill').style.width = `${(state.index / QUESTIONS_PER_ROUND) * 100}%`;
  $('#starCount').textContent = state.stars;

  // Task card
  $('#instruction').textContent = isW2P ? 'איזו תמונה מתאימה למילה?' : 'איזו מילה מתאימה לתמונה?';
  $('#taskContent').innerHTML = isW2P
    ? `<div class="task-word-row">
         <span class="task-word en" dir="ltr">${q.target.word}</span>
         <button type="button" class="speak-btn task-speak" aria-label="השמע את המילה">🔊</button>
       </div>`
    : `<div class="task-emoji" role="img" aria-label="תמונה">${q.target.emoji}</div>`;

  // Options (2×2)
  const grid = $('#options');
  grid.className = `options ${isW2P ? 'pictures' : 'words'}`;
  grid.innerHTML = q.options.map((o, i) =>
    `<div class="option c${i}" role="button" tabindex="0" data-word="${o.word}"
          aria-label="${isW2P ? 'תמונה ' + (i + 1) : o.word}">
       ${isW2P
         ? `<span class="opt-emoji">${o.emoji}</span>`
         : `<span class="opt-word en" dir="ltr">${o.word}</span>
            <button type="button" class="speak-btn speak-mini" data-say="${o.word}" aria-label="השמע ${o.word}">🔊</button>`}
     </div>`).join('');

  setFeedback('', '');

  // Fade/slide the new question in
  const body = $('#gameBody');
  body.classList.remove('q-out', 'q-in');
  void body.offsetWidth;
  body.classList.add('q-in');

  if (isW2P) later(() => speak(q.target.word), 350);
}

function setFeedback(html, kind) {
  const fb = $('#feedback');
  fb.className = `feedback ${kind}`;
  fb.innerHTML = html ? `<span class="fb-text">${html}</span>` : '';
  if (html) { void fb.offsetWidth; fb.classList.add('show'); }
}

function correctMessage(t) {
  const praise = randomItem(['מעולה!', 'כל הכבוד!', 'נהדר!', 'איזה יופי!', 'צדקת!']);
  return `${praise} ${ltr(t.word)} זה ${t.he} ${t.emoji}`;
}

function wrongMessage(chosen, reveal) {
  const isW2P = state.settings.direction === 'w2p';
  let msg = isW2P
    ? `בחרת ${chosen.emoji} – זה ${ltr(chosen.word)} (${chosen.he}).`
    : `המילה ${ltr(chosen.word)} פירושה ${chosen.he} ${chosen.emoji}.`;
  if (reveal) msg += ' 💡 התשובה הנכונה מסומנת – לחץ עליה!';
  else if (isW2P) msg += readingActive() ? ' הקשב שוב למילה ונסה שוב 👂' : ' קרא שוב את המילה ונסה שוב 👀';
  else msg += ' נסה שוב!';
  return msg;
}

function handleOptionClick(optionEl) {
  if (state.locked || optionEl.classList.contains('tried')) return;
  const q = currentQuestion();
  const chosen = getWord(optionEl.dataset.word);

  if (chosen === q.target) {
    // ---- Correct ----
    state.locked = true;
    const firstTry = state.wrongCount === 0;
    state.results.push({ word: q.target, firstTry });
    if (firstTry) state.stars++;
    $('#starCount').textContent = state.stars;
    $('#progressFill').style.width = `${((state.index + 1) / QUESTIONS_PER_ROUND) * 100}%`;
    optionEl.classList.remove('reveal');
    optionEl.classList.add('correct');
    $$('.option').forEach(o => o.setAttribute('aria-disabled', 'true'));
    playCorrect();
    speak(q.target.word);
    setFeedback(correctMessage(q.target), 'good');
    later(nextQuestion, NEXT_QUESTION_DELAY);
    return;
  }

  // ---- Wrong ----
  state.wrongCount++;
  playWrong();
  optionEl.classList.remove('wrong');
  void optionEl.offsetWidth;
  optionEl.classList.add('wrong', 'tried');
  optionEl.setAttribute('aria-disabled', 'true');

  const reveal = state.wrongCount >= MAX_WRONG_BEFORE_REVEAL;
  setFeedback(wrongMessage(chosen, reveal), 'try');

  if (reveal) {
    const right = $$('.option').find(o => o.dataset.word === q.target.word);
    if (right) right.classList.add('reveal');
  } else if (state.settings.direction === 'w2p') {
    const btn = $('.task-speak');
    if (btn) { btn.classList.remove('pulse'); void btn.offsetWidth; btn.classList.add('pulse'); }
  }
}

function nextQuestion() {
  state.index++;
  if (state.index >= QUESTIONS_PER_ROUND) { showSummary(); return; }
  $('#gameBody').classList.add('q-out');
  later(renderQuestion, 280);
}

// ------------------------------------------------------------
// Summary screen
// ------------------------------------------------------------
function getTier(score) {
  if (score >= 9) return { stars: '⭐⭐⭐', text: 'אלוף המילים! 🏆', confetti: true };
  if (score >= 6) return { stars: '⭐⭐', text: 'מצוין! אוצר המילים שלך גדל!' };
  if (score >= 3) return { stars: '⭐', text: 'יפה מאוד! עוד קצת תרגול ויהיה מושלם!' };
  return { stars: '💪', text: 'כל הכבוד שסיימת! נתרגל שוב ונשתפר!' };
}

function showSummary() {
  const score = state.results.filter(r => r.firstTry).length;
  const tier = getTier(score);
  $('#sumStars').textContent = tier.stars;
  $('#sumTitle').textContent = tier.text;
  $('#sumScore').innerHTML =
    `ענית נכון בניסיון הראשון על <span dir="ltr">${score}</span> מתוך <span dir="ltr">${QUESTIONS_PER_ROUND}</span>`;
  $('#sumList').innerHTML = state.results.map(r => `
    <li class="sum-row">
      <span class="sum-emoji">${r.word.emoji}</span>
      <span class="sum-word en" dir="ltr">${r.word.word}</span>
      <span class="sum-he">${r.word.he}</span>
      <button type="button" class="speak-btn sum-speak" data-say="${r.word.word}" aria-label="השמע ${r.word.word}">🔊</button>
      <span class="mark ${r.firstTry ? 'ok' : 'retry'}" title="${r.firstTry ? 'נכון בניסיון הראשון' : 'היה צריך עוד ניסיון'}">${r.firstTry ? '✓' : '↻'}</span>
    </li>`).join('');
  showScreen('summaryScreen');
  playFinish();
  if (tier.confetti) launchConfetti();
}

function launchConfetti() {
  const box = $('#confetti');
  box.innerHTML = '';
  const colors = ['#ffadad', '#ffd6a5', '#fdffb6', '#caffbf', '#9bf6ff', '#a0c4ff', '#bdb2ff', '#ffc6ff'];
  for (let i = 0; i < 70; i++) {
    const p = document.createElement('i');
    p.style.left = Math.random() * 100 + 'vw';
    p.style.background = randomItem(colors);
    p.style.animationDelay = Math.random() * 1.5 + 's';
    p.style.animationDuration = 3 + Math.random() * 2.5 + 's';
    p.style.setProperty('--spin', (Math.random() > 0.5 ? 1 : -1) * (360 + Math.random() * 540) + 'deg');
    box.appendChild(p);
  }
  later(() => { box.innerHTML = ''; }, 7500);
}

// ------------------------------------------------------------
// Global event wiring
// ------------------------------------------------------------
function bindGame() {
  const grid = $('#options');

  grid.addEventListener('click', e => {
    const say = e.target.closest('.speak-mini');
    if (say) { e.stopPropagation(); speak(say.dataset.say); return; }   // only reads, never answers
    const opt = e.target.closest('.option');
    if (opt) handleOptionClick(opt);
  });

  grid.addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('option')) {
      e.preventDefault();
      handleOptionClick(e.target);
    }
  });

  $('#taskContent').addEventListener('click', e => {
    if (e.target.closest('.task-speak')) speak(currentQuestion().target.word);
  });

  $('#sumList').addEventListener('click', e => {
    const say = e.target.closest('.sum-speak');
    if (say) speak(say.dataset.say);
  });

  $$('.btn-new-game').forEach(b => b.addEventListener('click', startGame));
  $$('.btn-settings').forEach(b => b.addEventListener('click', goToSettings));

  $('#muteBtn').addEventListener('click', () => {
    state.sfxOn = !state.sfxOn;
    const btn = $('#muteBtn');
    btn.textContent = state.sfxOn ? '🔊' : '🔇';
    btn.setAttribute('aria-label', state.sfxOn ? 'השתק צלילים' : 'הפעל צלילים');
    btn.setAttribute('aria-pressed', String(!state.sfxOn));
  });
}

// ------------------------------------------------------------
// Boot
// ------------------------------------------------------------
renderTopicCards();
bindSettings();
bindGame();
initSpeech();
syncSettingsUI();
showScreen('settingsScreen');
selfTest(100);

// Small hook for automated layout checks (no effect on gameplay)
window.__trivia = { state, startGame, showSummary, renderQuestion };
}
