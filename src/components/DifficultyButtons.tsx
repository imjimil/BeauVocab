"use client";

import { motion } from "framer-motion";
import { Rating } from "@/lib/types";
import { haptic, playSound } from "@/lib/feedback";

interface DifficultyButtonsProps {
  onRate: (rating: Rating) => void;
}

const buttons: {
  rating: Rating;
  label: string;
  sublabel: string;
  color: string;
  bg: string;
}[] = [
  {
    rating: "again",
    label: "Again",
    sublabel: "Didn't know",
    color: "var(--error)",
    bg: "var(--error-soft)",
  },
  {
    rating: "hard",
    label: "Hard",
    sublabel: "Struggled",
    color: "var(--warning)",
    bg: "#FFFBEB",
  },
  {
    rating: "good",
    label: "Good",
    sublabel: "Got it",
    color: "var(--secondary)",
    bg: "var(--secondary-soft)",
  },
  {
    rating: "easy",
    label: "Easy",
    sublabel: "Too easy!",
    color: "var(--success)",
    bg: "var(--success-soft)",
  },
];

export function DifficultyButtons({ onRate }: DifficultyButtonsProps) {
  const handleRate = (rating: Rating) => {
    haptic("tap");
    if (rating === "good" || rating === "easy") {
      playSound("correct");
    }
    onRate(rating);
  };

  return (
    <div className="grid grid-cols-4 gap-2">
      {buttons.map((btn, i) => (
        <motion.button
          key={btn.rating}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.04, duration: 0.2 }}
          whileTap={{ scale: 0.93 }}
          onClick={() => handleRate(btn.rating)}
          className="flex flex-col items-center gap-0.5 py-3 px-2 rounded-xl font-display transition-colors cursor-pointer"
          style={{ background: btn.bg, color: btn.color }}
        >
          <span className="text-sm font-bold">{btn.label}</span>
          <span className="text-[10px] font-medium opacity-70">
            {btn.sublabel}
          </span>
        </motion.button>
      ))}
    </div>
  );
}
