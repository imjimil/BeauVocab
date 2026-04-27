export type WordType = "word" | "expression";
export type DifficultyBand = "beginner" | "intermediate" | "advanced";
export type Rating = "again" | "hard" | "good" | "easy";

export type Tag =
  | "daily-life"
  | "work"
  | "immigration"
  | "housing"
  | "healthcare"
  | "bureaucracy"
  | "food"
  | "social"
  | "colloquial"
  | "transport"
  | "shopping"
  | "weather"
  | "emotions"
  | "quebec"
  | "education"
  | "nature"
  | "technology"
  | "travel";

export interface VocabItem {
  id: string;
  french: string;
  english: string;
  type: WordType;
  rank: number;
  difficultyBand: DifficultyBand;
  tags: Tag[];
  isQuebec: boolean;
  example?: string;
  exampleTranslation?: string;
  packId: string;
  hint?: string;
  pos?: string;
  gender?: "m" | "f" | "mf" | "";
  ipa?: string;
}

export interface Pack {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  itemCount: number;
}

export interface ReviewState {
  wordId: string;
  interval: number;
  repetitions: number;
  easeFactor: number;
  nextReviewAt: number;
  streak: number;
  lastRating: Rating | null;
  lastReviewedAt: number | null;
}

export interface UserSettings {
  dailyNewWords: number;
  dailyReviews: number;
  includeQuebecSlang: boolean;
  sessionSize: number;
  soundEnabled: boolean;
  hapticEnabled: boolean;
  autoReveal: boolean;
}

export interface StreakData {
  currentStreak: number;
  longestStreak: number;
  lastSessionDate: string | null;
  totalWordsLearned: number;
  totalSessions: number;
}

export interface SessionCard {
  item: VocabItem;
  reviewState: ReviewState;
  isNew: boolean;
}

export interface VocabMetadata {
  totalGenerated: number;
  bands: Record<DifficultyBand, number>;
  packCounts: Record<string, number>;
}
