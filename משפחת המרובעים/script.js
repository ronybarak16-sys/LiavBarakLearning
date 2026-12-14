/* =========================================================
   משפחת המרובעים – לוגיקת המשחק
   הכול נגזר מ-shapes.js (טבלת התכונות היא מקור האמת).
   ========================================================= */

const QUESTIONS_PER_ROUND = 10;
const MAX_DIAGONAL_QUESTIONS = 2; // תכונות האלכסונים – עד כ-20% מהשאלות

/* =================== כלים כלליים =================== */

const SHAPE_IDS = SHAPE_TYPES.map((t) => t.id);
const TYPE = Object.fromEntries(SHAPE_TYPES.map((t) => [t.id, t]));
const NON_DIAGONAL_PROPS = PROPERTY_IDS.filter((p) => !DIAGONAL_PROPS.includes(p));

function shuffle(list) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function pick(list) {
  return list[Math.floor(Math.random() * list.length)];
}
function randInt(min, max) {
  return min + Math.floor(Math.random() * (max - min + 1));
}

/* האם לסוג הצורה יש את התכונה – לפי הטבלה בלבד */
function has(shape, prop) {
  return PROPERTY_TABLE[shape][prop];
}
function isDiag(prop) {
  return DIAGONAL_PROPS.includes(prop);
}

/* =================== גיאומטריה (לבדיקה העצמית ולשרטוט) =================== */

