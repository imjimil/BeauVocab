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
import {
  getSessionItems,
  getTotalCount,
  getPackCounts,
  getAllItems,
  getItemsByIds,
} from "@/lib/content";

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
  isLoadingSession: boolean;
  totalItemCount: number;
  packCounts: Record<string, number>;
  packItemIds: Record<string, string[]>;
  isLoadingPackIndex: boolean;

  hydrate: () => void;
  loadCounts: () => Promise<void>;
  loadPackIndex: () => Promise<void>;

  startSession: (packId?: string) => Promise<void>;
  startAdHocSession: (wordIds: string[]) => Promise<void>;
  revealCard: () => void;
  rateCard: (rating: Rating) => void;
  endSession: () => void;

  updateSettings: (partial: Partial<UserSettings>) => void;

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
    soundEnabled: true,
    hapticEnabled: true,
    autoReveal: false,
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
  isLoadingSession: false,
  totalItemCount: 0,
  packCounts: {},
  packItemIds: {},
  isLoadingPackIndex: false,

  hydrate: () => {
    const reviewStates = getAllReviewStates();
    const settings = getSettings();
    const streak = getStreak();
    set({ reviewStates, settings, streak, isHydrated: true });

    get().loadCounts();
    get().loadPackIndex();
  },

  loadCounts: async () => {
    const [total, packCts] = await Promise.all([
      getTotalCount(),
      getPackCounts(),
    ]);
    set({ totalItemCount: total, packCounts: packCts });
  },

  loadPackIndex: async () => {
    set({ isLoadingPackIndex: true });
    try {
      const items = await getAllItems();
      const byPack: Record<string, string[]> = {};
      for (const item of items) {
        (byPack[item.packId] ||= []).push(item.id);
      }
      set({ packItemIds: byPack, isLoadingPackIndex: false });
    } catch (error) {
      console.error("Failed to load pack index:", error);
      set({ isLoadingPackIndex: false });
    }
  },

  startSession: async (packId?: string) => {
    set({ isLoadingSession: true });

    try {
      const state = get();
      const settings = state.settings;

      const filteredItems = await getSessionItems(
        packId,
        settings.includeQuebecSlang
      );

      const reviewStates = { ...state.reviewStates };

      filteredItems.forEach((item) => {
        if (!reviewStates[item.id]) {
          reviewStates[item.id] = createInitialReviewState(item.id);
        }
      });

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

      const sessionSize = settings.sessionSize;
      const maxNew = Math.min(
        settings.dailyNewWords,
        Math.floor(sessionSize / 3)
      );

      const selectedDue = dueItems
        .sort(
          (a, b) =>
            reviewStates[a.id].nextReviewAt - reviewStates[b.id].nextReviewAt
        )
        .slice(0, sessionSize - maxNew);

      const selectedNew = newItems
        .sort((a, b) => a.rank - b.rank)
        .slice(0, Math.max(maxNew, sessionSize - selectedDue.length));

      const combined = [...selectedDue, ...selectedNew].slice(0, sessionSize);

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
        isRevealed: settings.autoReveal,
        sessionWordsReviewed: 0,
        isLoadingSession: false,
      });
    } catch (error) {
      console.error("Failed to start session:", error);
      set({ isLoadingSession: false });
    }
  },

  startAdHocSession: async (wordIds: string[]) => {
    set({ isLoadingSession: true });

    try {
      const state = get();
      const settings = state.settings;

      const uniqueIds = Array.from(new Set(wordIds)).filter(Boolean);
      const items = await getItemsByIds(uniqueIds);

      const reviewStates = { ...state.reviewStates };
      items.forEach((item) => {
        if (!reviewStates[item.id]) {
          reviewStates[item.id] = createInitialReviewState(item.id);
        }
      });

      const queue: SessionCard[] = items.map((item) => ({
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
        isRevealed: settings.autoReveal,
        sessionWordsReviewed: 0,
        isLoadingSession: false,
      });
    } catch (error) {
      console.error("Failed to start ad-hoc session:", error);
      set({ isLoadingSession: false });
    }
  },

  revealCard: () => {
    set({ isRevealed: true });
  },

  rateCard: (rating: Rating) => {
    const state = get();
    const { sessionQueue, sessionIndex, reviewStates, settings } = state;

    if (sessionIndex >= sessionQueue.length) return;

    const card = sessionQueue[sessionIndex];
    const newReviewState = processRating(card.reviewState, rating);

    const newReviewStates = {
      ...reviewStates,
      [card.item.id]: newReviewState,
    };
    saveReviewState(newReviewState);

    const nextIndex = sessionIndex + 1;
    const newWordsReviewed = state.sessionWordsReviewed + 1;

    if (nextIndex >= sessionQueue.length) {
      const updatedStreak = recordSession(newWordsReviewed);
      set({
        reviewStates: newReviewStates,
        sessionIndex: nextIndex,
        isSessionActive: false,
        isRevealed: settings.autoReveal,
        sessionWordsReviewed: newWordsReviewed,
        streak: updatedStreak,
      });
    } else {
      set({
        reviewStates: newReviewStates,
        sessionIndex: nextIndex,
        isRevealed: settings.autoReveal,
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
    const { totalItemCount, reviewStates } = get();
    const reviewedCount = Object.values(reviewStates).filter(
      (rs) => !isNew(rs)
    ).length;
    return Math.max(0, totalItemCount - reviewedCount);
  },

  getPackProgress: (packId: string) => {
    const { packCounts, reviewStates, packItemIds } = get();
    const ids = packItemIds[packId] || [];
    const total = ids.length || packCounts[packId] || 0;
    let learned = 0;
    let mastered = 0;

    for (const id of ids) {
      const rs = reviewStates[id];
      if (!rs) continue;
      if (!isNew(rs)) {
        learned++;
        if (rs.interval >= 21) mastered++;
      }
    }

    return {
      total,
      learned: Math.min(learned, total),
      mastered: Math.min(mastered, total),
    };
  },
}));
