import fs from "node:fs/promises";
import path from "node:path";
import process from "node:process";

const ROOT = process.cwd();
const GENERATED_DIR = path.join(ROOT, "src", "data", "generated");
const REPORT_DIR = path.join(ROOT, "scripts", "reports");

function safeJsonParse(text, fileLabel) {
  try {
    return JSON.parse(text);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    throw new Error(`Failed to parse JSON for ${fileLabel}: ${msg}`);
  }
}

function normalize(s) {
  return String(s ?? "").trim();
}

function countRegex(re, s) {
  const m = s.match(re);
  return m ? m.length : 0;
}

function englishyScore(s) {
  // Very lightweight heuristic — flags sentences that look more English than French.
  const lower = s.toLowerCase();
  const hits = [
    /\b(the|and|or|but|because|this|that|these|those)\b/g,
    /\b(i|you|we|they|he|she|it|my|your|our|their)\b/g,
    /\b(is|are|was|were|be|been|being|have|has|had)\b/g,
    /\b(do|does|did|don't|doesn't|didn't)\b/g,
  ].reduce((sum, re) => sum + countRegex(re, lower), 0);

  // French signals that reduce likelihood
  const frenchSignals = [
    /[àâçéèêëîïôùûüÿœæ]/g,
    /\b(je|tu|il|elle|on|nous|vous|ils|elles)\b/g,
    /\b(ne|pas|plus|jamais|rien|personne)\b/g,
    /\b(que|qui|quoi|dont|où)\b/g,
    /\b(est|suis|es|sommes|êtes|sont|ai|as|a|avons|avez|ont)\b/g,
  ].reduce((sum, re) => sum + countRegex(re, lower), 0);

  return Math.max(0, hits - frenchSignals);
}

function analyzeItem(item) {
  const french = normalize(item?.french);
  const example = normalize(item?.example);
  const translation = normalize(item?.exampleTranslation);

  const reasons = [];

  if (!example) reasons.push("missing_example");
  if (!translation) reasons.push("missing_translation");

  if (example) {
    if (example.length < 6) reasons.push("example_too_short");
    if (/[“”]/.test(example)) reasons.push("curly_quotes");
    if (/""/.test(example) || /''/.test(example)) reasons.push("double_quotes");
    if (/\s{2,}/.test(example)) reasons.push("double_space");
    if (/(undefined|null)\b/i.test(example)) reasons.push("contains_undefined_null");
    if (/^[a-z0-9 ,.'-]+$/i.test(example)) {
      // All-ascii can still be French, but often indicates poor generation.
      const score = englishyScore(example);
      if (score >= 2) reasons.push("looks_english");
    }
    if (!/[.!?…]$/.test(example) && example.length > 24) {
      reasons.push("no_terminal_punctuation");
    }
  }

  if (translation) {
    if (translation.length < 6) reasons.push("translation_too_short");
    if (/(undefined|null)\b/i.test(translation)) reasons.push("translation_contains_undefined_null");
  }

  // Weak alignment signal: if translation literally contains the French word, maybe it's wrong.
  if (french && translation) {
    const f = french.toLowerCase();
    const t = translation.toLowerCase();
    if (f.length >= 4 && t.includes(f)) reasons.push("translation_contains_french");
  }

  return { reasons };
}

async function listGeneratedWordFiles() {
  let entries = [];
  try {
    entries = await fs.readdir(GENERATED_DIR, { withFileTypes: true });
  } catch {
    return [];
  }
  return entries
    .filter((e) => e.isFile() && /^words-.*\.json$/.test(e.name))
    .map((e) => path.join(GENERATED_DIR, e.name))
    .sort();
}

async function main() {
  const files = await listGeneratedWordFiles();
  if (files.length === 0) {
    console.error(`No generated word files found in ${GENERATED_DIR}`);
    process.exitCode = 1;
    return;
  }

  const findings = [];
  let scanned = 0;

  for (const filePath of files) {
    const raw = await fs.readFile(filePath, "utf8");
    const items = safeJsonParse(raw, path.relative(ROOT, filePath));
    if (!Array.isArray(items)) {
      throw new Error(
        `${path.relative(ROOT, filePath)} did not contain a JSON array`
      );
    }

    for (const item of items) {
      scanned += 1;
      const { reasons } = analyzeItem(item);
      if (reasons.length === 0) continue;

      findings.push({
        file: path.relative(ROOT, filePath),
        id: item?.id ?? null,
        french: item?.french ?? "",
        english: item?.english ?? "",
        example: item?.example ?? "",
        exampleTranslation: item?.exampleTranslation ?? "",
        reasons,
      });
    }
  }

  await fs.mkdir(REPORT_DIR, { recursive: true });

  const outJson = path.join(REPORT_DIR, "example-audit.json");
  await fs.writeFile(
    outJson,
    JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        scannedItems: scanned,
        flaggedItems: findings.length,
        findings,
      },
      null,
      2
    ),
    "utf8"
  );

  const outCsv = path.join(REPORT_DIR, "example-audit.csv");
  const header = [
    "file",
    "id",
    "french",
    "english",
    "example",
    "exampleTranslation",
    "reasons",
  ];
  const esc = (v) => `"${String(v ?? "").replaceAll('"', '""')}"`;
  const rows = findings.map((f) =>
    [
      f.file,
      f.id,
      f.french,
      f.english,
      f.example,
      f.exampleTranslation,
      f.reasons.join("|"),
    ]
      .map(esc)
      .join(",")
  );
  await fs.writeFile(outCsv, [header.join(","), ...rows].join("\n"), "utf8");

  console.log(
    `Audit complete: scanned ${scanned} items; flagged ${findings.length}.`
  );
  console.log(`Wrote ${path.relative(ROOT, outJson)}`);
  console.log(`Wrote ${path.relative(ROOT, outCsv)}`);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exitCode = 1;
});