const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
const mul = (a, k) => [a[0] * k, a[1] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
const cross = (a, b) => a[0] * b[1] - a[1] * b[0];
const len = (a) => Math.hypot(a[0], a[1]);
const unit = (a) => mul(a, 1 / len(a));
const perp = (a) => [-a[1], a[0]];

/* זווית בין שני וקטורים במעלות (0–180) */
function angleDeg(u, v) {
  const c = Math.max(-1, Math.min(1, dot(u, v) / (len(u) * len(v))));
  return (Math.acos(c) * 180) / Math.PI;
}
/* זווית בין שני ישרים (0–90): 0 = מקבילים, 90 = מאונכים */
function lineAngle(u, v) {
  const a = angleDeg(u, v);
  return Math.min(a, 180 - a);
}

/* סבולות: "שווה" צריך להיות כמעט מדויק, ו"לא שווה" צריך להיות ברור לעין */
const TOL = { lenEq: 0.01, lenClear: 0.08, angEq: 1, angClear: 10, parEq: 1, parClear: 8 };

/* 1 = כן, 0 = בבירור לא, -1 = לא ברור (נראה "כמעט") */
function cmpLen(a, b) {
  const r = Math.abs(a - b) / Math.max(a, b);
  return r <= TOL.lenEq ? 1 : r >= TOL.lenClear ? 0 : -1;
}
function cmpRight(deg) {
  const d = Math.abs(deg - 90);
  return d <= TOL.angEq ? 1 : d >= TOL.angClear ? 0 : -1;
}
function cmpParallel(lineDeg) {
  return lineDeg <= TOL.parEq ? 1 : lineDeg >= TOL.parClear ? 0 : -1;
}

/* מחשב את כל התכונות מתוך קואורדינטות הקודקודים */
function geometryProps(p) {
  const side = (i) => sub(p[(i + 1) % 4], p[i]);
  const L = [0, 1, 2, 3].map((i) => len(side(i)));
  const angles = [0, 1, 2, 3].map((i) => angleDeg(sub(p[(i + 3) % 4], p[i]), sub(p[(i + 1) % 4], p[i])));
  const d1 = sub(p[2], p[0]);
  const d2 = sub(p[3], p[1]);
  const unclear = [];

  // שוויון בין כל זוג צלעות
  const eq = {};
  for (let i = 0; i < 4; i++) {
    for (let j = i + 1; j < 4; j++) {
      const c = cmpLen(L[i], L[j]);
      if (c < 0) unclear.push(`צלעות ${i},${j} כמעט שוות (${L[i].toFixed(1)} / ${L[j].toFixed(1)})`);
      eq[i + "," + j] = eq[j + "," + i] = c === 1;
    }
  }
  const right = angles.map((a, i) => {
    const c = cmpRight(a);
    if (c < 0) unclear.push(`זווית ${i} כמעט ישרה (${a.toFixed(1)}°)`);
    return c === 1;
  });
  const parallel = [[0, 2], [1, 3]].map(([i, j]) => {
    const la = lineAngle(side(i), side(j));
    const c = cmpParallel(la);
    if (c < 0) unclear.push(`צלעות ${i},${j} כמעט מקבילות (${la.toFixed(1)}°)`);
    return c === 1;
  });
  const diagEqC = cmpLen(len(d1), len(d2));
  if (diagEqC < 0) unclear.push("אלכסונים כמעט שווים");
  const diagPerpC = cmpRight(lineAngle(d1, d2));
  if (diagPerpC < 0) unclear.push("אלכסונים כמעט מאונכים");

  // קמירות: כל המכפלות הווקטוריות באותו סימן
  const turns = [0, 1, 2, 3].map((i) => cross(side(i), side((i + 1) % 4)));
  const convex = turns.every((t) => t > 0) || turns.every((t) => t < 0);

  const allEq = eq["0,1"] && eq["1,2"] && eq["2,3"];
  const anyRight = right.some(Boolean);
  const props = {
    A: allEq,
    B: eq["0,2"] && eq["1,3"],
    C: right.every(Boolean),
    D: anyRight,
    E: parallel[0] && parallel[1],
    F: parallel[0] !== parallel[1],
    G: diagPerpC === 1,
    H: diagEqC === 1,
    I: (eq["0,1"] && eq["2,3"]) || (eq["1,2"] && eq["3,0"]),
    J: !anyRight,
    K: !parallel[0] && !parallel[1],
  };
  return { props, unclear, convex, eq, right, parallel, L };
}

/* הסימונים שהשרטוט "צריך" לפי הגיאומטריה */
function expectedMarks(g) {
  // קבוצות של צלעות שוות (לפחות 2)
  const groups = [];
  const seen = new Set();
  for (let i = 0; i < 4; i++) {
    if (seen.has(i)) continue;
    const grp = [i];
    for (let j = i + 1; j < 4; j++) if (g.eq[i + "," + j]) grp.push(j);
    grp.forEach((k) => seen.add(k));
    if (grp.length > 1) groups.push(grp.join(""));
  }
  return {
    ticks: groups.sort(),
    right: g.right.map((r, i) => (r ? i : -1)).filter((i) => i >= 0),
    par: [[0, 2], [1, 3]].filter((_, k) => g.parallel[k]).map((pr) => pr.join("")),
  };
}

/* =================== מיקום ושרטוט ב-SVG =================== */

const VB = 200;  // viewBox 0 0 200 200
const PAD = 24;  // שוליים לסימונים
const placedCache = {};

/* מסובב סביב המרכז ומתאים את הצורה לתוך ה-viewBox */
function placeVersion(v) {
  const r = (v.rot * Math.PI) / 180;
  const c = Math.cos(r), s = Math.sin(r);
  const cx = v.pts.reduce((t, q) => t + q[0], 0) / 4;
  const cy = v.pts.reduce((t, q) => t + q[1], 0) / 4;
  const rot = v.pts.map(([x, y]) => [(x - cx) * c - (y - cy) * s, (x - cx) * s + (y - cy) * c]);
  const xs = rot.map((q) => q[0]), ys = rot.map((q) => q[1]);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const scale = Math.min((VB - 2 * PAD) / (maxX - minX), (VB - 2 * PAD) / (maxY - minY)) * v.size;
  const mx = (minX + maxX) / 2, my = (minY + maxY) / 2;
  return rot.map(([x, y]) => [VB / 2 + (x - mx) * scale, VB / 2 + (y - my) * scale]);
}
function placed(type, vi) {
  const key = type + vi;
  if (!placedCache[key]) placedCache[key] = placeVersion(SHAPE_VERSIONS[type][vi]);
  return placedCache[key];
}
function randomVersion(type) {
  return randInt(0, SHAPE_VERSIONS[type].length - 1);
}

const fmt = (q) => q[0].toFixed(1) + "," + q[1].toFixed(1);
const seg = (a, b) => `M${fmt(a)}L${fmt(b)}`;

/* קווים קטנים על צלע (צלעות שוות) */
function tickPath(a, b, n, shift) {
  const u = unit(sub(b, a));
  const nrm = perp(u);
  const center = add(mul(add(a, b), 0.5), mul(u, shift));
  let d = "";
  for (let j = 0; j < n; j++) {
    const c = add(center, mul(u, (j - (n - 1) / 2) * 5));
    d += seg(add(c, mul(nrm, 7)), add(c, mul(nrm, -7)));
  }
  return d;
}
/* חץ קטן על צלע (צלעות מקבילות) */
function arrowPath(center, dir, n) {
  const nrm = perp(dir);
  let d = "";
  for (let j = 0; j < n; j++) {
    const tip = add(center, mul(dir, j * 6 - (n - 1) * 3 + 4));
    const back = add(tip, mul(dir, -7));
    d += `M${fmt(add(back, mul(nrm, 5.5)))}L${fmt(tip)}L${fmt(add(back, mul(nrm, -5.5)))}`;
  }
  return d;
}
/* ריבוע קטן בזווית ישרה */
function rightPath(p, k) {
  const v = p[k];
  const a = unit(sub(p[(k + 1) % 4], v));
  const b = unit(sub(p[(k + 3) % 4], v));
  const s = 13;
  return `M${fmt(add(v, mul(a, s)))}L${fmt(add(add(v, mul(a, s)), mul(b, s)))}L${fmt(add(v, mul(b, s)))}`;
}
/* אלכסונים מקווקווים (וריבוע קטן במפגש אם הם מאונכים) */
function diagonalsSvg(p, stroke) {
  let out = `<path class="diag" d="${seg(p[0], p[2])}${seg(p[1], p[3])}" stroke="${stroke}"/>`;
  const d1 = sub(p[2], p[0]), d2 = sub(p[3], p[1]);
  if (cmpRight(lineAngle(d1, d2)) === 1) {
    // נקודת המפגש
    const t = cross(sub(p[1], p[0]), d2) / cross(d1, d2);
    const x = add(p[0], mul(d1, t));
    const a = mul(unit(d1), 9), b = mul(unit(d2), 9);
    out += `<path class="mark" d="M${fmt(add(x, a))}L${fmt(add(add(x, a), b))}L${fmt(add(x, b))}" stroke="${stroke}"/>`;
  }
  return out;
}

/* מחזיר מחרוזת SVG של צורה עם כל הסימונים */
function shapeSvg(type, vi, opts = {}) {
  const t = TYPE[type];
  const v = SHAPE_VERSIONS[type][vi];
  const p = placed(type, vi);
  const m = v.marks;

  // כיוון החיצים לכל צלע מקבילה (אותו כיוון בשתי הצלעות של הזוג)
  const arrowInfo = {};
  for (const [n, [i, j]] of m.par) {
    const di = unit(sub(p[(i + 1) % 4], p[i]));
    let dj = unit(sub(p[(j + 1) % 4], p[j]));
    if (dot(di, dj) < 0) dj = mul(dj, -1);
    arrowInfo[i] = { n, dir: di };
    arrowInfo[j] = { n, dir: dj };
  }

  let marks = "";
  for (const [i, info] of Object.entries(arrowInfo)) {
    const a = p[i], b = p[(+i + 1) % 4];
    const hasTick = m.ticks.some(([, sides]) => sides.includes(+i));
    const mid = mul(add(a, b), 0.5);
    marks += arrowPath(hasTick ? add(mid, mul(info.dir, 11)) : mid, info.dir, info.n);
  }
  for (const [n, sides] of m.ticks) {
    for (const i of sides) {
      const a = p[i], b = p[(i + 1) % 4];
      let shift = 0;
      if (arrowInfo[i]) shift = dot(unit(sub(b, a)), arrowInfo[i].dir) > 0 ? -11 : 11;
      marks += tickPath(a, b, n, shift);
    }
  }
  for (const k of m.right) marks += rightPath(p, k);

  const points = p.map(fmt).join(" ");
  const perimeter = p.reduce((sum, q, i) => sum + len(sub(p[(i + 1) % 4], q)), 0) + 1;
  const label = opts.hideName ? "צורה" : t.name;
  return (
    `<svg class="shape-svg" viewBox="0 0 ${VB} ${VB}" role="img" aria-label="${label}">` +
    `<polygon class="shape-poly" style="--len:${perimeter.toFixed(1)}" points="${points}" fill="${t.fill}" stroke="${t.stroke}"/>` +
    (opts.diagonals ? diagonalsSvg(p, t.stroke) : "") +
    `<path class="mark" d="${marks}" stroke="${t.stroke}"/>` +
    `</svg>`
  );
}

/* =================== ניסוחים בעברית =================== */

const nameOf = (id) => TYPE[id].name;
const toOf = (id) => TYPE[id].to;
const isWord = (id) => (TYPE[id].gender === "f" ? "היא" : "הוא");
const thisWord = (id) => (TYPE[id].gender === "f" ? "זו" : "זה");

/* "א, ב וג" */
function joinHe(items) {
  if (items.length === 1) return items[0];
  return items.slice(0, -1).join(", ") + " ו" + items[items.length - 1];
}

/* משפט שמתאר שלצורה אין את התכונה – בניסוח הכי מדויק לפי הטבלה */
function lacksText(shape, p) {
  const h = (q) => has(shape, q);
  switch (p) {
    case "C": return h("J") ? PROPERTIES.J.has : "לא כל הזוויות ישרות";
    case "D": return PROPERTIES.J.has;
    case "J": return h("C") ? "כל הזוויות ישרות" : "יש זווית ישרה";
    case "E": return h("F") ? "יש רק זוג אחד של צלעות מקבילות" : PROPERTIES.K.has;
    case "F": return h("E") ? "יש שני זוגות של צלעות מקבילות, ולא רק זוג אחד" : PROPERTIES.K.has;
    case "K": return h("E") ? PROPERTIES.E.has : "יש זוג אחד של צלעות מקבילות";
    default: return PROPERTIES[p].hasNot;
  }
}

/* הערה קטנה שמפנה לסימון בשרטוט (לפי התכונה) */
const SIDES_NOTE = " (רואים את הקווים הקטנים על הצלעות)";
const ANGLES_NOTE = " (רואים את הריבועים הקטנים בפינות)";
const ARROWS_NOTE = " (רואים את החיצים על הצלעות)";
const MARK_NOTE = {
  A: SIDES_NOTE, B: SIDES_NOTE, I: SIDES_NOTE,
  C: ANGLES_NOTE, D: ANGLES_NOTE, J: " (אין אף ריבוע קטן בפינות)",
  E: ARROWS_NOTE, F: ARROWS_NOTE, K: " (אין חיצים על הצלעות)",
  G: "", H: "",
};
/* תכונות "חיוביות" – רק אחריהן מתאים להוסיף "אבל..." */
const POSITIVE_PROPS = ["A", "B", "C", "D", "I"];

/* =================== משחק 1: בלש המרובעים =================== */

function comboKey(target, clues) {
  return target + ":" + clues.slice().sort().join("");
}
function matchesAll(shape, clues) {
  return clues.every((c) => has(shape, c));
}
function failingTypes(clues) {
  return SHAPE_IDS.filter((s) => !matchesAll(s, clues));
}
/* רמז מיותר = רמז שנובע מרמז אחר באותה קבוצה */
function isRedundant(clues) {
  return clues.some((a) => clues.some((b) => a !== b && (IMPLIES[a] || []).includes(b)));
}
function isValidCombo(target, clues) {
  return (
    clues.length >= 2 && clues.length <= 3 &&
    new Set(clues).size === clues.length &&
    matchesAll(target, clues) &&
    !isRedundant(clues) &&
    clues.filter(isDiag).length <= 1 &&
    failingTypes(clues).length >= 3
  );
}

/* כל הצירופים התקינים שאפשר לייצר מהטבלה */
function generateAllCombos() {
  const list = [];
  for (const t of SHAPE_IDS) {
    const ps = PROPERTY_IDS.filter((p) => has(t, p));
    for (let a = 0; a < ps.length; a++) {
      for (let b = a + 1; b < ps.length; b++) {
        if (isValidCombo(t, [ps[a], ps[b]])) list.push({ target: t, clues: [ps[a], ps[b]] });
        for (let c = b + 1; c < ps.length; c++) {
          if (isValidCombo(t, [ps[a], ps[b], ps[c]])) list.push({ target: t, clues: [ps[a], ps[b], ps[c]] });
        }
      }
    }
  }
  return list;
}
const ALL_COMBOS = generateAllCombos();

/* כמה תכונות משותפות לשתי צורות (לבחירת מסיחים "קרובים") */
function similarity(a, b) {
  return PROPERTY_IDS.filter((p) => has(a, p) === has(b, p)).length;
}

/* 3 מסיחים – כל אחד נכשל ברמז אחד לפחות; עדיפות למי שמתאים לחלק מהרמזים */
function pickDistractors(target, clues) {
  const cands = failingTypes(clues).map((s) => ({
    s,
    w: clues.filter((c) => has(s, c)).length * 3 + similarity(target, s) / 2 + Math.random() * 2.5,
  }));
  cands.sort((a, b) => b.w - a.w);
  const chosen = cands.slice(0, 2).map((c) => c.s);
  const rest = shuffle(cands.slice(2).map((c) => c.s));
  chosen.push(rest[0]);
  return chosen;
}

function makeQuestion1(combo) {
  const clues = combo.fromBank ? combo.clues.slice() : shuffle(combo.clues).sort((a, b) => isDiag(a) - isDiag(b));
  const shapes = shuffle([combo.target, ...pickDistractors(combo.target, clues)]);
  return {
    key: comboKey(combo.target, clues),
    target: combo.target,
    clues,
    shapes,
    versions: shapes.map(randomVersion),
  };
}

/* תנאי משותף: אותה צורת מטרה לא יותר מפעמיים ברצף */
function breaksStreak(round, target) {
  const n = round.length;
  return n >= 2 && round[n - 1].target === target && round[n - 2].target === target;
}

function buildRound1() {
  const bank = GAME1_BANK.map((c) => ({ ...c, fromBank: true }));
  for (let attempt = 0; attempt < 500; attempt++) {
    const round = [];
    const used = new Set();
    const perTarget = {};
    let diag = 0;
    for (let i = 0; i < QUESTIONS_PER_ROUND; i++) {
      const ok = (c) =>
        !used.has(comboKey(c.target, c.clues)) &&
        (diag < MAX_DIAGONAL_QUESTIONS || !c.clues.some(isDiag)) &&
        !breaksStreak(round, c.target) &&
        (perTarget[c.target] || 0) < 2;
      const first = Math.random() < 0.6 ? bank : ALL_COMBOS;
      let options = first.filter(ok);
      if (!options.length) options = (first === bank ? ALL_COMBOS : bank).filter(ok);
      if (!options.length) break;
      const q = makeQuestion1(pick(options));
      round.push(q);
      used.add(q.key);
      perTarget[q.target] = (perTarget[q.target] || 0) + 1;
      if (q.clues.some(isDiag)) diag++;
    }
    if (round.length === QUESTIONS_PER_ROUND) return round;
  }
  throw new Error("buildRound1 failed");
}

function correctText1(q) {
  return `נכון! ${toOf(q.target)} ${joinHe(q.clues.map((c) => PROPERTIES[c].has))} 🎉`;
}
function wrongText1(q, shape) {
  const c = q.clues.find((x) => !has(shape, x));
  return `${toOf(shape)} ${lacksText(shape, c)} – אבל הרמז אומר: ״${PROPERTIES[c].text}״ 🔍`;
}

/* =================== משחק 2: מרובעים בתכונה =================== */

function makeQuestion2(prop) {
  const match = shuffle(SHAPE_IDS.filter((s) => has(s, prop)));
  const other = shuffle(SHAPE_IDS.filter((s) => !has(s, prop)));
  const lo = Math.max(1, 6 - other.length);
  const hi = Math.min(5, match.length);
  const k = randInt(lo, hi);
  const shapes = shuffle([...match.slice(0, k), ...other.slice(0, 6 - k)]);
  return { key: prop, prop, shapes, versions: shapes.map(randomVersion) };
}

function buildRound2() {
  const d = randInt(1, MAX_DIAGONAL_QUESTIONS);
  const props = shuffle([
    ...shuffle(NON_DIAGONAL_PROPS).slice(0, QUESTIONS_PER_ROUND - d),
    ...shuffle(DIAGONAL_PROPS).slice(0, d),
  ]);
  return props.map(makeQuestion2);
}

function matchingOf(q) {
  return q.shapes.filter((s) => has(s, q.prop));
}
function correctText2(q) {
  return `מצוין! ${joinHe(matchingOf(q).map(toOf))} ${PROPERTIES[q.prop].has} 🎉`;
}
function revealText2(q) {
  return `הנה התשובה: ${joinHe(matchingOf(q).map(toOf))} ${PROPERTIES[q.prop].has} 💡`;
}

/* =================== משחק 3: נכון או לא נכון =================== */

const PREF_ORDER = ["A", "C", "E", "F", "I", "K", "B", "D", "J", "G", "H"];

/* X הוא גם Y (לפי ההגדרות המכילות) */
function isA(x, y) {
  if (x === y) return true;
  if (!FAMILY_DEFS[y] || !FAMILY_DEFS[x]) return false;
  return FAMILY_DEFS[y].every((p) => has(x, p));
}

function truth3(st) {
  switch (st.kind) {
    case "drawn":
    case "type":
      return has(st.shape, st.prop);
    case "identity":
      return FAMILY_DEFS[st.claim] && FAMILY_DEFS[st.shape] ? isA(st.shape, st.claim) : st.shape === st.claim;
    case "family":
      return isA(st.shape, st.claim);
  }
  return null;
}

/* ההסבר שמופיע אחרי התשובה – נבנה מהטבלה */
function explain3(st) {
  const truth = truth3(st);
  const head = truth ? "נכון" : "לא נכון";
  const S = st.shape;

  if (st.kind === "drawn" || st.kind === "type") {
    const P = st.prop;
    const topic = PROPERTIES[P].topic;
    if (truth) return `${head} – ${toOf(S)} ${PROPERTIES[P].has}${st.kind === "drawn" ? MARK_NOTE[P] : ""}`;
    let s = `${head} – ${toOf(S)} ${lacksText(S, P)}`;
    const contrast = topic === "sides" ? "C" : topic === "angles" ? "A" : null;
    if (contrast && POSITIVE_PROPS.includes(P) && has(S, contrast)) s += `, אבל ${PROPERTIES[contrast].has}`;
    return s;
  }

  if (st.kind === "identity") {
    const C = st.claim;
    if (truth) {
      return `${head} – ${thisWord(S)} ${nameOf(S)}: ${toOf(S)} ${joinHe(KEY_PROPS[S].map((p) => PROPERTIES[p].has))}`;
    }
    const P = PREF_ORDER.find((p) => has(C, p) && !has(S, p));
    return `${head} – ${thisWord(S)} ${nameOf(S)} ולא ${nameOf(C)}: ${toOf(C)} ${PROPERTIES[P].has}, אבל ${toOf(S)} ${lacksText(S, P)}`;
  }

  // family
  const Y = st.claim;
  if (truth) {
    return `${head} – ${toOf(S)} ${joinHe(FAMILY_DEFS[Y].map((p) => PROPERTIES[p].has))}, ולכן ${isWord(S)} גם ${nameOf(Y)}`;
  }
  const P = FAMILY_DEFS[Y].find((p) => !has(S, p));
  let s = `${head} – ${toOf(Y)} ${PROPERTIES[P].has}, אבל ${toOf(S)} ${lacksText(S, P)}`;
  if (isA(Y, S)) s += `. ההפך נכון: כל ${nameOf(Y)} ${isWord(Y)} ${nameOf(S)}`;
  return s;
}

function statementDiag(st) {
  return !!st.prop && isDiag(st.prop);
}

function buildRound3() {
  for (let attempt = 0; attempt < 2000; attempt++) {
    const pool = shuffle(GAME3_STATEMENTS);
    const round = [];
    let diag = 0, family = 0;
    for (const st of pool) {
      if (round.length === QUESTIONS_PER_ROUND) break;
      if (statementDiag(st) && diag >= MAX_DIAGONAL_QUESTIONS) continue;
      if (st.kind === "family" && family >= 3) continue;
      if (breaksStreak(round, st.shape)) continue;
      round.push({
        key: st.id,
        target: st.shape,
        st,
        version: st.version != null ? st.version : randomVersion(st.shape),
      });
      if (statementDiag(st)) diag++;
      if (st.kind === "family") family++;
    }
    const trues = round.filter((q) => truth3(q.st)).length;
    if (round.length === QUESTIONS_PER_ROUND && trues >= 4 && trues <= 6 && family >= 1) return round;
  }
  throw new Error("buildRound3 failed");
}

/* =================== הגדרות שלושת המשחקים =================== */

const GAMES = {
  1: { title: "בלש המרובעים 🔍", build: buildRound1 },
  2: { title: "מרובעים בתכונה ✅", build: buildRound2 },
  3: { title: "נכון או לא נכון? 🤔", build: buildRound3 },
};

/* =================== ממשק =================== */

const $ = (id) => document.getElementById(id);
const settings = { sound: true };
const state = {
  game: 1,
  round: [],
  index: 0,
  results: [],   // "gold" / "silver"
  mistakes: 0,   // טעויות בשאלה הנוכחית
  checks: 0,     // בדיקות שגויות (משחק 2)
  locked: false,
  selected: new Set(),
  hintStep: 0,
};
let hintTimer = null;

function showScreen(id) {
  document.querySelectorAll(".screen").forEach((s) => s.classList.toggle("active", s.id === id));
  hideHint();
}

/* ---------- כוכבים ---------- */
function starSvg(kind) {
  return (
    `<svg viewBox="0 0 24 24" class="star ${kind}" aria-hidden="true">` +
    `<polygon points="12,1.8 14.9,8.4 22,9 16.6,13.7 18.2,20.8 12,17.1 5.8,20.8 7.4,13.7 2,9 9.1,8.4"/></svg>`
  );
}
function renderMeter() {
  const meter = $("meter");
  meter.innerHTML = "";
  for (let i = 0; i < QUESTIONS_PER_ROUND; i++) {
    const slot = document.createElement("span");
    const kind = state.results[i] || "empty";
    slot.className = "slot" + (i === state.index && !state.results[i] ? " current" : "");
    slot.innerHTML = starSvg(kind);
    meter.appendChild(slot);
  }
  meter.setAttribute("aria-label", `כוכבים: ${state.results.filter((r) => r === "gold").length} זהב`);
}

/* כוכב "עף" אל מד ההתקדמות */
function awardStar(kind, fromEl) {
  const i = state.results.length;
  state.results.push(kind);
  const slot = $("meter").children[i];
  const done = () => {
    slot.innerHTML = starSvg(kind);
    slot.classList.remove("current");
    slot.classList.add("landed");
  };
  const reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!fromEl || !slot || reduce || !Element.prototype.animate) return done();

  const a = fromEl.getBoundingClientRect();
  const b = slot.getBoundingClientRect();
  const fly = document.createElement("div");
  fly.className = "flying-star";
  fly.innerHTML = starSvg(kind);
  document.body.appendChild(fly);
  const size = 54;
  const x0 = a.left + a.width / 2 - size / 2, y0 = a.top + a.height / 2 - size / 2;
  const x1 = b.left + b.width / 2 - size / 2, y1 = b.top + b.height / 2 - size / 2;
  const anim = fly.animate(
    [
      { transform: `translate(${x0}px, ${y0}px) scale(0.4)`, opacity: 0 },
      { transform: `translate(${x0}px, ${y0 - 40}px) scale(1.3)`, opacity: 1, offset: 0.25 },
      { transform: `translate(${x1}px, ${y1}px) scale(${b.width / size})`, opacity: 1 },
    ],
    { duration: 1000, easing: "cubic-bezier(.45,0,.3,1)", fill: "forwards" }
  );
  anim.onfinish = () => {
    fly.remove();
    done();
  };
}

