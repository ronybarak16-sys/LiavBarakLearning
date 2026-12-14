/* ============================================================
   scenes.js – the scene bank for "מי בתמונה – כינויי גוף באנגלית"

   Each scene is plain data:
     pronoun – the correct answer (I, you, he, she, it, we, they)
     label   – a Hebrew helper sentence that describes the situation
               WITHOUT translating the pronoun
     figures – the figures in the scene, in display order:
               { emoji, role: "speaker" | "listener" | "other",
                 highlighted: true/false, prop: optional small emoji }

   Scene rules (checked by selfTest in script.js):
     * exactly one speaker (👦 or 👧) – the one with the speech bubble 💬
     * at most one listener – the speech-bubble arrow points to them
     * the correct pronoun is decided only by who is highlighted ✨
   ============================================================ */

/* What each emoji is. Highlighted people must be clearly male or female. */
const EMOJI_KIND = {
  // people
  "👦": "male", "👨": "male", "👴": "male",
  "👧": "female", "👩": "female", "👵": "female",
  // animals
  "🐶": "animal", "🐱": "animal", "🐰": "animal", "🐢": "animal",
  "🐴": "animal", "🐸": "animal", "🐥": "animal", "🐟": "animal",
  // objects
  "🚗": "object", "🍎": "object", "🎈": "object", "🧸": "object",
  "📚": "object", "⚽": "object", "🎁": "object", "☂️": "object", "🚌": "object"
};

/* Small helpers so every scene reads clearly. */
function speaker(emoji, highlighted, prop)  { return { emoji, role: "speaker",  highlighted: !!highlighted, prop }; }
function listener(emoji, highlighted, prop) { return { emoji, role: "listener", highlighted: !!highlighted, prop }; }
function other(emoji, highlighted, prop)    { return { emoji, role: "other",    highlighted: !!highlighted, prop }; }

const HL = true;   // highlighted ✨
const __ = false;  // not highlighted (faded)

