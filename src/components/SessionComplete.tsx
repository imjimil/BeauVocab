"use client";

import { motion } from "framer-motion";
import { useAppStore } from "@/lib/store";
import { Confetti } from "./Confetti";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { haptic, playSound } from "@/lib/feedback";

export function SessionComplete() {
  const router = useRouter();
  const { sessionWordsReviewed, streak } = useAppStore();
  const [showConfetti, setShowConfetti] = useState(false);
  const [confettiSeed, setConfettiSeed] = useState(1);

  const isStreakMilestone =
    streak.currentStreak > 0 && streak.currentStreak % 5 === 0;

  useEffect(() => {
    const timer = setTimeout(() => {
      setShowConfetti(true);
      setConfettiSeed(Date.now());
      haptic("complete");
      if (isStreakMilestone) {
        playSound("streak");
      } else {
        playSound("complete");
      }
    }, 200);
    const hideTimer = setTimeout(() => setShowConfetti(false), 2000);
    return () => {
      clearTimeout(timer);
      clearTimeout(hideTimer);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <Confetti show={showConfetti} seed={confettiSeed} />
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="flex flex-col items-center justify-center text-center px-6 py-12"
      >
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{
            delay: 0.1,
            type: "spring",
            stiffness: 300,
            damping: 20,
          }}
          className="text-6xl mb-6"
        >
          {isStreakMilestone ? "🎉" : "✨"}
        </motion.div>

        <h2
          className="font-display text-2xl font-extrabold mb-2"
          style={{ color: "var(--text)" }}
        >
          Session Complete!
        </h2>

        <p
          className="text-base mb-6"
          style={{ color: "var(--text-secondary)" }}
        >
          You reviewed{" "}
          <span className="font-bold" style={{ color: "var(--primary)" }}>
            {sessionWordsReviewed} word
            {sessionWordsReviewed !== 1 ? "s" : ""}
          </span>
        </p>

        <div className="flex items-center gap-6 mb-8">
          <div className="text-center">
            <div
              className="text-2xl font-display font-extrabold"
              style={{ color: "var(--primary)" }}
            >
              🔥 {streak.currentStreak}
            </div>
            <div
              className="text-xs font-medium mt-0.5"
              style={{ color: "var(--text-muted)" }}
            >
              Day Streak
            </div>
          </div>
          <div
            className="w-px h-8"
            style={{ background: "var(--border)" }}
          />
          <div className="text-center">
            <div
              className="text-2xl font-display font-extrabold"
              style={{ color: "var(--secondary)" }}
            >
              {streak.totalWordsLearned}
            </div>
            <div
              className="text-xs font-medium mt-0.5"
              style={{ color: "var(--text-muted)" }}
            >
              Total Reviews
            </div>
          </div>
        </div>

        {isStreakMilestone && (
          <motion.p
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="text-sm font-semibold mb-6 px-4 py-2 rounded-xl"
            style={{
              background: "var(--primary-soft)",
              color: "var(--primary)",
            }}
          >
            {streak.currentStreak} day streak! Keep it up! 🚀
          </motion.p>
        )}

        <div className="flex flex-col gap-3 w-full max-w-xs">
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={() => router.push("/")}
            className="w-full py-3.5 rounded-xl font-display font-bold text-base text-white cursor-pointer"
            style={{ background: "var(--primary)" }}
          >
            Done
          </motion.button>
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={async () => {
              const store = useAppStore.getState();
              await store.startSession();
              router.push("/session");
            }}
            className="w-full py-3 rounded-xl font-display font-semibold text-sm cursor-pointer border"
            style={{
              color: "var(--primary)",
              borderColor: "var(--border)",
              background: "var(--bg-card)",
            }}
          >
            One More Session
          </motion.button>
        </div>
      </motion.div>
    </>
  );
}
