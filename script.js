/* =========================================================
   ליאב ברק - הוראה מתקנת – דף הבית
   ========================================================= */

/* ---------------------------------------------------------
   הנושאים (קטגוריות)
   key   – מזהה באנגלית (משמש גם לצבע ב-style.css: .s-math וכו')
   label – השם שמופיע בתגית ובכפתור הסינון
   --------------------------------------------------------- */
const SUBJECTS = [
  { key: "math",    label: "חשבון" },
  { key: "english", label: "אנגלית" },
  { key: "nikud",   label: "ניקוד" },
  { key: "hebrew",  label: "עברית" },
];

/* ---------------------------------------------------------
   רשימת המשחקים
   =========================================================
   ✏️  איך מוסיפים משחק חדש?
   1. שמים את תיקיית המשחק בתיקייה הראשית (ליד שאר המשחקים).
   2. (רשות) מכינים איור SVG בגודל 240×160 ושומרים אותו ב-
      assets/illustrations/. הכי פשוט: להעתיק איור קיים (יש בו כבר
      את הפילטר של "ציור ביד" ואת גבעת הדשא) ולשנות רק את הציור.
      אם אין איור – הכרטיס יציג איור ברירת מחדל לפי הנושא.
   3. מוסיפים כאן אובייקט חדש לרשימה, למשל:

      {
        name: "שם המשחק",
        subject: "math",            // math / english / nikud / hebrew
        description: "משפט אחד שמסביר מה עושים במשחק.",
        path: "שם התיקייה/index.html",   // נתיב יחסי לקובץ שפותח את המשחק
        illustration: "assets/illustrations/my-game.svg",
        alt: "תיאור קצר של האיור",
      },

   סדר הכרטיסים בדף = הסדר ברשימה.
   כדי להוסיף נושא חדש: מוסיפים אותו ל-SUBJECTS למעלה,
   ומוסיפים לו צבעים ב-style.css (חפשו ".s-hebrew" והעתיקו).
   --------------------------------------------------------- */
