#!/usr/bin/env node
/**
 * BeauVocab — Vocabulary build pipeline.
 *
 * Joins two public, machine-readable French datasets:
 *   1. Hermit Dave's OpenSubtitles frequency list (top 50k French words)
 *      https://github.com/hermitdave/FrequencyWords
 *   2. Kaikki.org's English-Wiktionary French extract (JSONL with glosses,
 *      gender, IPA, examples, Québec/Canada tags)
 *      https://kaikki.org/dictionary/French/
 *
 * Output: per-band JSON files plus a metadata.json under
 *   src/data/generated/
 *
 * Run:
 *   node scripts/build-vocab.mjs            # incremental (uses cache)
 *   node scripts/build-vocab.mjs --refresh  # re-download sources
 *   node scripts/build-vocab.mjs --limit=5000  # cap output size
 */

import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import readline from "node:readline";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");
const CACHE = path.join(__dirname, ".cache");
const OUT = path.join(ROOT, "src", "data", "generated");
const CURATED_TS = path.join(ROOT, "src", "data", "vocab.ts");

const FREQ_URL =
  "https://raw.githubusercontent.com/hermitdave/FrequencyWords/master/content/2018/fr/fr_50k.txt";
const KAIKKI_URL =
  "https://kaikki.org/dictionary/French/kaikki.org-dictionary-French.jsonl";

const args = new Set(process.argv.slice(2));
const REFRESH = args.has("--refresh");
const LIMIT_ARG = [...args].find((a) => a.startsWith("--limit="));
const LIMIT = LIMIT_ARG ? parseInt(LIMIT_ARG.split("=")[1], 10) : 6000;

await fsp.mkdir(CACHE, { recursive: true });
await fsp.mkdir(OUT, { recursive: true });

// ─── helpers ───────────────────────────────────────────────────────

function log(...args) {
  console.log(...args);
}

async function download(url, dest, { force = false } = {}) {
  if (!force && fs.existsSync(dest)) {
    const stat = await fsp.stat(dest);
    log(`  cached ${path.basename(dest)} (${(stat.size / 1024 / 1024).toFixed(1)} MB)`);
    return dest;
  }
  log(`  downloading ${url}`);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  const total = Number(res.headers.get("content-length") || 0);
  const tmp = dest + ".part";
  const out = fs.createWriteStream(tmp);
  let received = 0;
  let lastReport = Date.now();
  const reader = res.body.getReader();
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    received += value.length;
    out.write(Buffer.from(value));
    if (Date.now() - lastReport > 1500) {
      const mb = (received / 1024 / 1024).toFixed(1);
      const pct = total ? ` (${((received / total) * 100).toFixed(0)}%)` : "";
      process.stdout.write(`\r    ${mb} MB${pct}`);
      lastReport = Date.now();
    }
  }
  out.end();
  await new Promise((r) => out.on("close", r));
  process.stdout.write("\n");
  await fsp.rename(tmp, dest);
  return dest;
}

function md5(s) {
  return createHash("md5").update(s).digest("hex").slice(0, 8);
}

function makeId(french) {
  return `g-${md5(french)}`;
}