/* ---------- משוב ---------- */
function setFeedback(text, kind) {
  const fb = $("feedback");
  fb.className = "feedback" + (kind ? " " + kind : "");
  fb.textContent = text;
  if (text) {
    void fb.offsetWidth;
    fb.classList.add("show");
  }
}

/* ---------- רמז ---------- */
function hintsFor() {
  const q = state.round[state.index];
  if (state.game === 1) {
    const topics = [...new Set(q.clues.map((c) => PROPERTIES[c].topic))];
    return [GAME1_TIP, ...topics.map((t) => TOPIC_TIPS[t])];
  }
  if (state.game === 2) {
    return [TOPIC_TIPS[PROPERTIES[q.prop].topic], "בדקו כל כרטיס בנפרד: יש לו את התכונה, או שאין לו? 🧐"];
  }
  const st = q.st;
  if (st.kind === "family") return [FAMILY_TIP];
  if (st.kind === "identity") return [...GENERAL_TIPS, "חשבו: אילו סימונים יש בשרטוט ומה הם מספרים על הצורה? 🧐"];
  return [TOPIC_TIPS[PROPERTIES[st.prop].topic]];
}
/* הרמז מופיע כפס בתוך אזור המשחק (הכרטיסים מתכווצים מעט) – כך הוא לא מסתיר כלום */
function hintStrip() {
  const strip = document.createElement("div");
  strip.className = "hint-strip";
  strip.setAttribute("role", "status");
  strip.hidden = true;
  strip.addEventListener("click", hideHint);
  return strip;
}
function showHint() {
  const tips = hintsFor();
  const bubble = document.querySelector("#play .hint-strip");
  if (!bubble) return;
  bubble.textContent = "💡 " + tips[state.hintStep % tips.length];
  state.hintStep++;
  bubble.hidden = false;
  bubble.classList.remove("show");
  void bubble.offsetWidth;
  bubble.classList.add("show");
  playSfx("select");
  clearTimeout(hintTimer);
  hintTimer = setTimeout(hideHint, 9000);
}
function hideHint() {
  clearTimeout(hintTimer);
  const b = document.querySelector("#play .hint-strip");
  if (b) b.hidden = true;
}