const GAMES = [
  {
    name: "בינגו לוח הכפל",
    subject: "math",
    description: "פותרים תרגילי כפל וחילוק, מסמנים בלוח – ומשלימים שורה לבינגו!",
    path: "בינגו- כפל וחילוק/index.html",
    illustration: "assets/illustrations/bingo.svg",
    alt: "כרטיס בינגו עם מספרים, ושלושה מספרים מסומנים באלכסון",
  },
  {
    name: "דומינו לוח הכפל",
    subject: "math",
    description: "מחברים אבני דומינו כך שכל תרגיל יפגוש את התוצאה שלו.",
    path: "דומינו-לוח הכפל/index.html",
    illustration: "assets/illustrations/domino.svg",
    alt: "שתי אבני דומינו עם תרגילי כפל ותוצאות",
  },
  {
    name: "ענני תרגילים",
    subject: "math",
    description: "מחפשים בשמיים את כל העננים שהתוצאה שלהם שווה למספר המבוקש.",
    path: "ענני תרגילים/index.html",
    illustration: "assets/illustrations/clouds.svg",
    alt: "עננים עם תרגילי חיבור ושמש עם המספר 8",
  },
  {
    name: "קוביות החשבון עד 100",
    subject: "math",
    description: "מטילים קוביות, פותרים את התרגיל שיצא ואוספים כוכבים.",
    path: "קוביות החשבון עד 100/index.html",
    illustration: "assets/illustrations/dice.svg",
    alt: "שתי קוביות משחק וכוכבים",
  },
  {
    name: "משפחת המרובעים",
    subject: "math",
    description: "מכירים את הצלעות, הזוויות והתכונות של הריבוע, המלבן, המעוין ושאר המרובעים.",
    path: "משפחת המרובעים/index.html",
    illustration: "assets/illustrations/quadrilaterals.svg",
    alt: "ריבוע ורוד, מעוין סגול וטרפז צהוב על גבעת דשא",
  },
  {
    name: "מספרים ראשוניים ופריקים",
    subject: "math",
    description: "מסדרים קוביות במלבנים ומטילים קובייה כדי לגלות: ראשוני או פריק?",
    path: "מספרים ראשוניים ופריקים/index.html",
    illustration: "assets/illustrations/prime-composite.svg",
    alt: "מלבן של שש קוביות צבעוניות וקובייה עם המספר 7",
  },
  {
    name: "בעיות מילוליות בחילוק",
    subject: "math",
    description: "קוראים סיפור קצר, מחלקים לקבוצות שוות ומגלים איזה תרגיל מתאים.",
    path: "בעיות מילוליות בחילוק/index.html",
    illustration: "assets/illustrations/word-problems.svg",
    alt: "דף סיפור עם סימן חילוק, ומתחתיו שלושה סלים עם שני תפוחים בכל סל",
  },
  {
    name: "ABC – לומדים אותיות באנגלית",
    subject: "english",
    description: "מתאימים אות גדולה לקטנה, שומעים צלילים ומבדילים בין b, d, p, q.",
    path: "תרגול אותיות באנגלית/index.html",
    illustration: "assets/illustrations/abc.svg",
    alt: "קוביות צעצוע עם האותיות A, B, C",
  },
  {
    name: "זיכרון באנגלית – תמונה ומילה",
    subject: "english",
    description: "הופכים קלפים ומתאימים לכל תמונה את המילה שלה באנגלית.",
    path: "משחק זיכרון באנגלית- תמונה ומילה/index.html",
    illustration: "assets/illustrations/memory-en.svg",
    alt: "קלפי זיכרון: תפוח והמילה apple",
  },
  {
    name: "זיכרון באנגלית – מספרים",
    subject: "english",
    description: "הופכים קלפים ומתאימים כל מספר למילה שלו באנגלית – three = 3.",
    path: "משחק זיכרון באנגלית- מספרים/index.html",
    illustration: "assets/illustrations/memory-numbers.svg",
    alt: "קלף עם המילה three וקלף עם הספרה 3 ושלושה תפוחים",
  },
  {
    name: "מי בתמונה – כינויי גוף באנגלית",
    subject: "english",
    description: "מסתכלים מי מדבר ועל מי, ובוחרים את כינוי הגוף: I, you, he, she, we, they.",
    path: "מי בתמונה- כינויי גוף באנגלית/index.html",
    illustration: "assets/illustrations/pronouns.svg",
    alt: "ילד בבועת דיבור אומר she ומצביע על ילדה מוארת",
  },
  {
    name: "טריוויה – אוצר מילים באנגלית",
    subject: "english",
    description: "בוחרים את התרגום הנכון ומרחיבים את אוצר המילים באנגלית.",
    path: "טריוויה- אוצר מילים באנגלית/index.html",
    illustration: "assets/illustrations/trivia-en.svg",
    alt: "בועת דיבור עם המילה cat ושלוש תשובות בעברית",
  },
  {
    name: "גלגל הניקוד",
    subject: "nikud",
    description: "מסובבים את הגלגל ובוחרים מילה עם סימן הניקוד שיצא.",
    path: "גלגל הניקוד/index.html",
    illustration: "assets/illustrations/wheel.svg",
    alt: "גלגל מזל צבעוני עם האות ב' בסימני ניקוד שונים",
  },
  {
    name: "משחק זיכרון – צלילים",
    subject: "nikud",
    description: "הופכים קלפים ומתאימים כל תמונה למילה המנוקדת שלה.",
    path: "משחק זיכרון צלילים/index.html",
    illustration: "assets/illustrations/memory-sounds.svg",
    alt: "קלף עם ציור של דג וקלף עם המילה דָּג",
  },
  {
    name: "זהה את הניקוד",
    subject: "nikud",
    description: "מקשיבים לצליל ומחברים בקו לסימן הניקוד, או מזהים את הניקוד במילה.",
    path: "זהה את הניקוד/index.html",
    illustration: "assets/illustrations/niqqud-id.svg",
    alt: "כרטיס רמקול מחובר בקו לכרטיס עם האות א' וחיריק",
  },
  {
    name: "טריוויה של מילים נרדפות",
    subject: "hebrew",
    description: "בוחרים את המילה שאומרת את אותו הדבר ומעשירים את השפה.",
    path: "טריוויה מילים נרדפות/index.html",
    illustration: "assets/illustrations/synonyms.svg",
    alt: "שתי בועות דיבור: שָׂמֵחַ שווה עַלִּיז",
  },
  {
    name: "טריוויה הפכים",
    subject: "hebrew",
    description: "בוחרים את המילה שאומרת את ההפך – גָּדוֹל או קָטָן? יוֹם או לַיְלָה?",
    path: "טריוויה הפכים/index.html",
    illustration: "assets/illustrations/antonyms.svg",
    alt: "שתי בועות דיבור עם חץ ביניהן: גָּדוֹל הפוך מ-קָטָן",
  },
  {
    name: "ענן שם המספר: זכר או נקבה?",
    subject: "hebrew",
    description: "סופרים את הפריטים שבענן ובוחרים: שלושה כדורים או שלוש כוסות?",
    path: "ענן שם המספר- זכר ונקבה/index.html",
    illustration: "assets/illustrations/number-cloud.svg",
    alt: "ענן ובו שלושה כדורים, ומתחתיו המילים שלושה ושלוש",
  },
  {
    name: "כתיבת מספרים באנגלית",
    subject: "english",
    description: "רואים ספרה, שומעים אותה באנגלית, וכותבים את המילה באותיות!",
    path: "כתיבת מספרים באנגלית/index.html",
    illustration: "assets/illustrations/number-words.svg",
    alt: "הספרה 3 ומתחתיה אריחי האותיות three",
  },
];