// Strip HTML tags, square-bracket links, and excess whitespace from glosses.
function cleanGloss(g) {
  if (!g) return "";
  return g
    .replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, "$2") // [[link|text]] -> text
    .replace(/\[\[([^\]]+)\]\]/g, "$1") // [[link]] -> link
    .replace(/<[^>]+>/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

// ─── stop-list & Québec markers ────────────────────────────────────

// Words that are too basic/frequent to teach as vocab cards (function words,
// pronouns, articles, copulas, etc.). They dominate the top of every frequency
// list but a learner already knows them or learns them via grammar, not flash
// cards.
const STOP_WORDS = new Set([
  "le", "la", "les", "l", "de", "d", "du", "des", "un", "une",
  "et", "est", "en", "que", "qui", "qu", "dans", "ce", "il", "elle",
  "je", "j", "tu", "nous", "vous", "ils", "elles", "on", "ne", "n",
  "pas", "plus", "se", "s", "sa", "son", "ses", "au", "aux", "avec",
  "pour", "sur", "par", "mais", "ou", "où", "si", "y", "me", "te",
  "lui", "leur", "leurs", "mon", "ma", "mes", "ton", "ta", "tes",
  "notre", "nos", "votre", "vos", "ces", "cette", "cet", "cela",
  "ceci", "ça", "dont", "car", "ni", "donc", "très", "comme",
  "tout", "toute", "tous", "toutes", "même", "autre", "autres",
  "non", "oui", "moi", "toi", "soi", "eux", "celle", "celles",
  "ceux", "celui", "quel", "quelle", "quels", "quelles",
  "a", "ai", "as", "ont", "avons", "avez", "suis", "es", "sommes",
  "êtes", "sont", "été", "eu", "avait", "avaient", "était", "étaient",
  "fais", "fait", "faisons", "faites", "faisait", "faisaient",
  "vais", "vas", "va", "allons", "allez", "vont", "allait", "allaient",
  "soit", "soient", "fût", "ait", "aient", "eût",
  "c", "m", "t", "qu",
]);

// Markers that indicate Québec / Canadian French usage.  We scan a sense's
// raw_glosses, tags, topics, and category names for these.
const QUEBEC_MARKERS = [
  "quebec", "québec", "canadian french", "canada", "acadian", "joual",
];

// We skip senses that are pure inflections (form-of) — Kaikki marks them
// explicitly via tags.
function isFormOfSense(sense) {
  if (sense.form_of && sense.form_of.length) return true;
  const tags = sense.tags || [];
  if (tags.includes("form-of")) return true;
  const g = (sense.glosses || [])[0] || "";
  if (/^(inflection of|plural of|feminine of|feminine singular of|masculine of)\b/i.test(g))
    return true;
  return false;
}

// ─── pack classification ───────────────────────────────────────────

// (topic-keyword → packId).  We match against word, glosses, and Wiktionary
// topics/categories.  First hit wins.
const PACK_RULES = [
  // Food & Groceries
  ["food-groceries", [
    "food", "fruit", "vegetable", "meat", "fish", "bread", "cheese",
    "drink", "beverage", "cooking", "kitchen", "cuisine", "grocery",
    "restaurant", "meal", "breakfast", "lunch", "dinner", "snack",
    "bakery", "pastry", "dessert", "sweet", "pasta", "rice", "soup",
    "salad", "wine", "beer", "coffee", "tea", "milk", "butter", "sugar",
    "salt", "spice", "herb", "sauce", "egg", "chicken", "pork", "beef",
  ]],
  // Healthcare & Body
  ["healthcare", [
    "medicine", "medical", "doctor", "hospital", "disease", "illness",
    "patient", "pharmacy", "prescription", "anatomy", "body part",
    "symptom", "pain", "blood", "surgery", "vaccine", "virus",
    "pregnancy", "dental", "nurse", "clinic", "ambulance",
  ]],
  // Workplace & Office
  ["work-office", [
    "work", "job", "career", "office", "company", "business",
    "employee", "employer", "salary", "wage", "meeting", "project",
    "interview", "résumé", "resume", "internship", "department",
    "manager", "director", "boss", "client", "contract", "strike",
    "union", "industry", "factory", "workshop",
  ]],
  // Housing & Apartment
  ["housing-apartment", [
    "house", "home", "apartment", "rent", "tenant", "landlord",
    "lease", "kitchen", "bedroom", "bathroom", "furniture",
    "plumbing", "heating", "ceiling", "floor", "wall", "door",
    "balcony", "basement", "garage", "moving",
  ]],
  // Healthcare/body overlap → body & clothing for body parts and clothes
  ["body-appearance", [
    "clothing", "garment", "shirt", "pants", "dress", "coat",
    "shoe", "hat", "glove", "sock", "skirt", "jacket", "tie",
    "underwear", "fabric", "wool", "leather", "cotton",
    "hair", "eye", "nose", "mouth", "tooth", "lip", "skin",
    "arm", "leg", "hand", "foot", "finger", "knee", "shoulder",
    "back", "chest", "belly", "neck", "ear",
    "tall", "short", "thin", "fat", "young", "old", "beautiful",
  ]],
  // Immigration & PR
  ["immigration-pr", [
    "immigration", "immigrant", "visa", "passport", "permit",
    "citizenship", "naturalization", "consulate", "embassy",
    "border", "customs", "refugee", "expatriate", "asylum",
  ]],
  // Social
  ["social-smalltalk", [
    "friend", "family", "relative", "parent", "sibling",
    "marriage", "wedding", "birthday", "party", "guest", "host",
    "greeting", "introduction", "conversation", "gossip",
    "compliment", "thanks", "welcome", "celebrate", "celebration",
  ]],
  // Emotions
  ["emotions", [
    "happy", "sad", "angry", "fear", "love", "hate", "joy", "sorrow",
    "worry", "anxious", "stress", "calm", "proud", "shy", "shame",
    "jealous", "surprised", "disappointed", "relieved", "grateful",
    "emotion", "feeling", "mood",
  ]],
  // Transport
  ["transport", [
    "car", "bus", "train", "subway", "metro", "tram", "plane",
    "airport", "station", "ticket", "drive", "driver", "road",
    "highway", "traffic", "parking", "fuel", "petrol", "tire",
    "engine", "wheel", "brake", "boat", "ship", "bike", "bicycle",
    "motorcycle", "truck",
  ]],
  // Shopping & Money
  ["shopping", [
    "shop", "store", "market", "buy", "sell", "purchase", "price",
    "money", "cash", "coin", "bill", "currency", "discount", "sale",
    "tax", "receipt", "invoice", "checkout", "cart", "credit",
    "debt", "loan", "bank", "account", "wallet",
  ]],
  // Weather
  ["weather", [
    "weather", "rain", "snow", "sun", "wind", "cloud", "storm",
    "fog", "frost", "ice", "thunder", "lightning", "hail",
    "temperature", "climate", "season", "spring", "summer",
    "autumn", "fall", "winter", "cold", "hot", "warm", "cool",
  ]],
  // Nature
  ["nature", [
    "tree", "flower", "forest", "mountain", "river", "lake", "sea",
    "ocean", "beach", "garden", "park", "animal", "dog", "cat",
    "bird", "fish", "insect", "horse", "cow", "sheep", "pig",
    "leaf", "stone", "rock", "earth", "soil", "plant", "wildlife",
    "ecosystem", "environment",
  ]],
  // Education
  ["education", [
    "school", "university", "college", "class", "course", "student",
    "teacher", "professor", "learn", "study", "exam", "test",
    "diploma", "degree", "lesson", "library", "book", "notebook",
    "pen", "pencil", "research", "thesis", "homework",
  ]],
  // Tech
  ["technology", [
    "computer", "internet", "email", "website", "software",
    "application", "screen", "keyboard", "mouse", "network",
    "data", "file", "phone", "smartphone", "tablet", "battery",
    "camera", "video", "photo", "digital", "online", "download",
    "upload", "install", "program", "code", "algorithm",
  ]],
  // Legal & Government
  ["legal-admin", [
    "law", "legal", "court", "judge", "lawyer", "police", "crime",
    "criminal", "trial", "prison", "fine", "tax", "insurance",
    "contract", "signature", "notary", "government", "minister",
    "election", "vote", "politics", "constitution", "regulation",
  ]],
  // Travel
  ["travel", [
    "travel", "tourist", "tourism", "hotel", "reservation",
    "booking", "luggage", "suitcase", "guide", "museum",
    "monument", "excursion", "souvenir", "itinerary", "destination",
    "cruise", "camping", "hiking", "adventure",
  ]],
  // Time & Dates
  ["time-schedule", [
    "monday", "tuesday", "wednesday", "thursday", "friday",
    "saturday", "sunday", "january", "february", "march", "april",
    "june", "july", "august", "september", "october", "november",
    "december", "calendar", "schedule", "clock", "watch", "second",
    "century", "decade", "early", "late", "soon", "duration",
    "deadline", "punctual", "daily", "weekly", "monthly", "yearly",
  ]],
];

// Build word-boundary regex per pack once.
const PACK_REGEXES = PACK_RULES.map(([packId, keywords]) => [
  packId,
  new RegExp(`\\b(?:${keywords.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})\\b`, "i"),
]);

// Score each pack by how many distinct keyword hits it gets, then pick the
// top-scoring one. Common verbs, conjunctions, etc. usually get zero hits and
// fall back to "daily-essentials".
function classifyPack(entry) {
  // Top frequency words (the, of, and, do, make, …) are always
  // daily-essentials — they're functional, not topical.
  if (entry.rank < 100) return "daily-essentials";

  const englishHaystack = entry.english.toLowerCase();
  const topicsHaystack = (entry.topics || []).join(" ").toLowerCase();
  const categoriesHaystack = (entry.categories || []).join(" ").toLowerCase();

  let bestPack = "daily-essentials";
  let bestScore = 0;
  for (const [packId, regex] of PACK_REGEXES) {
    let score = 0;
    if (regex.test(englishHaystack)) score += 3; // gloss match = high signal
    if (regex.test(topicsHaystack)) score += 2;
    if (regex.test(categoriesHaystack)) score += 1;
    if (score > bestScore) {
      bestScore = score;
      bestPack = packId;
    }
  }
  return bestScore >= 2 ? bestPack : "daily-essentials";
}

const PACK_TAG_MAP = {
  "daily-essentials": ["daily-life"],
  "food-groceries": ["food"],
  "healthcare": ["healthcare"],
  "work-office": ["work"],
  "housing-apartment": ["housing"],
  "immigration-pr": ["immigration", "bureaucracy"],
  "social-smalltalk": ["social"],
  "emotions": ["emotions"],
  "transport": ["transport"],
  "shopping": ["shopping"],
  "weather": ["weather"],
  "nature": ["nature"],
  "education": ["education"],
  "technology": ["technology"],
  "legal-admin": ["bureaucracy"],
  "travel": ["travel"],
  "time-schedule": ["daily-life"],
  "body-appearance": ["daily-life"],
  "quebec-expressions": ["quebec", "colloquial"],
};

// ─── main ──────────────────────────────────────────────────────────

log("=".repeat(64));
log("  BeauVocab vocabulary pipeline");
log("=".repeat(64));

// 1. Frequency list
log("\n[1/4] Loading Hermit Dave frequency list (OpenSubtitles 2018)…");
const freqPath = await download(FREQ_URL, path.join(CACHE, "fr_50k.txt"), {
  force: REFRESH,
});
const freqRank = new Map();
{
  const text = await fsp.readFile(freqPath, "utf-8");
  let i = 0;
  for (const line of text.split("\n")) {
    const [word, count] = line.trim().split(" ");
    if (!word || !count) continue;
    if (word.length < 2) continue;
    if (!/^[a-zàâäéèêëîïôöùûüÿœæç-]+$/i.test(word)) continue;
    if (STOP_WORDS.has(word.toLowerCase())) continue;
    freqRank.set(word.toLowerCase(), i++);
    if (freqRank.size >= 25000) break;
  }
}
log(`  kept ${freqRank.size} ranked surface forms`);

// 2. Curated words to skip (handled by hand-written vocab.ts)
log("\n[2/4] Loading curated French words (will be preserved, not duplicated)…");
const curatedSet = new Set();
{
  const ts = await fsp.readFile(CURATED_TS, "utf-8");
  for (const m of ts.matchAll(/french:\s*"([^"]+)"/g)) {
    curatedSet.add(m[1].toLowerCase());
    // Some curated entries have leading articles like "un foo" — also skip
    // the bare noun so we don't add a duplicate.
    const stripped = m[1].toLowerCase().replace(/^(le |la |l'|les |un |une |des |d')/, "");
    if (stripped !== m[1].toLowerCase()) curatedSet.add(stripped);
  }
}
log(`  ${curatedSet.size} curated french strings (bare + with-article)`);

