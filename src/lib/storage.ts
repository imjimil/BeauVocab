import { ReviewState, UserSettings, StreakData } from "@/lib/types";

const STORAGE_VERSION = "v1";
const PREFIX = `beauvocab:${STORAGE_VERSION}`;

const KEYS = {
  reviewStates: `${PREFIX}:reviewStates`,
  settings: `${PREFIX}:settings`,
  streak: `${PREFIX}:streak`,
} as const;

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

function getJSON<T>(key: string, fallback: T): T {
  if (!isBrowser()) return fallback;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function setJSON<T>(key: string, value: T): void {
  if (!isBrowser()) return;
  localStorage.setItem(key, JSON.stringify(value));
}

// ── Review States ─────────────────────────────────────────────────

export function getAllReviewStates(): Record<string, ReviewState> {
  return getJSON<Record<string, ReviewState>>(KEYS.reviewStates, {});
}

export function getReviewState(wordId: string): ReviewState | null {
  const states = getAllReviewStates();
  return states[wordId] ?? null;
}

export function saveReviewState(state: ReviewState): void {
  const states = getAllReviewStates();
  states[state.wordId] = state;
  setJSON(KEYS.reviewStates, states);
}

export function saveAllReviewStates(states: Record<string, ReviewState>): void {
  setJSON(KEYS.reviewStates, states);
}

// ── Settings ──────────────────────────────────────────────────────

const DEFAULT_SETTINGS: UserSettings = {
  dailyNewWords: 5,
  dailyReviews: 15,
  includeQuebecSlang: true,
  sessionSize: 12,
  soundEnabled: true,
  hapticEnabled: true,
  autoReveal: false,
};

export function getSettings(): UserSettings {
  const stored = getJSON<Partial<UserSettings>>(KEYS.settings, {});
  return { ...DEFAULT_SETTINGS, ...stored };
}

export function saveSettings(settings: UserSettings): void {
  setJSON(KEYS.settings, settings);
}

// ── Streak ────────────────────────────────────────────────────────

const DEFAULT_STREAK: StreakData = {
  currentStreak: 0,
  longestStreak: 0,
  lastSessionDate: null,
  totalWordsLearned: 0,
  totalSessions: 0,
};

export function getStreak(): StreakData {
  return getJSON<StreakData>(KEYS.streak, DEFAULT_STREAK);
}

export function saveStreak(streak: StreakData): void {
  setJSON(KEYS.streak, streak);
}

function toDateString(date: Date): string {
  return date.toISOString().split("T")[0];
}

export function recordSession(wordsReviewed: number): StreakData {
  const streak = getStreak();
  const today = toDateString(new Date());
  const yesterday = toDateString(
    new Date(Date.now() - 24 * 60 * 60 * 1000)
  );

  let newCurrentStreak = streak.currentStreak;

  if (streak.lastSessionDate === today) {
    // Already recorded today, just increment stats
  } else if (streak.lastSessionDate === yesterday) {
    newCurrentStreak += 1;
  } else if (streak.lastSessionDate === null) {
    newCurrentStreak = 1;
  } else {
    newCurrentStreak = 1;
  }

  const updated: StreakData = {
    currentStreak: newCurrentStreak,
    longestStreak: Math.max(streak.longestStreak, newCurrentStreak),
    lastSessionDate: today,
    totalWordsLearned: streak.totalWordsLearned + wordsReviewed,
    totalSessions: streak.totalSessions + 1,
  };

  saveStreak(updated);
  return updated;
}

// ── Reset ─────────────────────────────────────────────────────────

export function clearAllData(): void {
  if (!isBrowser()) return;
  Object.values(KEYS).forEach((key) => localStorage.removeItem(key));
}
