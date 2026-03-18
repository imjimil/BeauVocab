"use client";

import { create } from "zustand";
import {
  Rating,
  ReviewState,
  UserSettings,
  StreakData,
  SessionCard,
  VocabItem,
} from "@/lib/types";
import {
  createInitialReviewState,
  processRating,
  isDue,
  isNew,
} from "@/lib/srs";
import {
  getAllReviewStates,
  saveReviewState,
  getSettings,
  saveSettings,
  getStreak,
  recordSession,
  saveAllReviewStates,
} from "@/lib/storage";
import { getAllItems } from "@/lib/content";

interface AppState {
  reviewStates: Record<string, ReviewState>;
  settings: UserSettings;
  streak: StreakData;
  sessionQueue: SessionCard[];
  sessionIndex: number;
  isSessionActive: boolean;
  isRevealed: boolean;
  sessionWordsReviewed: number;
  isHydrated: boolean;

  hydrate: () => void;

  // Session
  startSession: (packId?: string) => void;
  revealCard: () => void;
  rateCard: (rating: Rating) => void;
  endSession: () => void;

  // Settings
  updateSettings: (partial: Partial<UserSettings>) => void;

  // Data queries
  getDueCount: () => number;
  getNewCount: () => number;
  getPackProgress: (packId: string) => {
    total: number;
    learned: number;
    mastered: number;
  };
}

export const useAppStore = create<AppState>((set, get) => ({
  reviewStates: {},
  settings: {
    dailyNewWords: 5,
    dailyReviews: 15,
    includeQuebecSlang: true,
    sessionSize: 12,
  },
  streak: {
    currentStreak: 0,
    longestStreak: 0,
    lastSessionDate: null,
    totalWordsLearned: 0,
    totalSessions: 0,
  },
  sessionQueue: [],
  sessionIndex: 0,
  isSessionActive: false,
  isRevealed: false,
  sessionWordsReviewed: 0,
  isHydrated: false,

  hydrate: () => {
    const reviewStates = getAllReviewStates();
    const settings = getSettings();
    const streak = getStreak();
    set({ reviewStates, settings, streak, isHydrated: true });
  },

  startSession: (packId?: string) => {
    const state = get();
    const allItems = getAllItems();
    const settings = state.settings;

    const filteredItems = allItems.filter((item) => {
      if (packId && item.packId !== packId) return false;
      if (!settings.includeQuebecSlang && item.isQuebec) return false;
      return true;
    });

    const reviewStates = { ...state.reviewStates };

    // Ensure all items have a review state
    filteredItems.forEach((item) => {
      if (!reviewStates[item.id]) {
        reviewStates[item.id] = createInitialReviewState(item.id);
      }
    });

    // Separate due and new items
    const dueItems: VocabItem[] = [];
    const newItems: VocabItem[] = [];

    filteredItems.forEach((item) => {
      const rs = reviewStates[item.id];
      if (isNew(rs)) {
        newItems.push(item);
      } else if (isDue(rs)) {
        dueItems.push(item);
      }
    });

    // Build session: due cards first, then new cards up to settings limit
    const sessionSize = settings.sessionSize;
    const maxNew = Math.min(settings.dailyNewWords, Math.floor(sessionSize / 3));

    const selectedDue = dueItems
      .sort((a, b) => reviewStates[a.id].nextReviewAt - reviewStates[b.id].nextReviewAt)
      .slice(0, sessionSize - maxNew);

    const selectedNew = newItems
      .sort((a, b) => a.rank - b.rank)
      .slice(0, Math.max(maxNew, sessionSize - selectedDue.length));

    const combined = [...selectedDue, ...selectedNew].slice(0, sessionSize);

    // Shuffle to mix due and new
    for (let i = combined.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [combined[i], combined[j]] = [combined[j], combined[i]];
    }

    const queue: SessionCard[] = combined.map((item) => ({
      item,
      reviewState: reviewStates[item.id],
      isNew: isNew(reviewStates[item.id]),
    }));

    saveAllReviewStates(reviewStates);
    set({
      reviewStates,
      sessionQueue: queue,
      sessionIndex: 0,
      isSessionActive: true,
      isRevealed: false,
      sessionWordsReviewed: 0,
    });
  },

  revealCard: () => {
    set({ isRevealed: true });
  },

  rateCard: (rating: Rating) => {
    const state = get();
    const { sessionQueue, sessionIndex, reviewStates } = state;

    if (sessionIndex >= sessionQueue.length) return;

    const card = sessionQueue[sessionIndex];
    const newReviewState = processRating(card.reviewState, rating);

    const newReviewStates = { ...reviewStates, [card.item.id]: newReviewState };
    saveReviewState(newReviewState);

    const nextIndex = sessionIndex + 1;
    const newWordsReviewed = state.sessionWordsReviewed + 1;

    if (nextIndex >= sessionQueue.length) {
      const updatedStreak = recordSession(newWordsReviewed);
      set({
        reviewStates: newReviewStates,
        sessionIndex: nextIndex,
        isSessionActive: false,
        isRevealed: false,
        sessionWordsReviewed: newWordsReviewed,
        streak: updatedStreak,
      });
    } else {
      set({
        reviewStates: newReviewStates,
        sessionIndex: nextIndex,
        isRevealed: false,
        sessionWordsReviewed: newWordsReviewed,
      });
    }
  },

  endSession: () => {
    const state = get();
    if (state.sessionWordsReviewed > 0) {
      const updatedStreak = recordSession(state.sessionWordsReviewed);
      set({
        isSessionActive: false,
        isRevealed: false,
        streak: updatedStreak,
      });
    } else {
      set({ isSessionActive: false, isRevealed: false });
    }
  },

  updateSettings: (partial: Partial<UserSettings>) => {
    const state = get();
    const newSettings = { ...state.settings, ...partial };
    saveSettings(newSettings);
    set({ settings: newSettings });
  },

  getDueCount: () => {
    const { reviewStates } = get();
    return Object.values(reviewStates).filter(
      (rs) => !isNew(rs) && isDue(rs)
    ).length;
  },

  getNewCount: () => {
    const allItems = getAllItems();
    const { reviewStates } = get();
    return allItems.filter((item) => {
      const rs = reviewStates[item.id];
      return !rs || isNew(rs);
    }).length;
  },

  getPackProgress: (packId: string) => {
    const allItems = getAllItems().filter((item) => item.packId === packId);
    const { reviewStates } = get();
    const total = allItems.length;
    let learned = 0;
    let mastered = 0;

    allItems.forEach((item) => {
      const rs = reviewStates[item.id];
      if (rs && !isNew(rs)) {
        learned++;
        if (rs.interval >= 21) mastered++;
      }
    });

    return { total, learned, mastered };
  },
}));