/* ---------- מבנה כרטיס צורה ---------- */
function shapeCard(type, vi, opts = {}) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "shape-card";
  btn.dataset.shape = type;
  btn.innerHTML =
    `<span class="shape-art">${shapeSvg(type, vi, opts)}</span>` +
    (opts.hideName ? "" : `<span class="shape-name">${nameOf(type)}</span>`) +
    `<span class="badge" aria-hidden="true"></span>`;
  return btn;
}

/* ---------- התחלת משחק ---------- */
function startGame(n) {
  state.game = n;
  state.round = GAMES[n].build();
  state.index = 0;
  state.results = [];
  $("confetti").innerHTML = "";
  $("game-title").textContent = GAMES[n].title;
  $("screen-game").dataset.game = n;
  showScreen("screen-game");
  renderQuestion();
}

function renderQuestion() {
  state.mistakes = 0;
  state.checks = 0;
  state.locked = false;
  state.selected = new Set();
  state.hintStep = 0;
  hideHint();
  $("q-num").textContent = state.index + 1;
  renderMeter();
  setFeedback("", "");
  $("btn-next").hidden = true;
  $("btn-check").hidden = state.game !== 2;
  $("btn-check").disabled = false;
  const play = $("play");
  play.className = "play play-" + state.game;
  play.innerHTML = "";
  const q = state.round[state.index];
  if (state.game === 1) render1(q, play);
  else if (state.game === 2) render2(q, play);
  else render3(q, play);
}

