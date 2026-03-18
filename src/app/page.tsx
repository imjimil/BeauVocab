"use client";

import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useAppStore } from "@/lib/store";
import { StreakBadge } from "@/components/StreakBadge";
import { ProgressRing } from "@/components/ProgressRing";

export default function HomePage() {
  const router = useRouter();
  const {
    streak,
    startSession,
    getDueCount,
    getNewCount,
    reviewStates,
    totalItemCount,
    isLoadingSession,
  } = useAppStore();

  const dueCount = getDueCount();
  const newCount = getNewCount();
  const learnedCount = Object.values(reviewStates).filter(
    (rs) => rs.repetitions > 0
  ).length;
  const overallProgress =
    totalItemCount > 0 ? learnedCount / totalItemCount : 0;

  const hasCards = dueCount > 0 || newCount > 0;

  const handleStart = async () => {
    await startSession();
    router.push("/session");
  };

  return (
    <div className="px-5 pt-12 pb-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-8"
      >
        <div className="flex items-center justify-between mb-1">
          <h1
            className="font-display text-2xl font-extrabold"
            style={{ color: "var(--text)" }}
          >
            BeauVocab
          </h1>
          <StreakBadge count={streak.currentStreak} />
        </div>
        <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
          Build your Québec French, one word at a time
        </p>
      </motion.div>

      {/* Progress overview */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1, duration: 0.4 }}
        className="rounded-2xl p-5 mb-6"
        style={{
          background: "var(--bg-card)",
          border: "1px solid var(--border)",
          boxShadow: "var(--shadow-md)",
        }}
      >
        <div className="flex items-center gap-5">
          <ProgressRing progress={overallProgress} size={72} strokeWidth={5}>
            <span
              className="font-display font-extrabold text-lg"
              style={{ color: "var(--primary)" }}
            >
              {Math.round(overallProgress * 100)}%
            </span>
          </ProgressRing>
          <div className="flex-1">
            <p
              className="font-display font-bold text-base mb-2"
              style={{ color: "var(--text)" }}
            >
              Your Progress
            </p>
            <div className="grid grid-cols-3 gap-2">
              <Stat
                label="Learned"
                value={learnedCount}
                color="var(--secondary)"
              />
              <Stat label="Due" value={dueCount} color="var(--primary)" />
              <Stat
                label="New"
                value={newCount}
                color="var(--accent-blue)"
              />
            </div>
          </div>
        </div>
      </motion.div>

      {/* Today's dose */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2, duration: 0.4 }}
        className="rounded-2xl p-5 mb-6"
        style={{
          background: "var(--bg-card)",
          border: "1px solid var(--border)",
          boxShadow: "var(--shadow-sm)",
        }}
      >
        <h2
          className="font-display font-bold text-base mb-1"
          style={{ color: "var(--text)" }}
        >
          Today&apos;s Dose
        </h2>
        <p className="text-sm mb-4" style={{ color: "var(--text-secondary)" }}>
          {hasCards
            ? `${dueCount} to review · ${Math.min(newCount, 5)} new words`
            : "You're all caught up! Start a new session to learn more."}
        </p>
        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={handleStart}
          disabled={isLoadingSession}
          className="w-full py-3.5 rounded-xl font-display font-bold text-base text-white cursor-pointer transition-all disabled:opacity-60"
          style={{ background: "var(--primary)" }}
        >
          {isLoadingSession
            ? "Loading..."
            : hasCards
              ? "Start Session"
              : "Learn New Words"}
        </motion.button>
      </motion.div>

      {/* Word count */}
      {totalItemCount > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25, duration: 0.4 }}
          className="rounded-2xl p-4 mb-4"
          style={{
            background: "var(--bg-card)",
            border: "1px solid var(--border)",
            boxShadow: "var(--shadow-sm)",
          }}
        >
          <div className="flex items-center justify-between">
            <span
              className="text-sm font-medium"
              style={{ color: "var(--text-secondary)" }}
            >
              Total vocabulary
            </span>
            <span
              className="font-display font-extrabold text-lg tabular-nums"
              style={{ color: "var(--text)" }}
            >
              {totalItemCount.toLocaleString()} words
            </span>
          </div>
        </motion.div>
      )}

      {/* Quick stats */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3, duration: 0.4 }}
        className="grid grid-cols-2 gap-3"
      >
        <StatCard
          label="Total Reviews"
          value={streak.totalWordsLearned}
          icon="📖"
        />
        <StatCard
          label="Sessions"
          value={streak.totalSessions}
          icon="⚡"
        />
      </motion.div>

      {/* Motivation line */}
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
        className="text-center text-xs mt-8 font-medium"
        style={{ color: "var(--text-muted)" }}
      >
        You&apos;re building your Québec French for PR — step by step.
      </motion.p>
    </div>
  );
}

function Stat({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color: string;
}) {
  return (
    <div>
      <div
        className="font-display font-extrabold text-lg tabular-nums"
        style={{ color }}
      >
        {value.toLocaleString()}
      </div>
      <div
        className="text-[10px] font-medium uppercase tracking-wide"
        style={{ color: "var(--text-muted)" }}
      >
        {label}
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: number;
  icon: string;
}) {
  return (
    <div
      className="rounded-xl p-4"
      style={{
        background: "var(--bg-card)",
        border: "1px solid var(--border)",
        boxShadow: "var(--shadow-sm)",
      }}
    >
      <div className="flex items-center gap-2 mb-1">
        <span className="text-lg">{icon}</span>
        <span
          className="font-display font-extrabold text-xl tabular-nums"
          style={{ color: "var(--text)" }}
        >
          {value}
        </span>
      </div>
      <span
        className="text-xs font-medium"
        style={{ color: "var(--text-muted)" }}
      >
        {label}
      </span>
    </div>
  );
}
