import { Rating, ReviewState } from "@/lib/types";

const MIN_EASE_FACTOR = 1.3;
const DEFAULT_EASE_FACTOR = 2.5;

export function createInitialReviewState(wordId: string): ReviewState {
  return {
    wordId,
    interval: 0,
    repetitions: 0,
    easeFactor: DEFAULT_EASE_FACTOR,
    nextReviewAt: 0,
    streak: 0,
    lastRating: null,
    lastReviewedAt: null,
  };
}

/**
 * SM-2 inspired algorithm with modifications for a more forgiving
 * learning curve. Returns a new ReviewState after applying the rating.
 */
export function processRating(
  state: ReviewState,
  rating: Rating
): ReviewState {
  const now = Date.now();
  const ratingValue = ratingToValue(rating);

  let { interval, repetitions, easeFactor, streak } = state;

  if (ratingValue < 2) {
    // "again" — reset
    repetitions = 0;
    interval = 1;
    streak = 0;
  } else {
    repetitions += 1;
    streak += 1;

    if (repetitions === 1) {
      interval = 1;
    } else if (repetitions === 2) {
      interval = 3;
    } else {
      interval = Math.round(interval * easeFactor);
    }
  }

  easeFactor =
    easeFactor + (0.1 - (3 - ratingValue) * (0.08 + (3 - ratingValue) * 0.02));
  if (easeFactor < MIN_EASE_FACTOR) easeFactor = MIN_EASE_FACTOR;

  // "hard" slightly shortens the interval
  if (rating === "hard" && interval > 1) {
    interval = Math.max(1, Math.round(interval * 0.8));
  }

  // "easy" bonus
  if (rating === "easy") {
    interval = Math.round(interval * 1.3);
  }

  const nextReviewAt = now + interval * 24 * 60 * 60 * 1000;

  return {
    wordId: state.wordId,
    interval,
    repetitions,
    easeFactor: Math.round(easeFactor * 100) / 100,
    nextReviewAt,
    streak,
    lastRating: rating,
    lastReviewedAt: now,
  };
}

function ratingToValue(rating: Rating): number {
  switch (rating) {
    case "again":
      return 0;
    case "hard":
      return 2;
    case "good":
      return 3;
    case "easy":
      return 4;
  }
}

export function isDue(state: ReviewState): boolean {
  return Date.now() >= state.nextReviewAt;
}

export function isNew(state: ReviewState): boolean {
  return state.repetitions === 0 && state.lastRating === null;
}

export function getMasteryLevel(state: ReviewState): "new" | "learning" | "familiar" | "mastered" {
  if (isNew(state)) return "new";
  if (state.repetitions < 3) return "learning";
  if (state.interval < 21) return "familiar";
  return "mastered";
}

export function getNextReviewLabel(state: ReviewState): string {
  if (isNew(state)) return "New";

  const now = Date.now();
  const diff = state.nextReviewAt - now;

  if (diff <= 0) return "Due now";

  const hours = Math.floor(diff / (1000 * 60 * 60));
  if (hours < 1) return "Due soon";
  if (hours < 24) return `In ${hours}h`;

  const days = Math.floor(hours / 24);
  if (days === 1) return "Tomorrow";
  if (days < 7) return `In ${days} days`;

  const weeks = Math.floor(days / 7);
  if (weeks === 1) return "In 1 week";
  return `In ${weeks} weeks`;
}
