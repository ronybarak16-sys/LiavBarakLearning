// ============================================================
// words.js – the word bank
// Each entry: word (lowercase English), emoji, he (Hebrew meaning),
// topic, similar (other bank words that sound / are spelled alike).
// ============================================================

// Topics shown on the settings screen ("extra" is not selectable:
// it is used only as challenging distractors and in the general mix).
const TOPICS = {
  animals:    { label: 'חיות',      emoji: '🐾' },
  school:     { label: 'בית ספר',   emoji: '🎒' },
  food:       { label: 'אוכל',      emoji: '🍎' },
  nature_sea: { label: 'טבע וים',   emoji: '🌊' },
  mix:        { label: 'מיקס כללי', emoji: '🎲' }
};

const MAIN_TOPICS = ['animals', 'school', 'food', 'nature_sea'];

const WORDS = [
  // ---------- animals ----------
  { word: 'cat',    emoji: '🐱', he: 'חתול',   topic: 'animals', similar: ['hat', 'car', 'cap', 'bat'] },
  { word: 'dog',    emoji: '🐶', he: 'כלב',    topic: 'animals', similar: ['log', 'frog'] },
  { word: 'fish',   emoji: '🐟', he: 'דג',     topic: 'animals', similar: ['ship', 'shell'] },
  { word: 'bird',   emoji: '🐦', he: 'ציפור',  topic: 'animals', similar: ['bed', 'bread', 'bear'] },
  { word: 'frog',   emoji: '🐸', he: 'צפרדע',  topic: 'animals', similar: ['dog', 'log', 'flag'] },
  { word: 'cow',    emoji: '🐄', he: 'פרה',    topic: 'animals', similar: ['owl', 'corn', 'car'] },
  { word: 'pig',    emoji: '🐷', he: 'חזיר',   topic: 'animals', similar: ['pin', 'pen', 'pizza'] },
  { word: 'horse',  emoji: '🐴', he: 'סוס',    topic: 'animals', similar: ['house', 'mouse', 'honey'] },
  { word: 'duck',   emoji: '🦆', he: 'ברווז',  topic: 'animals', similar: ['truck', 'sock', 'clock'] },
  { word: 'bee',    emoji: '🐝', he: 'דבורה',  topic: 'animals', similar: ['tree', 'key', 'sea'] },
  { word: 'bear',   emoji: '🐻', he: 'דוב',    topic: 'animals', similar: ['pear', 'chair', 'bird', 'bed'] },
  { word: 'lion',   emoji: '🦁', he: 'אריה',   topic: 'animals', similar: ['lemon', 'log', 'leaf'] },
  { word: 'mouse',  emoji: '🐭', he: 'עכבר',   topic: 'animals', similar: ['house', 'horse', 'moon'] },
  { word: 'fox',    emoji: '🦊', he: 'שועל',   topic: 'animals', similar: ['box', 'sock', 'frog'] },
  { word: 'goat',   emoji: '🐐', he: 'עז',     topic: 'animals', similar: ['boat', 'coat'] },
  { word: 'sheep',  emoji: '🐑', he: 'כבשה',   topic: 'animals', similar: ['ship', 'shell', 'sea'] },
  { word: 'snake',  emoji: '🐍', he: 'נחש',    topic: 'animals', similar: ['cake', 'snail', 'snow'] },
  { word: 'owl',    emoji: '🦉', he: 'ינשוף',  topic: 'animals', similar: ['cow'] },

  // ---------- school ----------
  { word: 'book',     emoji: '📖', he: 'ספר',       topic: 'school', similar: ['cookie', 'box', 'boat'] },
  { word: 'pencil',   emoji: '✏️', he: 'עיפרון',    topic: 'school', similar: ['pen', 'pin', 'paper'] },
  { word: 'bag',      emoji: '🎒', he: 'תיק',       topic: 'school', similar: ['flag', 'bat', 'bed'] },
  { word: 'ruler',    emoji: '📏', he: 'סרגל',      topic: 'school', similar: ['rice', 'rain'] },
  { word: 'scissors', emoji: '✂️', he: 'מספריים',   topic: 'school', similar: ['school', 'sea'] },
  { word: 'chair',    emoji: '🪑', he: 'כיסא',      topic: 'school', similar: ['pear', 'bear', 'cheese'] },
  { word: 'paper',    emoji: '📄', he: 'דף',        topic: 'school', similar: ['pear', 'pencil', 'pin'] },
  { word: 'crayon',   emoji: '🖍️', he: 'צבע פנדה',  topic: 'school', similar: ['crab', 'corn', 'train'] },
  { word: 'computer', emoji: '💻', he: 'מחשב',      topic: 'school', similar: ['cookie', 'corn', 'coat'] },
  { word: 'bus',      emoji: '🚌', he: 'אוטובוס',   topic: 'school', similar: ['box', 'bat', 'bag'] },
  { word: 'map',      emoji: '🗺️', he: 'מפה',       topic: 'school', similar: ['cap', 'cat', 'hat'] },
  { word: 'clock',    emoji: '⏰', he: 'שעון',      topic: 'school', similar: ['sock', 'lock', 'cloud'] },
  { word: 'pen',      emoji: '🖊️', he: 'עט',        topic: 'school', similar: ['pin', 'pencil', 'pig'] },
  { word: 'school',   emoji: '🏫', he: 'בית ספר',   topic: 'school', similar: ['scissors', 'spoon', 'snow'] },
  { word: 'pin',      emoji: '📌', he: 'נעץ',       topic: 'school', similar: ['pen', 'pig', 'pencil'] },
  { word: 'clip',     emoji: '📎', he: 'מהדק',      topic: 'school', similar: ['ship', 'clock', 'crab'] },

  // ---------- food ----------
  { word: 'apple',  emoji: '🍎', he: 'תפוח',   topic: 'food', similar: ['pear'] },
  { word: 'banana', emoji: '🍌', he: 'בננה',   topic: 'food', similar: ['bag', 'bear'] },
  { word: 'bread',  emoji: '🍞', he: 'לחם',    topic: 'food', similar: ['bed', 'bird', 'bear'] },
  { word: 'cake',   emoji: '🎂', he: 'עוגה',   topic: 'food', similar: ['snake', 'key', 'cat'] },
  { word: 'egg',    emoji: '🥚', he: 'ביצה',   topic: 'food', similar: ['bag', 'bed'] },
  { word: 'milk',   emoji: '🥛', he: 'חלב',    topic: 'food', similar: ['mouse', 'map'] },
  { word: 'cheese', emoji: '🧀', he: 'גבינה',  topic: 'food', similar: ['chair', 'sheep', 'bee'] },
  { word: 'pizza',  emoji: '🍕', he: 'פיצה',   topic: 'food', similar: ['pig', 'pin', 'pear'] },
  { word: 'rice',   emoji: '🍚', he: 'אורז',   topic: 'food', similar: ['rain', 'ruler'] },
  { word: 'corn',   emoji: '🌽', he: 'תירס',   topic: 'food', similar: ['cow', 'crab', 'cookie'] },
  { word: 'carrot', emoji: '🥕', he: 'גזר',    topic: 'food', similar: ['car', 'cat', 'crab'] },
  { word: 'grapes', emoji: '🍇', he: 'ענבים',  topic: 'food', similar: ['goat', 'crab'] },
  { word: 'pear',   emoji: '🍐', he: 'אגס',    topic: 'food', similar: ['bear', 'chair', 'pen', 'paper'] },
  { word: 'cookie', emoji: '🍪', he: 'עוגייה', topic: 'food', similar: ['book', 'corn', 'computer'] },
  { word: 'juice',  emoji: '🧃', he: 'מיץ',    topic: 'food', similar: ['jar', 'house'] },
  { word: 'lemon',  emoji: '🍋', he: 'לימון',  topic: 'food', similar: ['lion', 'leaf'] },
  { word: 'honey',  emoji: '🍯', he: 'דבש',    topic: 'food', similar: ['house', 'horse'] },

  // ---------- nature & sea ----------
  { word: 'sun',     emoji: '☀️', he: 'שמש',    topic: 'nature_sea', similar: ['bus', 'sea', 'snow'] },
  { word: 'moon',    emoji: '🌙', he: 'ירח',    topic: 'nature_sea', similar: ['spoon', 'mouse', 'map'] },
  { word: 'star',    emoji: '⭐', he: 'כוכב',   topic: 'nature_sea', similar: ['car', 'jar', 'snail'] },
  { word: 'tree',    emoji: '🌳', he: 'עץ',     topic: 'nature_sea', similar: ['bee', 'key', 'train'] },
  { word: 'flower',  emoji: '🌸', he: 'פרח',    topic: 'nature_sea', similar: ['flag', 'frog'] },
  { word: 'rain',    emoji: '🌧️', he: 'גשם',    topic: 'nature_sea', similar: ['train', 'rice', 'crayon', 'snail'] },
  { word: 'cloud',   emoji: '☁️', he: 'ענן',    topic: 'nature_sea', similar: ['clock', 'clip', 'cow'] },
  { word: 'sea',     emoji: '🌊', he: 'ים',     topic: 'nature_sea', similar: ['bee', 'key', 'sheep'] },
  { word: 'shell',   emoji: '🐚', he: 'צדף',    topic: 'nature_sea', similar: ['bell', 'sheep', 'ship'] },
  { word: 'boat',    emoji: '⛵', he: 'סירה',   topic: 'nature_sea', similar: ['goat', 'coat', 'box'] },
  { word: 'whale',   emoji: '🐋', he: 'לוויתן', topic: 'nature_sea', similar: ['snail', 'shell'] },
  { word: 'crab',    emoji: '🦀', he: 'סרטן',   topic: 'nature_sea', similar: ['clip', 'crayon', 'carrot'] },
  { word: 'shark',   emoji: '🦈', he: 'כריש',   topic: 'nature_sea', similar: ['car', 'star', 'ship'] },
  { word: 'octopus', emoji: '🐙', he: 'תמנון',  topic: 'nature_sea', similar: ['bus', 'box'] },
  { word: 'leaf',    emoji: '🍃', he: 'עלה',    topic: 'nature_sea', similar: ['lion', 'log', 'lemon'] },
  { word: 'snow',    emoji: '❄️', he: 'שלג',    topic: 'nature_sea', similar: ['snail', 'snake', 'sock'] },

  // ---------- extra (challenging distractors + general mix) ----------
  { word: 'hat',   emoji: '🎩', he: 'כובע',        topic: 'extra', similar: ['cat', 'bat', 'cap', 'map'] },
  { word: 'car',   emoji: '🚗', he: 'מכונית',      topic: 'extra', similar: ['cat', 'star', 'jar', 'carrot'] },
  { word: 'cap',   emoji: '🧢', he: 'כובע מצחייה', topic: 'extra', similar: ['cat', 'hat', 'map'] },
  { word: 'bat',   emoji: '🦇', he: 'עטלף',        topic: 'extra', similar: ['cat', 'hat', 'bag'] },
  { word: 'log',   emoji: '🪵', he: 'בול עץ',      topic: 'extra', similar: ['dog', 'frog', 'lock'] },
  { word: 'key',   emoji: '🔑', he: 'מפתח',        topic: 'extra', similar: ['bee', 'tree', 'sea'] },
  { word: 'house', emoji: '🏠', he: 'בית',         topic: 'extra', similar: ['mouse', 'horse', 'honey'] },
  { word: 'jar',   emoji: '🫙', he: 'צנצנת',       topic: 'extra', similar: ['car', 'star', 'juice'] },
  { word: 'coat',  emoji: '🧥', he: 'מעיל',        topic: 'extra', similar: ['goat', 'boat', 'cat'] },
  { word: 'train', emoji: '🚆', he: 'רכבת',        topic: 'extra', similar: ['rain', 'tree', 'crayon'] },
  { word: 'bell',  emoji: '🔔', he: 'פעמון',       topic: 'extra', similar: ['shell', 'bed', 'bee'] },
  { word: 'spoon', emoji: '🥄', he: 'כף',          topic: 'extra', similar: ['moon', 'sun', 'school'] },
  { word: 'ship',  emoji: '🚢', he: 'אונייה',      topic: 'extra', similar: ['sheep', 'shell', 'fish'] },
  { word: 'box',   emoji: '📦', he: 'קופסה',       topic: 'extra', similar: ['fox', 'sock', 'bus'] },
  { word: 'sock',  emoji: '🧦', he: 'גרב',         topic: 'extra', similar: ['clock', 'lock', 'fox'] },
  { word: 'truck', emoji: '🚚', he: 'משאית',       topic: 'extra', similar: ['duck', 'tree', 'train'] },
  { word: 'flag',  emoji: '🚩', he: 'דגל',         topic: 'extra', similar: ['bag', 'frog', 'flower'] },
  { word: 'bed',   emoji: '🛏️', he: 'מיטה',        topic: 'extra', similar: ['bread', 'bell', 'bear'] },
  { word: 'snail', emoji: '🐌', he: 'חילזון',      topic: 'extra', similar: ['whale', 'rain', 'snake'] },
  { word: 'lock',  emoji: '🔒', he: 'מנעול',       topic: 'extra', similar: ['clock', 'sock', 'log'] }
];

// Groups of words whose pictures could be confused with each other.
// Two words from the same group never appear as "target + distractor".
const LOOKALIKES = [
  ['hat', 'cap'],
  ['boat', 'ship'],
  ['fish', 'whale', 'shark'],
  ['rain', 'cloud', 'snow'],
  ['book', 'paper', 'map'],
  ['pencil', 'pen', 'crayon'],
  ['sun', 'star', 'moon'],
  ['tree', 'leaf', 'log'],
  ['car', 'truck', 'bus', 'train'],
  ['jar', 'honey'],
  ['clip', 'pin'],
  ['shell', 'snail']
];