function finishQuestion(kind, fromEl) {
  state.locked = true;
  awardStar(kind, fromEl);
  $("btn-check").hidden = true;
  const next = $("btn-next");
  next.textContent = state.index === QUESTIONS_PER_ROUND - 1 ? "לסיכום ⭐" : "לשאלה הבאה ⬅️";
  next.hidden = false;
  next.focus({ preventScroll: true });
}

function nextQuestion() {
  if (state.index >= QUESTIONS_PER_ROUND - 1) return showSummary();
  state.index++;
  renderQuestion();
}

/* ---------- משחק 1 ---------- */
function render1(q, play) {
  const card = document.createElement("div");
  card.className = "clue-card";
  card.innerHTML =
    `<div class="clue-title">איזה מרובע מסתתר כאן? הוא מתאים לכל הרמזים:</div>` +
    q.clues.map((c) => `<div class="clue">🔎 ${PROPERTIES[c].text}</div>`).join("");
  const grid = document.createElement("div");
  grid.className = "options options-4";
  const diag = q.clues.some(isDiag);
  q.shapes.forEach((s, i) => {
    const btn = shapeCard(s, q.versions[i], { diagonals: diag });
    btn.style.setProperty("--i", i);
    btn.addEventListener("click", () => onPick1(q, s, btn));
    grid.appendChild(btn);
  });
  play.append(card, hintStrip(), grid);
}

function onPick1(q, shape, btn) {
  if (state.locked || btn.classList.contains("wrong")) return;
  if (shape === q.target) {
    btn.classList.add("correct", "pop");
    setFeedback(correctText1(q), "good");
    playSfx("correct");
    finishQuestion(state.mistakes ? "silver" : "gold", btn);
  } else {
    state.mistakes++;
    btn.classList.add("wrong");
    shake(btn);
    setFeedback(wrongText1(q, shape), "try");
    playSfx("wrong");
  }
}

function shake(el) {
  el.classList.remove("shake");
  void el.offsetWidth;
  el.classList.add("shake");
}

/* ---------- משחק 2 ---------- */
function render2(q, play) {
  const banner = document.createElement("div");
  banner.className = "prop-banner";
  banner.innerHTML = `בחרו את כל המרובעים ש: <strong>${PROPERTIES[q.prop].text}</strong>`;
  const grid = document.createElement("div");
  grid.className = "options options-6";
  const diag = isDiag(q.prop);
  q.shapes.forEach((s, i) => {
    const btn = shapeCard(s, q.versions[i], { diagonals: diag });
    btn.style.setProperty("--i", i);
    btn.setAttribute("aria-pressed", "false");
    btn.addEventListener("click", () => toggle2(s, btn));
    grid.appendChild(btn);
  });
  play.append(banner, hintStrip(), grid);
}

function toggle2(shape, btn) {
  if (state.locked) return;
  if (state.selected.has(shape)) state.selected.delete(shape);
  else state.selected.add(shape);
  const on = state.selected.has(shape);
  btn.classList.toggle("selected", on);
  btn.setAttribute("aria-pressed", String(on));
  btn.classList.remove("wrong", "shake");
  playSfx("select");
}

