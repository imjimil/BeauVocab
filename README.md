# ⚜️ BeauVocab

<img src="./public/icon-192.png" alt="BeauVocab Icon" width="120" height="120" align="right" style="border-radius: 20px;" />

A beautiful, mobile-first French vocabulary Progressive Web App (PWA) specifically designed for life in **Québec**. Built with an intelligent spaced repetition system (SRS), fluid micro-animations, and a hand-curated word set focused on real-world needs — immigration, work, housing, healthcare, daily life, and uniquely Québécois expressions.

No accounts. No servers. Everything runs strictly locally on your device.

## ✨ Features

- **Spaced Repetition (SRS)** — An SM-2 inspired algorithm that adapts to how well you know each word, optimizing your learning curve.
- **~8,800 Word Library** — A two-tier vocabulary: ~800 hand-curated entries for the highest-quality Québec-focused content, plus ~8,000 generated entries pulled from a real Wiktionary data dump (see *Data Pipeline* below). Every entry has English glosses, IPA pronunciation, part-of-speech, gender (for nouns), and frequency-rank-based difficulty banding.
- **Strictly Québec-Focused** — Wiktionary's Québec/Canadian-French sense tags are detected automatically, surfacing colloquial terms like *char*, *dépanneur*, *pantoute*, *poudrerie*, *infonuagique*. The pipeline currently flags **~220 Québec-tagged words** (handpicked + auto-detected).
- **19 Targeted Topic Packs** — Daily Essentials, Workplace, Immigration & PR, Housing, Healthcare, Food, Social, Québec Expressions, Emotions, Transport, Shopping, Weather, Nature, Education, Tech, Legal & Government, Travel, Body & Clothing, Time & Dates.
- **Global Browse** — Search the entire ~8,800-word library at once, filter by pack, level, status (new / learning / mastered), or Québec-only. Build your own ad-hoc review session from any selection.
- **Real Wiktionary Examples** — Generated entries surface authentic example sentences (with English translations) directly from Wiktionary, never auto-generated templates.
- **Bite-Sized Sessions** — Configurable session lengths (default 12 cards) with optional auto-reveal for rapid learning.
- **Offline-First PWA** — Installable to your home screen on iOS and Android. No internet connection required after the first load.
- **Habit Tracking** — Local streak tracking to build a consistent daily learning habit.
- **Progress Tracking** — Per-pack learned and mastered counts visualized with clean progress rings.

## 🛠 Tech Stack

BeauVocab is built on a modern web stack designed for performance:
- **Framework:** Next.js 16 (App Router) + TypeScript
- **Styling:** Tailwind CSS v4
- **Animations:** Framer Motion
- **State Management:** Zustand
- **Persistence:** LocalStorage
- **PWA:** `next-pwa` (with tailored offline caching and standard maskable app icons)

## 🚀 Getting Started

```bash
# Install dependencies
npm install

# Start the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) on your phone or browser. You can also "Add to Home Screen" to install it as a standalone app!

## 📁 Project Architecture

```
BeauVocab/
├── src/
│   ├── app/                    # Next.js App Router (Home, Session, Packs, Browse, Settings)
│   ├── components/             # Modular UI elements (WordCard, PackWordList, ProgressRing)
│   ├── data/
│   │   ├── vocab.ts            # ~800 hand-curated Québec-focused entries
│   │   ├── packs.ts            # Topic-pack definitions
│   │   └── generated/          # Auto-generated dataset (~8,000 entries)
│   │       ├── words-beginner.json      # rank < 1500
│   │       ├── words-intermediate.json  # rank 1500–4000
│   │       ├── words-advanced.json      # rank > 4000
│   │       └── metadata.json
│   └── lib/                    # SRS engine, LocalStorage, Zustand store, types, content loader
├── scripts/
│   └── build-vocab.mjs         # Vocabulary pipeline (run with `npm run build:vocab`)
└── public/                     # PWA assets (app icons, manifest, service worker)
```

The vocabulary loader (`src/lib/content.ts`) merges the curated list with the generated bands at runtime. Pack counts and word totals are computed dynamically.

## 🧪 Data Pipeline

The ~8,000 generated entries come from a Node.js pipeline that joins two open machine-readable datasets:

1. **[Hermit Dave's OpenSubtitles 2018 frequency list](https://github.com/hermitdave/FrequencyWords)** — ranks the top 50,000 French words by usage in real subtitles. We use the rank to assign a difficulty band and to filter out vanishingly-rare entries.
2. **[Kaikki.org English-Wiktionary French extract](https://kaikki.org/dictionary/French/)** — a structured JSONL dump of every French entry on the English Wiktionary, with English glosses, IPA, gender, real example sentences, and per-sense `Quebec` / `Canadian French` tags.

The pipeline:

- Downloads both sources (cached in `scripts/.cache/` after the first run; the Wiktionary dump is ~486 MB).
- Streams the dump line-by-line, keeping only entries that match a top-frequency lemma and have at least one non-inflection sense.
- Joins gloss, IPA, gender, examples, and Québec-tag detection into a clean `VocabItem`.
- Skips any French word that's already in the hand-curated set, so `vocab.ts` always wins for top-quality entries.
- Auto-classifies entries into topic packs using a scored keyword match against glosses and Wiktionary topic tags; falls back to `daily-essentials` when there is no strong topical signal.

To regenerate:

```bash
npm run build:vocab            # uses cached source files (fast, ~10s)
npm run build:vocab:refresh    # re-download source dumps (slow first-time)
```

Output is written to `src/data/generated/words-{band}.json` plus `metadata.json`. These files are committed so the app works without ever needing to rebuild — the pipeline is purely a one-time content-generation step.

## 📜 License

MIT License. Free to use and modify for your own learning projects!
