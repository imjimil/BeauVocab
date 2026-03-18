"use client";

import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { Pack } from "@/lib/types";

interface PackCardProps {
  pack: Pack;
  progress: { total: number; learned: number; mastered: number };
  onStart: () => void;
  index: number;
}

export function PackCard({ pack, progress, onStart, index }: PackCardProps) {
  const router = useRouter();
  const progressPercent =
    progress.total > 0 ? progress.learned / progress.total : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05, duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      whileTap={{ scale: 0.98 }}
      onClick={onStart}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onStart();
        }
      }}
      role="button"
      tabIndex={0}
      className="w-full text-left rounded-2xl p-4 cursor-pointer transition-shadow"
      style={{
        background: "var(--bg-card)",
        border: "1px solid var(--border)",
        boxShadow: "var(--shadow-sm)",
      }}
    >
      <div className="flex items-start gap-3">
        <div
          className="w-11 h-11 rounded-xl flex items-center justify-center text-xl shrink-0"
          style={{ background: `${pack.color}14` }}
        >
          {pack.icon}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-3">
            <h3
              className="font-display font-bold text-[15px] leading-tight"
              style={{ color: "var(--text)" }}
            >
              {pack.name}
            </h3>
            <motion.button
              whileTap={{ scale: 0.94 }}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                router.push(`/packs/${pack.id}`);
              }}
              className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer shrink-0"
              style={{
                background: "var(--bg-subtle)",
                border: "1px solid var(--border)",
                color: "var(--text-secondary)",
              }}
              aria-label={`View words in ${pack.name}`}
            >
              View
            </motion.button>
          </div>
          <p className="text-xs mt-0.5 leading-relaxed" style={{ color: "var(--text-secondary)" }}>
            {pack.description}
          </p>
          <div className="mt-2.5 flex items-center gap-2">
            <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ background: "var(--border)" }}>
              <motion.div
                className="h-full rounded-full"
                style={{ background: pack.color }}
                initial={{ width: 0 }}
                animate={{ width: `${progressPercent * 100}%` }}
                transition={{ delay: index * 0.05 + 0.2, duration: 0.5, ease: "easeOut" }}
              />
            </div>
            <span className="text-[11px] font-semibold tabular-nums shrink-0" style={{ color: "var(--text-muted)" }}>
              {progress.learned}/{progress.total}
            </span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