function check2() {
  if (state.locked) return;
  const q = state.round[state.index];
  const match = new Set(matchingOf(q));
  if (state.selected.size === 0) {
    setFeedback("בחרו לפחות מרובע אחד, ואז לחצו על ״בדוק בחירה״ 🙂", "info");
    return;
  }
  const missing = [...match].filter((s) => !state.selected.has(s));
  const extra = [...state.selected].filter((s) => !match.has(s));
  const cards = [...document.querySelectorAll("#play .shape-card")];

  if (!missing.length && !extra.length) {
    cards.forEach((c) => match.has(c.dataset.shape) && c.classList.add("correct", "pop"));
    setFeedback(correctText2(q), "good");
    playSfx("correct");
    finishQuestion(state.checks ? "silver" : "gold", $("btn-check"));
    return;
  }

  state.checks++;
  playSfx("wrong");
  if (state.checks >= 2) {
    // אחרי 2 בדיקות: מסמנים בעדינות מה נכון ומה לא, וממשיכים
    cards.forEach((c) => {
      const s = c.dataset.shape;
      c.classList.remove("selected");
      if (match.has(s)) c.classList.add("correct", state.selected.has(s) ? "pop" : "missed");
      else if (state.selected.has(s)) c.classList.add("wrong");
    });
    setFeedback(revealText2(q), "info");
    finishQuestion("silver", $("btn-check"));
    return;
  }
  let msg;
  if (missing.length && extra.length) msg = "כמעט! יש מרובע שחסר ומרובע שלא מתאים";
  else if (missing.length) msg = "יש עוד מרובע שמתאים לתכונה – חפשו שוב 🔍";
  else msg = "אחד המרובעים שבחרתם לא מתאים לתכונה – בדקו את הסימונים בשרטוט";
  setFeedback(msg, "try");
  shake($("play").querySelector(".options"));
}

/* ---------- משחק 3 ---------- */
function render3(q, play) {
  const st = q.st;
  const hideName = st.kind === "identity";
  const fig = document.createElement("div");
  fig.className = "figure";
  fig.innerHTML =
    `<span class="shape-art">${shapeSvg(st.shape, q.version, { hideName, diagonals: statementDiag(st) })}</span>` +
    (hideName ? `<span class="shape-name hidden-name">?</span>` : `<span class="shape-name">${nameOf(st.shape)}</span>`);
  const statement = document.createElement("div");
  statement.className = "statement";
  statement.textContent = st.text;
  const row = document.createElement("div");
  row.className = "tf-row";
  row.innerHTML =
    `<button type="button" class="btn btn-tf btn-true" data-v="1">נכון ✔️</button>` +
    `<button type="button" class="btn btn-tf btn-false" data-v="0">לא נכון ✖️</button>`;
  row.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => answer3(q, b)));
  play.append(fig, statement, hintStrip(), row);
}

function answer3(q, btn) {
  if (state.locked) return;
  const truth = truth3(q.st);
  const said = btn.dataset.v === "1";
  const right = said === truth;
  document.querySelectorAll("#play .btn-tf").forEach((b) => b.classList.add("done"));
  if (right) {
    btn.classList.add("correct", "pop");
    setFeedback("🎉 צדקת! " + explain3(q.st), "good");
    playSfx("correct");
  } else {
    btn.classList.add("wrong");
    shake(btn);
    setFeedback("💡 " + explain3(q.st), "try");
    playSfx("wrong");
  }
  finishQuestion(right ? "gold" : "silver", btn);
}

/* ---------- מסך סיכום ---------- */
function showSummary() {
  const gold = state.results.filter((r) => r === "gold").length;
  let title;
  if (gold >= 9) title = "🏆 אלוף המרובעים!";
  else if (gold >= 6) title = "🌟 מצוין! אתה מכיר את המשפחה היטב!";
  else if (gold >= 3) title = "👍 יפה מאוד! ממשיכים להתאמן!";
  else title = "💪 כל הכבוד שסיימת! נתרגל שוב ונשתפר!";
  $("sum-title").textContent = title;
  $("sum-game").textContent = GAMES[state.game].title;
  $("sum-gold").textContent = gold;
  $("sum-stars").innerHTML = state.results
    .map((k, i) => `<span class="sum-star" style="--i:${i}">${starSvg(k)}</span>`)
    .join("");
  renderReminder();
  showScreen("screen-summary");
  playSfx("end");
  if (gold >= 9) setTimeout(launchConfetti, 400);
}

function renderReminder() {
  const grid = $("reminder-grid");
  grid.innerHTML = REMINDER_SHAPES.map((id) => {
    const extra = REMINDER_NOTES[id] ? `<li class="note">${REMINDER_NOTES[id]}</li>` : "";
    return (
      `<div class="rem-item">` +
      `<span class="rem-art">${shapeSvg(id, 0)}</span>` +
      `<div class="rem-text"><strong>${nameOf(id)}</strong><ul>` +
      KEY_PROPS[id].map((p) => `<li>${PROPERTIES[p].text}</li>`).join("") +
      extra +
      `</ul></div></div>`
    );
  }).join("");
}

/* ---------- קונפטי עדין ---------- */
function launchConfetti() {
  const box = $("confetti");
  box.innerHTML = "";
  const colors = ["#ff8fc8", "#ffd23f", "#8ee59a", "#7cc6ff", "#b58cff", "#ffad5c"];
  for (let i = 0; i < 70; i++) {
    const piece = document.createElement("div");
    piece.className = "confetti-piece";
    piece.style.left = Math.random() * 100 + "vw";
    piece.style.background = colors[i % colors.length];
    piece.style.animationDuration = 3 + Math.random() * 2.5 + "s";
    piece.style.animationDelay = Math.random() * 1.2 + "s";
    piece.style.setProperty("--dx", (Math.random() * 160 - 80).toFixed(0) + "px");
    piece.style.setProperty("--rot", (Math.random() * 900 - 450).toFixed(0) + "deg");
    if (i % 3 === 0) piece.style.borderRadius = "50%";
    box.appendChild(piece);
  }
  setTimeout(() => (box.innerHTML = ""), 7000);
}

/* =================== צלילים (Web Audio API) =================== */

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
  gain.gain.exponentialRampToValueAtTime(volume, t + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + duration + 0.05);
}
function playSfx(name) {
  if (!settings.sound) return;
  if (name === "select") {
    tone(520, 0, 0.1, "triangle", 0.07, 700);
  } else if (name === "correct") {
    tone(660, 0, 0.18, "sine", 0.1);
    tone(880, 0.12, 0.28, "sine", 0.1);
  } else if (name === "wrong") {
    tone(330, 0, 0.2, "sine", 0.07, 290);
    tone(294, 0.16, 0.26, "sine", 0.06, 262);
  } else if (name === "end") {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.14, 0.32, "triangle", 0.09));
    tone(1319, 0.6, 0.5, "sine", 0.06);
  }
}
function toggleMute() {
  settings.sound = !settings.sound;
  const btn = $("mute-btn");
  btn.textContent = settings.sound ? "🔊" : "🔇";
  btn.setAttribute("aria-label", settings.sound ? "השתקת צלילים" : "הפעלת צלילים");
}