const SCENES = [
  /* ---------- I : only the speaker is highlighted ---------- */
  { pronoun: "I", label: "הילד מדבר על עצמו", figures: [speaker("👦", HL, "⚽")] },
  { pronoun: "I", label: "הילדה מדברת על עצמה", figures: [speaker("👧", HL, "🎨")] },
  { pronoun: "I", label: "הילד מספר על עצמו", figures: [speaker("👦", HL, "🍦")] },
  { pronoun: "I", label: "הילדה מספרת לאמא על עצמה", figures: [speaker("👧", HL, "📖"), listener("👩", __)] },
  { pronoun: "I", label: "הילד מספר לסבא על עצמו", figures: [speaker("👦", HL, "🎸"), listener("👴", __)] },
  { pronoun: "I", label: "הילדה מדברת על עצמה, לא על הכלב", figures: [speaker("👧", HL, "🚲"), other("🐶", __)] },
  { pronoun: "I", label: "הילד מספר לחברה שלו על עצמו", figures: [speaker("👦", HL, "🏀"), listener("👧", __)] },
  { pronoun: "I", label: "הילדה מדברת על עצמה ביום ההולדת שלה", figures: [speaker("👧", HL, "🎂")] },

  /* ---------- you : only the one listener is highlighted ---------- */
  { pronoun: "you", label: "הילדה מדברת אל החבר שלה", figures: [speaker("👧", __), listener("👦", HL)] },
  { pronoun: "you", label: "הילד מדבר אל סבתא", figures: [speaker("👦", __), listener("👵", HL, "🧶")] },
  { pronoun: "you", label: "הילדה מדברת אל המורה", figures: [speaker("👧", __), listener("👩", HL, "📖")] },
  { pronoun: "you", label: "הילד מדבר אל אבא שמבשל", figures: [speaker("👦", __), listener("👨", HL, "🍳")] },
  { pronoun: "you", label: "הילדה מדברת אל סבא", figures: [speaker("👧", __), listener("👴", HL, "📰")] },
  { pronoun: "you", label: "הילד מדבר אל החברה שלו", figures: [speaker("👦", __), listener("👧", HL, "🎨")] },
  { pronoun: "you", label: "הילדה מדברת אל החברה שלה, ליד הכלב", figures: [speaker("👧", __), listener("👧", HL, "⚽"), other("🐶", __)] },
  { pronoun: "you", label: "הילד מדבר אל החבר שלו, והילדה עומדת בצד", figures: [speaker("👦", __), listener("👦", HL, "🎮"), other("👧", __)] },

  /* ---------- he : one male figure (not speaker / listener) ---------- */
  { pronoun: "he", label: "הילדה מדברת על ילד שמשחק בכדור", figures: [speaker("👧", __), other("👦", HL, "⚽")] },
  { pronoun: "he", label: "הילד מדבר על סבא שקורא עיתון", figures: [speaker("👦", __), other("👴", HL, "📰")] },
  { pronoun: "he", label: "הילדה מדברת על אבא שמבשל", figures: [speaker("👧", __), other("👨", HL, "🍳")] },
  { pronoun: "he", label: "הילד מספר לאמא על החבר שלו", figures: [speaker("👦", __), listener("👩", __), other("👦", HL, "🚲")] },
  { pronoun: "he", label: "הילדה מדברת על הילד שמצייר", figures: [speaker("👧", __), other("👦", HL, "🎨"), other("👧", __)] },
  { pronoun: "he", label: "הילד מדבר על הדוד שמנגן", figures: [speaker("👦", __), other("👨", HL, "🎸")] },
  { pronoun: "he", label: "הילדה מספרת לסבתא על סבא", figures: [speaker("👧", __), listener("👵", __), other("👴", HL, "🌷")] },
  { pronoun: "he", label: "הילד מדבר על האח שלו שקורא", figures: [speaker("👦", __), other("👦", HL, "📚"), other("🐱", __)] },

  /* ---------- she : one female figure (not speaker / listener) ---------- */
  { pronoun: "she", label: "הילד מדבר על ילדה שרוכבת על אופניים", figures: [speaker("👦", __), other("👧", HL, "🚲")] },
  { pronoun: "she", label: "הילדה מדברת על אמא שמנגנת", figures: [speaker("👧", __), other("👩", HL, "🎸")] },
  { pronoun: "she", label: "הילד מדבר על סבתא שאופה עוגה", figures: [speaker("👦", __), other("👵", HL, "🎂")] },
  { pronoun: "she", label: "הילדה מספרת לאבא על החברה שלה", figures: [speaker("👧", __), listener("👨", __), other("👧", HL, "🎨")] },
  { pronoun: "she", label: "הילד מדבר על המורה שקוראת ספר", figures: [speaker("👦", __), other("👩", HL, "📖"), other("👨", __)] },
  { pronoun: "she", label: "הילדה מדברת על הילדה שמשחקת בכדור", figures: [speaker("👧", __), other("👧", HL, "⚽"), other("👦", __)] },
  { pronoun: "she", label: "הילד מספר לסבא על סבתא", figures: [speaker("👦", __), listener("👴", __), other("👵", HL, "🌷")] },
  { pronoun: "she", label: "הילדה מדברת על הדודה שמבשלת", figures: [speaker("👧", __), other("👩", HL, "🍳"), other("🐶", __)] },

  /* ---------- it : one animal or one object ---------- */
  { pronoun: "it", label: "הילדה מדברת על הכלב", figures: [speaker("👧", __), other("🐶", HL)] },
  { pronoun: "it", label: "הילד מדבר על המכונית", figures: [speaker("👦", __), other("🚗", HL)] },
  { pronoun: "it", label: "הילדה מדברת על התפוח", figures: [speaker("👧", __), other("🍎", HL)] },
  { pronoun: "it", label: "הילד מדבר על החתול", figures: [speaker("👦", __), other("🐱", HL)] },
  { pronoun: "it", label: "הילדה מספרת לאמא על הארנב", figures: [speaker("👧", __), listener("👩", __), other("🐰", HL)] },
  { pronoun: "it", label: "הילד מדבר על הבלון", figures: [speaker("👦", __), other("🎈", HL), other("👧", __)] },
  { pronoun: "it", label: "הילדה מדברת על הצב", figures: [speaker("👧", __), other("🐢", HL), other("👦", __)] },
  { pronoun: "it", label: "הילד מספר לסבא על הדובי", figures: [speaker("👦", __), listener("👴", __), other("🧸", HL)] },
  { pronoun: "it", label: "הילדה מדברת על הסוס", figures: [speaker("👧", __), other("🐴", HL)] },

  /* ---------- we : the speaker + at least one other ---------- */
  { pronoun: "we", label: "הילד מדבר על עצמו ועל החברה שלו", figures: [speaker("👦", HL), other("👧", HL)] },
  { pronoun: "we", label: "הילדה מדברת על עצמה ועל החברים שלה", figures: [speaker("👧", HL, "⚽"), other("👦", HL), other("👦", HL)] },
  { pronoun: "we", label: "הילד מדבר על עצמו ועל ההורים שלו", figures: [speaker("👦", HL), other("👨", HL), other("👩", HL)] },
  { pronoun: "we", label: "הילדה מדברת על עצמה ועל סבתא", figures: [speaker("👧", HL), other("👵", HL, "🎂")] },
  { pronoun: "we", label: "הילד מדבר על עצמו ועל החבר שלו", figures: [speaker("👦", HL, "🎨"), other("👦", HL), other("👧", __)] },
  { pronoun: "we", label: "הילדה מדברת על עצמה ועל החברות שלה", figures: [speaker("👧", HL, "🎤"), other("👧", HL), other("👧", HL)] },
  { pronoun: "we", label: "הילד מדבר על עצמו ועל הכלב שלו", figures: [speaker("👦", HL), other("🐶", HL)] },
  { pronoun: "we", label: "הילדה מדברת על עצמה ועל סבא", figures: [speaker("👧", HL), other("👴", HL, "🎣")] },

  /* ---------- they : two or more, without the speaker ---------- */
  { pronoun: "they", label: "הילדה מדברת על כמה ילדים שמשחקים", figures: [speaker("👧", __), other("👦", HL), other("👧", HL, "⚽"), other("👦", HL)] },
  { pronoun: "they", label: "הילד מדבר על כמה חתולים", figures: [speaker("👦", __), other("🐱", HL), other("🐱", HL), other("🐱", HL)] },
  { pronoun: "they", label: "הילדה מדברת על הספרים", figures: [speaker("👧", __), other("📚", HL), other("📚", HL)] },
  { pronoun: "they", label: "הילד מדבר על סבא וסבתא", figures: [speaker("👦", __), other("👴", HL), other("👵", HL)] },
  { pronoun: "they", label: "הילדה מספרת לאמא על הכלבים", figures: [speaker("👧", __), listener("👩", __), other("🐶", HL), other("🐶", HL)] },
  { pronoun: "they", label: "הילד מדבר על הבלונים", figures: [speaker("👦", __), other("🎈", HL), other("🎈", HL), other("🎈", HL)] },
  { pronoun: "they", label: "הילדה מדברת על השכנים", figures: [speaker("👧", __), other("👨", HL), other("👩", HL)] },
  { pronoun: "they", label: "הילד מדבר על שתי ילדות שמציירות", figures: [speaker("👦", __), other("👧", HL, "🎨"), other("👧", HL)] }
];