// 3. Kaikki dump
log("\n[3/4] Loading Kaikki English-Wiktionary French dump…");
const kaikkiPath = await download(
  KAIKKI_URL,
  path.join(CACHE, "kaikki-french.jsonl"),
  { force: REFRESH }
);

const ALLOWED_POS = new Set([
  "noun", "verb", "adj", "adv", "intj", "phrase", "prep",
  "conj", "num", "pron", "det", "proverb",
]);

const POS_LABEL = {
  noun: "noun",
  verb: "verb",
  adj: "adjective",
  adv: "adverb",
  intj: "interjection",
  phrase: "phrase",
  prep: "preposition",
  conj: "conjunction",
  num: "number",
  pron: "pronoun",
  det: "determiner",
  proverb: "proverb",
};

const TYPE_FROM_POS = (p) =>
  p === "phrase" || p === "intj" || p === "proverb" ? "expression" : "word";

// Aggregate all senses for the same word+pos pair: Kaikki sometimes splits
// senses across multiple JSON lines (one per sense or homograph).
const accumulator = new Map(); // key = "word|pos"

const stream = fs.createReadStream(kaikkiPath, { encoding: "utf-8" });
const rl = readline.createInterface({ input: stream, crlfDelay: Infinity });

let scanned = 0;
let kept = 0;

