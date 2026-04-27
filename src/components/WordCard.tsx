"use client";

import { motion, AnimatePresence } from "framer-motion";
import { SessionCard } from "@/lib/types";
import { TagChip } from "./TagChip";
import { haptic, playSound } from "@/lib/feedback";

interface WordCardProps {
  card: SessionCard;
  isRevealed: boolean;
  onReveal: () => void;
}

export function WordCard({ card, isRevealed, onReveal }: WordCardProps) {
  const { item } = card;

  const handleReveal = () => {
    haptic("reveal");
    playSound("flip");
    onReveal();
  };

  const posLabel = item.pos
    ? `${item.pos}${item.gender === "m" ? " (m)" : item.gender === "f" ? " (f)" : ""}`
    : "";

  return (
    <motion.div
      key={item.id}
      initial={{ opacity: 0, x: 30 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -30 }}
      transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
      className="w-full"
    >
      <div
        className="relative rounded-2xl overflow-hidden"
        style={{
          background: "var(--bg-card)",
          boxShadow: "var(--shadow-md)",
          border: "1px solid var(--border)",
        }}
      >
        {card.isNew && (
          <div
            className="absolute top-3 right-3 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider"
            style={{
              background: "var(--secondary-soft)",
              color: "var(--secondary)",
            }}
          >
            New
          </div>
        )}

        <div className="p-6 pb-4">
          <div className="flex flex-wrap gap-1.5 mb-4">
            {item.isQuebec && <TagChip tag="quebec" />}
            {item.tags
              .filter((t) => t !== "quebec")
              .slice(0, 2)
              .map((tag) => (
                <TagChip key={tag} tag={tag} />
              ))}
            {item.type === "expression" && (
              <span
                className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold tracking-wide uppercase"
                style={{
                  background: "var(--bg-subtle)",
                  color: "var(--text-muted)",
                }}
              >
                Expression
              </span>
            )}
          </div>

          <h2
            className="font-display text-3xl font-extrabold leading-tight mb-1"
            style={{ color: "var(--text)" }}
          >
            {item.french}
          </h2>

          {(posLabel || item.ipa) && (
            <p
              className="text-xs font-medium mt-1 flex items-center gap-2 flex-wrap"
              style={{ color: "var(--text-muted)" }}
            >
              {posLabel && <span>{posLabel}</span>}
              {item.ipa && (
                <span className="font-mono opacity-70">{item.ipa}</span>
              )}
            </p>
          )}

          {!isRevealed && (
            <p
              className="text-sm mt-2 italic"
              style={{ color: "var(--text-muted)" }}
            >
              Say it out loud, then tap reveal ↓
            </p>
          )}
        </div>

        <AnimatePresence>
          {isRevealed && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden"
            >
              <div
                className="px-6 py-4 border-t"
                style={{
                  borderColor: "var(--border)",
                  background: "var(--bg-subtle)",
                }}
              >
                <p
                  className="text-xl font-display font-bold"
                  style={{ color: "var(--primary)" }}
                >
                  {item.english}
                </p>

                {item.example && (
                  <div
                    className="mt-3 rounded-xl px-4 py-3"
                    style={{
                      background: "var(--bg-card)",
                      border: "1px solid var(--border)",
                    }}
                  >
                    <p
                      className="text-sm font-medium italic leading-relaxed"
                      style={{ color: "var(--text)" }}
                    >
                      &ldquo;{item.example}&rdquo;
                    </p>
                    {item.exampleTranslation && (
                      <p
                        className="text-xs mt-1.5 leading-relaxed"
                        style={{ color: "var(--text-muted)" }}
                      >
                        {item.exampleTranslation}
                      </p>
                    )}
                  </div>
                )}

                {item.hint && (
                  <div
                    className="mt-3 flex items-start gap-2 px-3 py-2.5 rounded-xl text-xs"
                    style={{
                      background: "var(--accent-blue-soft)",
                      color: "var(--accent-blue)",
                    }}
                  >
                    <span className="shrink-0 mt-0.5">💡</span>
                    <span className="font-medium leading-relaxed">{item.hint}</span>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {!isRevealed && (
          <div className="px-6 pb-6 pt-2">
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={handleReveal}
              className="w-full py-3.5 rounded-xl font-display font-bold text-base text-white cursor-pointer transition-colors"
              style={{ background: "var(--primary)" }}
            >
              Reveal
            </motion.button>
          </div>
        )}
      </div>
    </motion.div>
  );
}
