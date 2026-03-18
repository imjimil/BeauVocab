# BeauVocab

A mobile-first French vocabulary web app designed for life in Québec. Built with spaced repetition, playful micro-animations, and a curated word set focused on what you actually need — immigration, work, housing, healthcare, daily life, and uniquely Québécois expressions.

No accounts. No servers. Everything runs locally.

## Features

- **Spaced Repetition** — SM-2 inspired algorithm adapts to how well you know each word
- **94 Curated Words & Expressions** — Intermediate-level vocabulary across 8 topic packs
- **Québec-Focused** — Includes colloquial terms like *char*, *dépanneur*, *pantoute*, and cultural notes
- **Topic Packs** — Daily Essentials, Work, Immigration & PR, Housing, Healthcare, Food, Social, Québec Expressions
- **Short Sessions** — 12 cards per session by default, configurable
- **Streak Tracking** — Local streak counter to build a daily habit
- **Offline-Ready** — All data stored in localStorage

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
├── app/          # Next.js pages (Home, Session, Packs, Settings)
├── components/   # UI components (WordCard, PackCard, DifficultyButtons, etc.)
├── data/         # Curated vocabulary and pack definitions
├── hooks/        # Custom React hooks
└── lib/          # SRS engine, storage layer, Zustand store, types
```