for await (const line of rl) {
  scanned++;
  if (!line) continue;
  if (scanned % 50000 === 0) {
    process.stdout.write(`\r  scanning ${scanned.toLocaleString()} lines…`);
  }
  let entry;
  try {
    entry = JSON.parse(line);
  } catch {
    continue;
  }
  if (entry.lang !== "French") continue;
  if (!entry.word) continue;
  if (!ALLOWED_POS.has(entry.pos)) continue;

  const wordLower = entry.word.toLowerCase();
  // Filter by frequency: require either appearing in top frequency list OR
  // (for multi-word phrases) at least one component being frequent.
  const freqRankVal = freqRank.get(wordLower);
  const isMultiWord = /\s/.test(entry.word);
  if (!isMultiWord && freqRankVal === undefined) continue;
  if (curatedSet.has(wordLower)) continue;
  // Skip proper-noun-like entries (capitalized non-sentence-start)
  if (/^[A-Z]/.test(entry.word) && !isMultiWord) continue;
  // Skip hyphenated compounds shorter than the threshold; these are usually
  // niche.
  if (entry.word.length < 2) continue;
  // Skip if all senses are inflections of another word.
  const meaningSenses = (entry.senses || []).filter((s) => !isFormOfSense(s));
  if (meaningSenses.length === 0) continue;

  const key = `${wordLower}|${entry.pos}`;
  const existing = accumulator.get(key);
  if (existing) {
    existing.senses.push(...meaningSenses);
    continue;
  }
  accumulator.set(key, {
    french: entry.word,
    pos: entry.pos,
    rank: freqRankVal ?? 30000 + accumulator.size,
    senses: meaningSenses,
    headExpansion: entry.head_templates?.[0]?.expansion || "",
    ipa: entry.sounds?.find((s) => s.ipa)?.ipa || "",
  });
  kept++;
}
process.stdout.write("\n");
log(`  scanned ${scanned.toLocaleString()} entries, kept ${kept.toLocaleString()} candidate word/pos rows`);