/* =================== בדיקה עצמית (בטעינה, לקונסול) =================== */

function selfTest() {
  const t0 = Date.now();
  const sections = [];
  const run = (name, fn) => {
    const errors = [];
    let info = "";
    try {
      info = fn((msg) => errors.push(msg)) || "";
    } catch (e) {
      errors.push("שגיאה: " + e.message);
    }
    sections.push({ name, errors, info });
  };
  const keyOf = (q) => q.key;

  run("טבלת התכונות עקבית", (fail) => {
    for (const s of SHAPE_IDS) {
      if (!PROPERTY_TABLE[s]) { fail(`${s}: חסרה שורה`); continue; }
      const h = (p) => has(s, p);
      if (h("J") !== !h("D")) fail(`${s}: J חייב להיות ההפך של D`);
      if (h("K") !== (!h("E") && !h("F"))) fail(`${s}: K לא עקבי עם E/F`);
      if (h("E") && h("F")) fail(`${s}: E ו-F יחד`);
      if (h("A") && !h("I")) fail(`${s}: A בלי I`);
      if (h("C") && !h("D")) fail(`${s}: C בלי D`);
      for (const [a, list] of Object.entries(IMPLIES)) {
        for (const b of list) if (h(a) && !h(b)) fail(`${s}: ${a} אמור לגרור ${b}`);
      }
    }
    // כל סוג שונה מכל האחרים
    const rows = SHAPE_IDS.map((s) => PROPERTY_IDS.map((p) => +has(s, p)).join(""));
    if (new Set(rows).size !== rows.length) fail("יש שני סוגים עם אותה שורה");
    return `${SHAPE_IDS.length} סוגים × ${PROPERTY_IDS.length} תכונות`;
  });

  run("שרטוטים: תכונות מחושבות מהקואורדינטות", (fail) => {
    let n = 0;
    for (const s of SHAPE_IDS) {
      if (SHAPE_VERSIONS[s].length < 3) fail(`${s}: פחות מ-3 גרסאות`);
      SHAPE_VERSIONS[s].forEach((v, i) => {
        n++;
        const g = geometryProps(placed(s, i));
        if (!g.convex) fail(`${s} #${i}: הצורה לא קמורה`);
        g.unclear.forEach((u) => fail(`${s} #${i}: ${u}`));
        for (const p of PROPERTY_IDS) {
          if (g.props[p] !== has(s, p)) fail(`${s} #${i}: תכונה ${p} מחושבת ${g.props[p] ? "Y" : "N"} אבל בטבלה ${has(s, p) ? "Y" : "N"}`);
        }
        const p = placed(s, i);
        if (p.some(([x, y]) => x < PAD - 1 || y < PAD - 1 || x > VB - PAD + 1 || y > VB - PAD + 1)) fail(`${s} #${i}: יוצא מהמסגרת`);
      });
    }
    return `${n} גרסאות שרטוט`;
  });

  run("שרטוטים: סימונים (קווים, ריבועים בפינות, חיצים)", (fail) => {
    for (const s of SHAPE_IDS) {
      SHAPE_VERSIONS[s].forEach((v, i) => {
        const exp = expectedMarks(geometryProps(placed(s, i)));
        const ticks = v.marks.ticks.map(([, sides]) => sides.slice().sort().join("")).sort();
        const tickNums = v.marks.ticks.map(([n]) => n);
        const right = v.marks.right.slice().sort();
        const par = v.marks.par.map(([, pr]) => pr.slice().sort().join("")).sort();
        const parNums = v.marks.par.map(([n]) => n);
        if (ticks.join("|") !== exp.ticks.join("|")) fail(`${s} #${i}: קווי שוויון ${ticks} במקום ${exp.ticks}`);
        if (new Set(tickNums).size !== tickNums.length) fail(`${s} #${i}: שתי קבוצות עם אותו מספר קווים`);
        if (right.join() !== exp.right.join()) fail(`${s} #${i}: זוויות ישרות ${right} במקום ${exp.right}`);
        if (par.join("|") !== exp.par.sort().join("|")) fail(`${s} #${i}: חיצים ${par} במקום ${exp.par}`);
        if (new Set(parNums).size !== parNums.length) fail(`${s} #${i}: שני זוגות עם אותו מספר חיצים`);
      });
    }
  });

  run("משחק 1: מאגר הרמזים הכתוב", (fail) => {
    if (GAME1_BANK.length < 25) fail(`רק ${GAME1_BANK.length} צירופים (צריך 25)`);
    const keys = new Set();
    GAME1_BANK.forEach((c) => {
      const k = comboKey(c.target, c.clues);
      if (keys.has(k)) fail(`צירוף כפול ${k}`);
      keys.add(k);
      if (!isValidCombo(c.target, c.clues)) fail(`צירוף לא תקין ${k}`);
    });
    return `${GAME1_BANK.length} צירופים בכתב יד, ${ALL_COMBOS.length} צירופים אוטומטיים`;
  });

  run("משחק 1: 500 סבבים", (fail) => {
    let qs = 0;
    for (let r = 0; r < 500; r++) {
      const round = buildRound1();
      if (round.length !== QUESTIONS_PER_ROUND) fail("סבב לא באורך 10");
      if (new Set(round.map(keyOf)).size !== round.length) fail(`סבב ${r}: שאלה חוזרת`);
      if (round.filter((q) => q.clues.some(isDiag)).length > MAX_DIAGONAL_QUESTIONS) fail(`סבב ${r}: יותר מדי שאלות אלכסונים`);
      round.forEach((q, i) => {
        qs++;
        if (i >= 2 && q.target === round[i - 1].target && q.target === round[i - 2].target) fail(`סבב ${r}: אותה צורה 3 פעמים ברצף`);
        if (q.clues.length < 2 || q.clues.length > 3) fail(`מספר רמזים ${q.clues.length}`);
        if (q.shapes.length !== 4 || new Set(q.shapes).size !== 4) fail(`${q.key}: לא 4 צורות שונות`);
        const ok = q.shapes.filter((s) => matchesAll(s, q.clues));
        if (ok.length !== 1 || ok[0] !== q.target) fail(`${q.key}: ${ok.length} צורות מתאימות לכל הרמזים`);
        q.shapes.forEach((s) => {
          if (s !== q.target && wrongText1(q, s).includes("undefined")) fail(`${q.key}: משוב שגוי ל-${s}`);
        });
        if (correctText1(q).includes("undefined")) fail(`${q.key}: משוב נכון חסר`);
      });
    }
    return `${qs} שאלות נבדקו`;
  });

  run("משחק 2: 500 סבבים", (fail) => {
    let qs = 0;
    for (let r = 0; r < 500; r++) {
      const round = buildRound2();
      if (round.length !== QUESTIONS_PER_ROUND) fail("סבב לא באורך 10");
      if (new Set(round.map(keyOf)).size !== round.length) fail(`סבב ${r}: תכונה חוזרת`);
      if (round.filter((q) => isDiag(q.prop)).length > MAX_DIAGONAL_QUESTIONS) fail(`סבב ${r}: יותר מדי שאלות אלכסונים`);
      round.forEach((q) => {
        qs++;
        if (q.shapes.length !== 6 || new Set(q.shapes).size !== 6) fail(`${q.prop}: לא 6 סוגים שונים`);
        const m = matchingOf(q).length;
        if (m < 1 || m > 5) fail(`${q.prop}: ${m} מתאימים`);
        if (correctText2(q).includes("undefined")) fail(`${q.prop}: משוב חסר`);
      });
    }
    return `${qs} שאלות נבדקו`;
  });

  run("משחק 3: מאגר הטענות", (fail) => {
    const total = GAME3_STATEMENTS.length;
    if (total < 40) fail(`רק ${total} טענות`);
    const ids = new Set();
    let trues = 0;
    const kinds = {};
    for (const st of GAME3_STATEMENTS) {
      if (ids.has(st.id)) fail(`מזהה כפול ${st.id}`);
      ids.add(st.id);
      kinds[st.kind] = (kinds[st.kind] || 0) + 1;
      const t = truth3(st);
      if (t !== st.answer) fail(`${st.id} "${st.text}": כתוב ${st.answer} אבל לפי הטבלה ${t}`);
      if (t) trues++;
      if (st.version != null && !SHAPE_VERSIONS[st.shape][st.version]) fail(`${st.id}: גרסה לא קיימת`);
      if (st.kind === "family" && (!FAMILY_DEFS[st.shape] || !FAMILY_DEFS[st.claim])) fail(`${st.id}: משפחה לא מוגדרת`);
      if (st.claim) {
        for (const c of CONTROVERSIAL) {
          if (c.subjects.includes(st.shape) && c.claims.includes(st.claim)) fail(`${st.id}: נושא שנוי במחלוקת`);
        }
      }
      // "הצורה הזו היא X" – רק X עצמו, או X שהצורה בבירור איננה
      if (st.kind === "identity" && st.claim !== st.shape && isA(st.shape, st.claim)) fail(`${st.id}: זיהוי מבלבל (צורה ששייכת גם ל-${st.claim})`);
      const ex = explain3(st);
      if (/undefined|null/.test(ex)) fail(`${st.id}: הסבר חסר`);
      if (!ex.startsWith(t ? "נכון" : "לא נכון")) fail(`${st.id}: ההסבר לא תואם לתשובה`);
    }
    const ratio = trues / total;
    if (ratio < 0.4 || ratio > 0.6) fail(`יחס נכון/לא נכון לא מאוזן: ${trues}/${total}`);
    for (const k of ["drawn", "identity", "type", "family"]) if (!kinds[k]) fail(`אין טענות מסוג ${k}`);
    return `${total} טענות: ${trues} נכונות, ${total - trues} לא נכונות`;
  });

  run("משחק 3: 500 סבבים", (fail) => {
    for (let r = 0; r < 500; r++) {
      const round = buildRound3();
      if (new Set(round.map(keyOf)).size !== round.length) fail(`סבב ${r}: טענה חוזרת`);
      if (round.filter((q) => statementDiag(q.st)).length > MAX_DIAGONAL_QUESTIONS) fail(`סבב ${r}: יותר מדי אלכסונים`);
      round.forEach((q, i) => {
        if (i >= 2 && q.target === round[i - 1].target && q.target === round[i - 2].target) fail(`סבב ${r}: אותה צורה 3 פעמים ברצף`);
      });
    }
  });

  run("ניסוחים ותזכורת", (fail) => {
    for (const s of SHAPE_IDS) {
      for (const p of PROPERTY_IDS) {
        if (!has(s, p) && /undefined/.test(lacksText(s, p))) fail(`${s}/${p}: ניסוח חסר`);
      }
      if (!KEY_PROPS[s] || !KEY_PROPS[s].length) fail(`${s}: אין תכונות מפתח`);
      else KEY_PROPS[s].forEach((p) => !has(s, p) && fail(`${s}: תכונת מפתח ${p} לא נכונה לפי הטבלה`));
    }
  });

  const failed = sections.filter((s) => s.errors.length);
  const head = failed.length
    ? `❌ בדיקה עצמית: ${failed.length} מתוך ${sections.length} בדיקות נכשלו`
    : `✅ בדיקה עצמית: כל ${sections.length} הבדיקות עברו`;
  console.groupCollapsed ? console.groupCollapsed(head + ` (${Date.now() - t0}ms)`) : console.log(head);
  for (const s of sections) {
    console.log(`${s.errors.length ? "❌" : "✅"} ${s.name}${s.info ? " – " + s.info : ""}`);
    s.errors.slice(0, 15).forEach((e) => console.warn("   • " + e));
    if (s.errors.length > 15) console.warn(`   ... ועוד ${s.errors.length - 15}`);
  }
  if (console.groupEnd) console.groupEnd();
  return { ok: !failed.length, sections };
}

