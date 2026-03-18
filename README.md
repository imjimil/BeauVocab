# ⚜️ BeauVocab

<img src="./public/icon-192.png" alt="BeauVocab Icon" width="120" height="120" align="right" style="border-radius: 20px;" />

A beautiful, mobile-first French vocabulary Progressive Web App (PWA) specifically designed for life in **Québec**. Built with an intelligent spaced repetition system (SRS), fluid micro-animations, and a curated word set focused on real-world needs — immigration, work, housing, healthcare, daily life, and uniquely Québécois expressions.

No accounts. No servers. Everything runs strictly locally on your device.

## ✨ Features

- **Spaced Repetition (SRS)** — An SM-2 inspired algorithm that adapts to how well you know each word, optimizing your learning curve.
- **Curated & Generated Vocabulary** — A meticulously curated core set, supplemented by automatically generated frequency bands (Beginner, Intermediate, Advanced) up to 5,000 words.
- **Strictly Québec-Focused** — Learn colloquial terms like *char*, *dépanneur*, *pantoute*, alongside cultural notes essential for integration.
- **Targeted Topic Packs** — Master vocabulary for specific life events: Daily Essentials, Work, Immigration & PR, Housing, Healthcare, Food, Social, and more.
- **Bite-Sized Sessions** — Configurable session lengths (default 12 cards) with optional auto-reveal for rapid learning.
- **Offline-First PWA** — Installable to your home screen on iOS and Android. No internet connection required after the first load.
- **Habit Tracking** — Local streak tracking to build a consistent daily learning habit.
- **Progress Tracking** — Per-pack learned and mastered counts visualized with clean progress rings.
- **List View & Ad-Hoc Reviews** — Browse words in each pack, filter by status, and instantly spin up quick ad-hoc review sessions for specific words.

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
│   ├── app/          # Next.js App Router (Home, Session, Packs, Settings)
│   ├── components/   # Modular UI elements (WordCard, PackWordList, ProgressRing)
│   ├── data/         # Curated vocabulary lists & generated JSON bundles
│   ├── hooks/        # Custom React hooks
│   └── lib/          # Core Logic: SRS engine, LocalStorage, Zustand Store, Types
├── public/           # PWA Assets (App Icons, Manifest, Service Worker)
└── scripts/          # Automated data pipelines and auditing
    ├── build-vocab.py      # Combines Lexique3 and Word2Word to generate the 5k vocab DB
    └── audit-examples.mjs  # Automated quality checker for translated example sentences (Deprecated - used only once to audit the generated vocab)
```

## 📜 License

MIT License. Free to use and modify for your own learning projects!
