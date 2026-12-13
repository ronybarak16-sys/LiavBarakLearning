/* =========================================================
   ABC – בנק המילים
   כל רשומה: המילה (באותיות קטנות), האות הפותחת, והאימוג'י.
   רק מילים שהאות הראשונה בהן משמיעה את הצליל הרגיל והברור שלה
   (בלי אותיות שקטות, בלי c/g רכות, ובלי צירופים כמו sh/ch/th/ph/wh).
   האות x הושמטה – אין לה מילה פשוטה עם תמונה ברורה.
   (zero הושמטה: האימוג'י 0️⃣ נראה כמו האות O.)
   ========================================================= */

const WORD_BANK = [
  // A
  { word: "apple",     letter: "a", emoji: "🍎" },
  { word: "ant",       letter: "a", emoji: "🐜" },
  { word: "alligator", letter: "a", emoji: "🐊" },
  // B
  { word: "ball",      letter: "b", emoji: "⚽" },
  { word: "bee",       letter: "b", emoji: "🐝" },
  { word: "bus",       letter: "b", emoji: "🚌" },
  { word: "bat",       letter: "b", emoji: "🦇" },
  { word: "bear",      letter: "b", emoji: "🐻" },
  { word: "bed",       letter: "b", emoji: "🛏️" },
  { word: "box",       letter: "b", emoji: "📦" },
  // C (c קשה בלבד)
  { word: "cat",       letter: "c", emoji: "🐱" },
  { word: "cake",      letter: "c", emoji: "🎂" },
  { word: "car",       letter: "c", emoji: "🚗" },
  { word: "cow",       letter: "c", emoji: "🐄" },
  { word: "corn",      letter: "c", emoji: "🌽" },
  // D
  { word: "dog",       letter: "d", emoji: "🐶" },
  { word: "duck",      letter: "d", emoji: "🦆" },
  { word: "drum",      letter: "d", emoji: "🥁" },
  { word: "door",      letter: "d", emoji: "🚪" },
  { word: "deer",      letter: "d", emoji: "🦌" },
  // E
  { word: "egg",       letter: "e", emoji: "🥚" },
  { word: "elf",       letter: "e", emoji: "🧝" },
  { word: "elephant",  letter: "e", emoji: "🐘" },
  // F
  { word: "fish",      letter: "f", emoji: "🐟" },
  { word: "fox",       letter: "f", emoji: "🦊" },
  { word: "frog",      letter: "f", emoji: "🐸" },
  { word: "foot",      letter: "f", emoji: "🦶" },
  // G (g קשה בלבד)
  { word: "goat",      letter: "g", emoji: "🐐" },
  { word: "gift",      letter: "g", emoji: "🎁" },
  { word: "grapes",    letter: "g", emoji: "🍇" },
  { word: "guitar",    letter: "g", emoji: "🎸" },
  // H
  { word: "hat",       letter: "h", emoji: "🎩" },
  { word: "horse",     letter: "h", emoji: "🐴" },
  { word: "house",     letter: "h", emoji: "🏠" },
  { word: "hen",       letter: "h", emoji: "🐔" },
  // I (אין מילים פשוטות נוספות עם תמונה ברורה)
  { word: "ice",       letter: "i", emoji: "🧊" },
  // J
  { word: "jeans",     letter: "j", emoji: "👖" },
  { word: "juice",     letter: "j", emoji: "🧃" },
  { word: "jar",       letter: "j", emoji: "🫙" },
  // K
  { word: "kite",      letter: "k", emoji: "🪁" },
  { word: "key",       letter: "k", emoji: "🔑" },
  { word: "king",      letter: "k", emoji: "🤴" },
  { word: "kiwi",      letter: "k", emoji: "🥝" },
  // L
  { word: "lion",      letter: "l", emoji: "🦁" },
  { word: "leaf",      letter: "l", emoji: "🍃" },
  { word: "lemon",     letter: "l", emoji: "🍋" },
  { word: "lock",      letter: "l", emoji: "🔒" },
  { word: "leg",       letter: "l", emoji: "🦵" },
  // M
  { word: "moon",      letter: "m", emoji: "🌙" },
  { word: "mouse",     letter: "m", emoji: "🐭" },
  { word: "milk",      letter: "m", emoji: "🥛" },
  { word: "monkey",    letter: "m", emoji: "🐒" },
  // N
  { word: "nest",      letter: "n", emoji: "🪺" },
  { word: "nose",      letter: "n", emoji: "👃" },
  { word: "nut",       letter: "n", emoji: "🥜" },
  // O
  { word: "octopus",   letter: "o", emoji: "🐙" },
  { word: "ox",        letter: "o", emoji: "🐂" },
  { word: "orange",    letter: "o", emoji: "🍊" },
  { word: "owl",       letter: "o", emoji: "🦉" },
  // P
  { word: "pig",       letter: "p", emoji: "🐷" },
  { word: "pen",       letter: "p", emoji: "🖊️" },
  { word: "pizza",     letter: "p", emoji: "🍕" },
  { word: "panda",     letter: "p", emoji: "🐼" },
  { word: "pear",      letter: "p", emoji: "🍐" },
  // Q
  { word: "queen",     letter: "q", emoji: "👸" },
  // R
  { word: "rabbit",    letter: "r", emoji: "🐰" },
  { word: "ring",      letter: "r", emoji: "💍" },
  { word: "robot",     letter: "r", emoji: "🤖" },
  { word: "rose",      letter: "r", emoji: "🌹" },
  { word: "rain",      letter: "r", emoji: "🌧️" },
  // S
  { word: "sun",       letter: "s", emoji: "☀️" },
  { word: "sock",      letter: "s", emoji: "🧦" },
  { word: "snake",     letter: "s", emoji: "🐍" },
  { word: "star",      letter: "s", emoji: "⭐" },
  { word: "seal",      letter: "s", emoji: "🦭" },
  // T
  { word: "tent",      letter: "t", emoji: "⛺" },
  { word: "tree",      letter: "t", emoji: "🌳" },
  { word: "tiger",     letter: "t", emoji: "🐯" },
  { word: "tomato",    letter: "t", emoji: "🍅" },
  { word: "taxi",      letter: "t", emoji: "🚕" },
  // U
  { word: "umbrella",  letter: "u", emoji: "☂️" },
  { word: "unicorn",   letter: "u", emoji: "🦄" },
  // V
  { word: "van",       letter: "v", emoji: "🚐" },
  { word: "violin",    letter: "v", emoji: "🎻" },
  { word: "volcano",   letter: "v", emoji: "🌋" },
  // W
  { word: "web",       letter: "w", emoji: "🕸️" },
  { word: "wolf",      letter: "w", emoji: "🐺" },
  { word: "worm",      letter: "w", emoji: "🪱" },
  { word: "watch",     letter: "w", emoji: "⌚" },
  { word: "window",    letter: "w", emoji: "🪟" },
  // Y
  { word: "yarn",      letter: "y", emoji: "🧶" },
  { word: "yo-yo",     letter: "y", emoji: "🪀" },
  // Z
  { word: "zebra",     letter: "z", emoji: "🦓" }
];