/* =================== אתחול =================== */

/* מצב בדיקה לפריסה: index.html#game1 / #game2 / #game3 / #summary */
function devRoute() {
  const h = location.hash.slice(1);
  const m = h.match(/^game([123])/);
  if (m) startGame(+m[1]);
  if (h.startsWith("summary")) {
    startGame(3);
    state.results = Array.from({ length: 10 }, (_, i) => (i % 4 === 3 ? "silver" : "gold"));
    showSummary();
  }
  if (h.includes("check")) {
    // דיווח אם משהו גולש מהמסך (לבדיקות אוטומטיות)
    setTimeout(() => {
      const over = [];
      const de = document.documentElement;
      if (de.scrollHeight > innerHeight + 1 || de.scrollWidth > innerWidth + 1) over.push("page");
      document.querySelectorAll(".screen.active .panel, .screen.active .panel *").forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.width && (r.bottom > innerHeight + 1 || r.top < -1 || r.right > innerWidth + 1 || r.left < -1)) {
          over.push((el.className && el.className.baseVal == null ? el.className : el.tagName) + "@" + Math.round(r.bottom));
        }
      });
      const report = `${innerWidth}x${innerHeight} ${h}: ` + (over.length ? "OVERFLOW " + [...new Set(over)].slice(0, 8).join(" ; ") : "OK");
      document.body.dataset.fit = report;
      if (window.parent !== window) window.parent.postMessage(report, "*");
    }, 1500);
  }
}

function init() {
  document.querySelectorAll(".game-card").forEach((c) =>
    c.addEventListener("click", () => {
      getAudio();
      playSfx("select");
      startGame(+c.dataset.game);
    })
  );
  document.querySelectorAll(".home-btn").forEach((b) => b.addEventListener("click", () => showScreen("screen-home")));
  $("btn-hint").addEventListener("click", showHint);
  $("btn-check").addEventListener("click", check2);
  $("btn-next").addEventListener("click", nextQuestion);
  $("btn-again").addEventListener("click", () => startGame(state.game));
  $("mute-btn").addEventListener("click", toggleMute);
  devRoute();
  setTimeout(selfTest, 600); // אחרי שהמסך כבר מוצג
}

if (typeof document !== "undefined" && document.getElementById("screen-home")) init();
