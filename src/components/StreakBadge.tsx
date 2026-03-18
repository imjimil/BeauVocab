"use client";

import { motion } from "framer-motion";

interface StreakBadgeProps {
  count: number;
  label?: string;
}

export function StreakBadge({ count, label = "day streak" }: StreakBadgeProps) {
  if (count === 0) return null;

  return (
    <motion.div
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--primary-soft)] text-[var(--primary)]"
    >
      <span className="text-lg" role="img" aria-label="fire">
        🔥
      </span>
      <span className="font-display font-bold text-sm">{count}</span>
      <span className="text-xs font-medium opacity-80">{label}</span>
    </motion.div>
  );
}