/* =========================================================
   מכאן והלאה – הקוד שבונה את הדף (אין צורך לשנות)
   ========================================================= */

const ALL = "all";
const subjectByKey = Object.fromEntries(SUBJECTS.map((s) => [s.key, s]));
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

const gridEl = document.getElementById("grid");
const filtersEl = document.getElementById("filters");
const statusEl = document.getElementById("results-status");

let currentFilter = ALL;
let switchTimer = null;

/* איור ברירת מחדל כשלמשחק אין איור */
const FALLBACK_GLYPH = { math: "123", english: "ABC", nikud: "בָּ", hebrew: "אב" };

/* צבעי הפרחים הקטנים שליד הכרטיסים – צבעי הקשת */
const FLOWER_COLORS = ["#F3A29B", "#FAE08F", "#CDBDEB", "#A8D2F1", "#F8C38D", "#F7B8CF"];

/* דשא ושני פרחים בתחתית הכרטיס (דקורטיבי) */
function buildDeco(index) {
  const c1 = FLOWER_COLORS[index % FLOWER_COLORS.length];
  const c2 = FLOWER_COLORS[(index + 3) % FLOWER_COLORS.length];
  const deco = el("span", "card-deco");
  deco.setAttribute("aria-hidden", "true");
  deco.innerHTML =
    '<svg class="deco-tuft" viewBox="0 0 80 30" focusable="false"><use href="#tuft"/></svg>' +
    '<svg class="deco-flw" viewBox="0 0 40 72" focusable="false" style="color:' + c1 + '"><use href="#flower"/></svg>' +
    '<svg class="deco-flw" viewBox="0 0 40 72" focusable="false" style="color:' + c2 + '"><use href="#flower"/></svg>';
  return deco;
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

function buildCard(game, index) {
  const subject = subjectByKey[game.subject] || { key: "other", label: "" };
  const id = "game-" + index;

  const li = el("li", "card-item s-" + subject.key);
  li.dataset.subject = subject.key;

  const link = el("a", "card");
  link.href = game.path;
  link.setAttribute("aria-labelledby", id + "-title");
  link.setAttribute("aria-describedby", id + "-tag " + id + "-desc");

  const art = el("div", "card-art");
  if (game.illustration) {
    const img = el("img", "card-img");
    img.src = game.illustration;
    img.alt = game.alt || "איור למשחק " + game.name;
    img.width = 240;
    img.height = 160;
    img.loading = "lazy";
    img.decoding = "async";
    art.append(img);
  } else {
    const glyph = el("span", "card-glyph", FALLBACK_GLYPH[subject.key] || "★");
    glyph.setAttribute("role", "img");
    glyph.setAttribute("aria-label", game.alt || "איור למשחק " + game.name);
    art.append(glyph);
  }

  const body = el("div", "card-body");
  const tag = el("span", "tag", subject.label);
  tag.id = id + "-tag";
  const title = el("h2", "card-title", game.name);
  title.id = id + "-title";
  const desc = el("p", "card-desc", game.description);
  desc.id = id + "-desc";
  const play = el("span", "card-play", "בואו נשחק");
  play.setAttribute("aria-hidden", "true");
  play.append(el("span", "card-play-arrow", "←"));

  body.append(tag, title, desc, play);

  const tape = el("span", "card-tape");
  tape.setAttribute("aria-hidden", "true");

  link.append(tape, art, body, buildDeco(index));
  li.append(link);
  return li;
}

function buildFilters() {
  const options = [{ key: ALL, label: "הכול" }, ...SUBJECTS];
  for (const opt of options) {
    const count = opt.key === ALL ? GAMES.length : GAMES.filter((g) => g.subject === opt.key).length;
    if (opt.key !== ALL && count === 0) continue; // לא מציגים נושא בלי משחקים

    const btn = el("button", "filter-btn s-" + opt.key);
    btn.type = "button";
    btn.dataset.filter = opt.key;
    btn.setAttribute("aria-pressed", "false");
    btn.append(el("span", "filter-label", opt.label));
    const badge = el("span", "filter-count", String(count));
    badge.setAttribute("aria-hidden", "true");
    btn.append(badge);
    btn.addEventListener("click", () => setFilter(opt.key, true));
    filtersEl.append(btn);
  }
}

function updateStatus(visible) {
  const label = currentFilter === ALL ? "" : " בנושא " + subjectByKey[currentFilter].label;
  statusEl.textContent = visible === 1 ? "מוצג משחק אחד" + label : "מוצגים " + visible + " משחקים" + label;
}

function showMatching() {
  let i = 0;
  for (const item of gridEl.children) {
    const match = currentFilter === ALL || item.dataset.subject === currentFilter;
    item.hidden = !match;
    item.classList.remove("is-entering");
    if (match) {
      item.style.setProperty("--i", i++);
      void item.offsetWidth; // מאפס את האנימציה כדי שתתחיל מחדש
      item.classList.add("is-entering");
    }
  }
  gridEl.classList.remove("is-leaving");
  updateStatus(i);
}

function setFilter(key, fromUser) {
  if (key !== ALL && !subjectByKey[key]) key = ALL;
  currentFilter = key;

  for (const btn of filtersEl.querySelectorAll(".filter-btn")) {
    btn.setAttribute("aria-pressed", String(btn.dataset.filter === key));
  }

  if (fromUser) {
    // שומרים את הסינון בכתובת (#math), כדי שאפשר יהיה לשתף קישור לנושא אחד
    const url = key === ALL ? location.pathname + location.search : "#" + key;
    history.replaceState(null, "", url);
  }

  clearTimeout(switchTimer);
  if (!fromUser || reduceMotion.matches) {
    showMatching();
  } else {
    gridEl.classList.add("is-leaving");
    switchTimer = setTimeout(showMatching, 180);
  }
}

function init() {
  // מציגים את המשחקים מקובצים לפי נושא, בסדר של SUBJECTS
  // (בתוך כל נושא נשמר הסדר שבו הם כתובים ב-GAMES)
  const order = SUBJECTS.map((s) => s.key);
  const sorted = [...GAMES].sort((a, b) => order.indexOf(a.subject) - order.indexOf(b.subject));
  sorted.forEach((game, i) => gridEl.append(buildCard(game, i)));
  buildFilters();
  setFilter(location.hash.slice(1) || ALL, false);
  document.getElementById("year").textContent = new Date().getFullYear();
}

init();
