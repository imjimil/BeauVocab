"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { useAppStore } from "@/lib/store";
import { WordCard } from "@/components/WordCard";
import { DifficultyButtons } from "@/components/DifficultyButtons";
import { SessionComplete } from "@/components/SessionComplete";

export default function SessionPage() {
  const router = useRouter();
  const {
    sessionQueue,
    sessionIndex,
    isRevealed,
    isLoadingSession,
    revealCard,
    rateCard,
    endSession,
    startSession,
  } = useAppStore();

  useEffect(() => {
    if (sessionQueue.length === 0 && !isLoadingSession) {
      startSession();
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const isComplete =
    sessionIndex >= sessionQueue.length && sessionQueue.length > 0;
  const currentCard = sessionQueue[sessionIndex];
  const progress =
    sessionQueue.length > 0 ? sessionIndex / sessionQueue.length : 0;

  if (isComplete) {
    return <SessionComplete />;
  }

  if (isLoadingSession || !currentCard) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] px-6 text-center">
        {isLoadingSession ? (
          <>
            <div
              className="w-10 h-10 rounded-full border-[3px] border-t-transparent animate-spin mb-4"
              style={{
                borderColor: "var(--border)",
                borderTopColor: "transparent",
              }}
            />
            <p
              className="text-sm font-medium"
              style={{ color: "var(--text-secondary)" }}
            >
              Loading words...
            </p>
          </>
        ) : (
          <>
            <div className="text-4xl mb-4">📚</div>
            <h2
              className="font-display text-xl font-bold mb-2"
              style={{ color: "var(--text)" }}
            >
              No cards available
            </h2>
            <p
              className="text-sm mb-6"
              style={{ color: "var(--text-secondary)" }}
            >
              All words are scheduled for later. Come back soon!
            </p>
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={() => router.push("/")}
              className="px-6 py-3 rounded-xl font-display font-bold text-sm text-white cursor-pointer"
              style={{ background: "var(--primary)" }}
            >
              Back Home
            </motion.button>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="px-5 pt-6 pb-6 flex flex-col min-h-dvh">
      {/* Top bar */}
      <div className="flex items-center gap-3 mb-6">
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={() => {
            endSession();
            router.push("/");
          }}
          className="w-9 h-9 flex items-center justify-center rounded-full cursor-pointer"
          style={{ background: "var(--bg-subtle)" }}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="var(--text-secondary)"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M18 6L6 18M6 6l12 12" />
          </svg>
        </motion.button>

        <div className="flex-1">
          <div
            className="h-2 rounded-full overflow-hidden"
            style={{ background: "var(--border)" }}
          >
            <motion.div
              className="h-full rounded-full"
              style={{ background: "var(--primary)" }}
              initial={{ width: 0 }}
              animate={{ width: `${progress * 100}%` }}
              transition={{ duration: 0.3, ease: "easeOut" }}
            />
          </div>
        </div>

        <span
          className="text-xs font-display font-bold tabular-nums shrink-0"
          style={{ color: "var(--text-muted)" }}
        >
          {sessionIndex + 1}/{sessionQueue.length}
        </span>
      </div>

      {/* Card area */}
      <div className="flex-1 flex flex-col justify-center">
        <AnimatePresence mode="wait">
          <WordCard
            key={currentCard.item.id}
            card={currentCard}
            isRevealed={isRevealed}
            onReveal={revealCard}
          />
        </AnimatePresence>
      </div>

      {/* Difficulty buttons */}
      <div className="mt-6">
        <AnimatePresence>
          {isRevealed && (
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 16 }}
              transition={{ duration: 0.2 }}
            >
              <p
                className="text-xs font-medium text-center mb-3"
                style={{ color: "var(--text-muted)" }}
              >
                How well did you know this?
              </p>
              <DifficultyButtons onRate={rateCard} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