/* מילים נפוצות באנגלית – כדי להימנע (כשאפשר) מאות מסיחה שיוצרת
   מילה אחרת עם המשך המילה (למשל ל־_at: bat, hat, rat). */
const COMMON_WORDS = (
  "ace ax tax wax max " +
  "bat hat rat mat sat fat pat cat vat bag rag tag wag nag ban can fan man pan ran tan van " +
  "bed red fed led wed bet get jet let met net pet set wet vet yet " +
  "big dig fig jig pig rig wig bin fin pin tin win kin sin bit fit hit kit lit pit sit wit " +
  "box fox pox cot dot got hot lot not pot rot bog dog fog hog jog log " +
  "cub hub rub sub tub bud mud bug dug hug jug mug rug tug bun fun gun nun run sun " +
  "bus but cut hut nut put rut gut cup pup " +
  "aunt ball call fall hall mall tall wall bake cake fake lake make rake take wake " +
  "bee see fee tee bear dear fear gear hear near pear tear wear year beer deer peer " +
  "bell cell fell sell tell well yell bike hike like pike book cook hook look nook took " +
  "boat coat goat moat car bar far jar tar cow bow how now row sow vow wow " +
  "corn horn born torn worn door poor duck luck muck puck suck tuck buck " +
  "leg beg peg keg dish wish gift lift hen den men pen ten " +
  "horse house mouse kite bite site mite king ring sing wing lion lamp camp damp ramp " +
  "moon noon soon nest best jest pest rest test vest west zest nose hose pose rose note " +
  "owl bowl cowl fowl howl ox sock dock lock rock tent bent dent lent rent sent vent went " +
  "yarn barn darn earn warn ice dice mice nice rice up arm farm harm warm " +
  "key day hay lay may pay ray say way bay jay hey milk silk " +
  "drum foot root boot hoot seal deal meal real heal teal zero hero " +
  "star tree free rain gain main pain vain lain " +
  "frog grapes leaf loaf " +
  "egg elf self shelf"
).split(" ").filter(Boolean);