// 4. Build VocabItems
log("\n[4/4] Building vocabulary items…");

function detectGender(entry) {
  // Try sense tags first (most reliable for nouns)
  for (const s of entry.senses) {
    const t = s.tags || [];
    const hasM = t.includes("masculine");
    const hasF = t.includes("feminine");
    if (hasM && hasF) return "mf";
    if (hasM) return "m";
    if (hasF) return "f";
  }
  // Fall back to head expansion: "chien m (plural chiens, …)" or "table f"
  const exp = entry.headExpansion;
  if (/\bm\b\s*\(/i.test(exp) || /\sm\s*$/.test(exp)) return "m";
  if (/\bf\b\s*\(/i.test(exp) || /\sf\s*$/.test(exp)) return "f";
  return "";
}

// Returns true if the entry's senses indicate a plural-only form (we should
// not attach a singular article).
function isPluralOnly(entry) {
  let plural = false;
  let singular = false;
  for (const s of entry.senses) {
    const t = s.tags || [];
    if (t.includes("plural")) plural = true;
    if (t.includes("singular")) singular = true;
  }
  return plural && !singular;
}

function detectQuebec(entry) {
  for (const s of entry.senses) {
    const haystack = [
      ...(s.tags || []),
      ...(s.raw_tags || []),
      ...(s.topics || []),
      ...((s.categories || []).map((c) => c.name || "")),
      s.raw_glosses?.[0] || "",
    ]
      .join(" ")
      .toLowerCase();
    for (const m of QUEBEC_MARKERS) {
      if (haystack.includes(m)) return true;
    }
  }
  return false;
}

function pickBestExample(entry) {
  // Score every candidate example, then return the highest-scoring one. This
  // tends to surface short, standard-French sentences over long news quotes
  // or heavy dialect passages.
  const stem = entry.french.toLowerCase().slice(0, Math.max(3, entry.french.length - 2));
  let best = null;
  let bestScore = -1;
  for (const s of entry.senses) {
    for (const ex of s.examples || []) {
      const text = (ex.text || "").trim();
      const eng = (ex.english || ex.translation || "").trim();
      if (!text || !eng) continue;
      if (text.length > 140) continue;
      if (!text.toLowerCase().includes(stem)) continue;
      // Skip "collocation" snippets (just word pairs, not real sentences).
      if ((ex.tags || []).includes("collocation") && !/[.!?]/.test(text)) continue;
      // Skip overtly dialectal / phonetic-spelling examples.
      if (/[èà]?\b(t'ara|j'l'ava|messemb'|y'a|c'tait)\b/i.test(text)) continue;
      let score = 100;
      // Prefer 4-12 word sentences with proper sentence-ending punctuation.
      const words = text.split(/\s+/).length;
      if (words < 3) score -= 20;
      if (words > 15) score -= 30;
      if (/[.!?]$/.test(text)) score += 10;
      // Penalize very long English translations.
      if (eng.length > text.length * 1.6) score -= 10;
      // Slight bonus for examples coming from earlier (more central) senses.
      score -= entry.senses.indexOf(s);
      if (score > bestScore) {
        bestScore = score;
        best = { text, english: eng };
      }
    }
  }
  return best;
}

function pickEnglish(entry) {
  // Take up to 3 short, distinct glosses across non-form-of senses.
  const seen = new Set();
  const out = [];
  for (const s of entry.senses) {
    if (isFormOfSense(s)) continue;
    for (const raw of s.glosses || []) {
      const g = cleanGloss(raw)
        .replace(/^\s*(a|an|the|to)\s+/i, "") // strip leading "a/the/to"
        .replace(/\s*\(.*?\)\s*/g, " ") // drop parentheticals
        .replace(/\s+/g, " ")
        .trim()
        .toLowerCase();
      if (!g || g.length > 60) continue;
      if (g.split(" ").length > 6) continue;
      if (seen.has(g)) continue;
      seen.add(g);
      out.push(g);
      if (out.length >= 3) break;
    }
    if (out.length >= 3) break;
  }
  return out;
}

function bandFromRank(rank) {
  if (rank < 1500) return "beginner";
  if (rank < 4000) return "intermediate";
  return "advanced";
}

const items = [];
for (const entry of accumulator.values()) {
  const englishParts = pickEnglish(entry);
  if (englishParts.length === 0) continue;
  const english = englishParts.slice(0, 2).join(" / ");
  if (english.length < 2) continue;
  // Skip useless "see X" or "form of X" leakage.
  if (/^(see |compare |variant of |alternative form of )/i.test(english)) continue;

  const isQuebec = detectQuebec(entry);
  const gender = entry.pos === "noun" ? detectGender(entry) : "";
  const example = pickBestExample(entry);
  const ipa = entry.ipa;

  // Pack assignment
  const topics = [
    ...new Set(entry.senses.flatMap((s) => s.topics || [])),
  ];
  const categories = [
    ...new Set(
      entry.senses.flatMap((s) =>
        (s.categories || []).map((c) => c.name || "")
      )
    ),
  ];
  const packId = isQuebec
    ? "quebec-expressions"
    : classifyPack({
        rank: entry.rank,
        french: entry.french,
        english,
        topics,
        categories,
      });

  // For nouns, expose with article so learners memorize gender. Skip if the
  // entry is a plural-only form (we'd produce nonsense like "une vues").
  let display = entry.french;
  if (entry.pos === "noun" && !isPluralOnly(entry)) {
    if (gender === "m") display = `un ${entry.french}`;
    else if (gender === "f") display = `une ${entry.french}`;
  }

  items.push({
    id: makeId(`${entry.pos}:${entry.french}`),
    french: display,
    english,
    type: TYPE_FROM_POS(entry.pos),
    rank: entry.rank,
    difficultyBand: bandFromRank(entry.rank),
    tags: PACK_TAG_MAP[packId] || ["daily-life"],
    isQuebec,
    ...(example && {
      example: example.text,
      exampleTranslation: example.english,
    }),
    packId,
    pos: POS_LABEL[entry.pos] || "",
    ...(gender && { gender }),
    ...(ipa && { ipa }),
  });
}

// Order by rank, dedupe by french string (prefer the higher-ranked = more frequent),
// then cap at LIMIT.
items.sort((a, b) => a.rank - b.rank);
const seenFrench = new Set();
const final = [];
for (const it of items) {
  const key = it.french.toLowerCase();
  if (seenFrench.has(key)) continue;
  seenFrench.add(key);
  final.push(it);
  if (final.length >= LIMIT) break;
}

log(`  built ${final.length} items (capped at ${LIMIT})`);

// Per-band split
const bands = { beginner: [], intermediate: [], advanced: [] };
const packCounts = {};
for (const it of final) {
  bands[it.difficultyBand].push(it);
  packCounts[it.packId] = (packCounts[it.packId] || 0) + 1;
}

for (const [name, list] of Object.entries(bands)) {
  const file = path.join(OUT, `words-${name}.json`);
  await fsp.writeFile(file, JSON.stringify(list));
  const sizeKB = (fs.statSync(file).size / 1024).toFixed(0);
  log(`  ${path.basename(file)}: ${list.length} items (${sizeKB} KB)`);
}

const meta = {
  totalGenerated: final.length,
  bands: {
    beginner: bands.beginner.length,
    intermediate: bands.intermediate.length,
    advanced: bands.advanced.length,
  },
  packCounts,
  source: {
    frequency: "Hermit Dave / OpenSubtitles 2018 fr_50k",
    dictionary: "kaikki.org English-Wiktionary French (extracted 2026-03-25)",
  },
  generatedAt: new Date().toISOString(),
};
await fsp.writeFile(
  path.join(OUT, "metadata.json"),
  JSON.stringify(meta, null, 2)
);

log("\nPack distribution:");
const sortedPacks = Object.entries(packCounts).sort((a, b) => b[1] - a[1]);
for (const [pack, count] of sortedPacks) {
  log(`  ${pack.padEnd(22)} ${count}`);
}
log(`\nDone. Total generated vocab: ${final.length}`);
log(`(Curated hand-written entries are kept separately: ${curatedSet.size / 2} ish)`);
