# BeauVocab

A mobile-first French vocabulary web app designed for life in Québec. Built with spaced repetition, playful micro-animations, and a curated word set focused on what you actually need — immigration, work, housing, healthcare, daily life, and uniquely Québécois expressions.

No accounts. No servers. Everything runs locally.

## Features

- **Spaced Repetition** — SM-2 inspired algorithm adapts to how well you know each word
- **Curated + Generated Vocabulary** — Core curated set plus auto-generated bands (beginner / intermediate / advanced)
- **Québec-Focused** — Includes colloquial terms like *char*, *dépanneur*, *pantoute*, and cultural notes
- **Topic Packs** — Daily Essentials, Work, Immigration & PR, Housing, Healthcare, Food, Social, and more
- **Short Sessions** — 12 cards per session by default, configurable, with optional auto-reveal
- **Streak Tracking** — Local streak counter to build a daily habit
- **Offline-Ready** — All data stored in localStorage
- **Pack Progress** — Per-pack learned/mastered counts and progress bars
- **List View & Mini Sessions** — Browse words in each pack, filter by status, and spin up ad‑hoc review sessions from a list

## Tech Stack

- **Next.js 16** + TypeScript
- **Tailwind CSS v4** for styling
- **Framer Motion** for animations
- **Zustand** for state management
- **localStorage** for persistence

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) on your phone or browser.

## Project Structure

```
src/
├── app/          # Next.js pages (Home, Session, Packs, Pack Detail, Settings)
├── components/   # UI components (WordCard, PackCard, PackWordList, DifficultyButtons, etc.)
├── data/         # Curated vocabulary, generated word bands, pack definitions
├── hooks/        # Custom React hooks
└── lib/          # SRS engine, storage layer, content helpers, Zustand store, types
scripts/
└── audit-examples.mjs  # Heuristic checker for low-quality example sentences in generated vocab (Deprecated - used only once to audit the generated vocab)
```
