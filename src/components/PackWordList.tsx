"use client";

import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ReviewState, VocabItem } from "@/lib/types";
import { getMasteryLevel, isDue, isNew } from "@/lib/srs";

type StatusFilter = "all" | "new" | "learning" | "mastered";

function statusFor(itemId: string, rs?: ReviewState) {
  if (!rs) return { label: "New", kind: "new" as const, due: false };
  const due = !isNew(rs) && isDue(rs);
  const level = getMasteryLevel(rs);
  if (level === "mastered") return { label: "Mastered", kind: "mastered" as const, due };
  if (level === "new") return { label: "New", kind: "new" as const, due };
  return { label: "Learning", kind: "learning" as const, due };
}

function chipStyle(kind: "new" | "learning" | "mastered") {
  switch (kind) {
    case "mastered":
      return { background: "var(--secondary-soft)", color: "var(--secondary)" };
    case "learning":
      return { background: "var(--accent-blue-soft)", color: "var(--accent-blue)" };
    case "new":
    default:
      return { background: "var(--bg-subtle)", color: "var(--text-muted)" };
  }
}

export function PackWordList({
  items,
  reviewStates,
  onReviewSelected,
}: {
  items: VocabItem[];
  reviewStates: Record<string, ReviewState>;
  onReviewSelected: (ids: string[]) => void;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Record<string, boolean>>({});

  const normalizedQuery = query.trim().toLowerCase();

  const filtered = useMemo(() => {
    return items
      .slice()
      .sort((a, b) => a.rank - b.rank)
      .filter((item) => {
        if (normalizedQuery) {
          const hay = `${item.french} ${item.english}`.toLowerCase();
          if (!hay.includes(normalizedQuery)) return false;
        }
        if (filter === "all") return true;
        const rs = reviewStates[item.id];
        const st = statusFor(item.id, rs);
        if (filter === "new") return st.kind === "new";
        if (filter === "mastered") return st.kind === "mastered";
        return st.kind === "learning";
      });
  }, [items, reviewStates, normalizedQuery, filter]);

  const selectedList = useMemo(
    () => Object.keys(selectedIds).filter((id) => selectedIds[id]),
    [selectedIds]
  );

  const toggleSelected = (id: string) => {
    setSelectedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="space-y-3">
      {/* Search + filters */}
      <div
        className="rounded-2xl p-4"
        style={{
          background: "var(--bg-card)",
          border: "1px solid var(--border)",
          boxShadow: "var(--shadow-sm)",
        }}
      >
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search French or English"
          className="w-full px-4 py-3 rounded-xl text-sm outline-none"
          style={{
            background: "var(--bg-subtle)",
            border: "1px solid var(--border)",
            color: "var(--text)",
          }}
        />

        <div className="mt-3 flex gap-2">
          {(
            [
              ["all", "All"],
              ["new", "New"],
              ["learning", "Learning"],
              ["mastered", "Mastered"],
            ] as const
          ).map(([key, label]) => (
            <motion.button
              key={key}
              whileTap={{ scale: 0.96 }}
              onClick={() => setFilter(key)}
              className="px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer"
              style={{
                background: filter === key ? "var(--primary)" : "var(--bg-subtle)",
                color: filter === key ? "white" : "var(--text-secondary)",
                border: "1px solid var(--border)",
              }}
            >
              {label}
            </motion.button>
          ))}
        </div>
      </div>

      {/* List */}
      <div className="space-y-2">
        {filtered.map((item) => {
          const rs = reviewStates[item.id];
          const st = statusFor(item.id, rs);
          const expanded = expandedId === item.id;
          const selected = !!selectedIds[item.id];
          return (
            <div
              key={item.id}
              className="rounded-2xl overflow-hidden"
              style={{
                background: "var(--bg-card)",
                border: "1px solid var(--border)",
                boxShadow: "var(--shadow-sm)",
              }}
            >
              <div
                onClick={() => setExpandedId(expanded ? null : item.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setExpandedId(expanded ? null : item.id);
                  }
                }}
                role="button"
                tabIndex={0}
                className="w-full text-left p-4 cursor-pointer"
              >
                <div className="flex items-start gap-3">
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      toggleSelected(item.id);
                    }}
                    className="mt-0.5 w-6 h-6 rounded-md flex items-center justify-center shrink-0 cursor-pointer"
                    style={{
                      background: selected ? "var(--primary)" : "var(--bg-subtle)",
                      border: "1px solid var(--border)",
                      color: selected ? "white" : "var(--text-muted)",
                    }}
                    aria-label={selected ? "Deselect word" : "Select word"}
                  >
                    {selected ? "✓" : ""}
                  </button>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div
                          className="font-display font-extrabold text-[15px] leading-tight truncate"
                          style={{ color: "var(--text)" }}
                        >
                          {item.french}
                        </div>
                        <div
                          className="text-xs mt-0.5 truncate"
                          style={{ color: "var(--text-secondary)" }}
                        >
                          {item.english}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {st.due && (
                          <span
                            className="text-[10px] font-bold uppercase tracking-wide px-2 py-1 rounded-lg"
                            style={{
                              background: "var(--primary-soft)",
                              color: "var(--primary)",
                            }}
                          >
                            Due
                          </span>
                        )}
                        <span
                          className="text-[10px] font-bold uppercase tracking-wide px-2 py-1 rounded-lg"
                          style={chipStyle(st.kind)}
                        >
                          {st.label}
                        </span>
                      </div>
                    </div>

                    {(item.isQuebec || item.type === "expression") && (
                      <div className="mt-2 flex gap-1.5">
                        {item.isQuebec && (
                          <span
                            className="text-[10px] font-bold uppercase tracking-wide px-2 py-1 rounded-lg"
                            style={{
                              background: "var(--secondary-soft)",
                              color: "var(--secondary)",
                            }}
                          >
                            Québec
                          </span>
                        )}
                        {item.type === "expression" && (
                          <span
                            className="text-[10px] font-bold uppercase tracking-wide px-2 py-1 rounded-lg"
                            style={{
                              background: "var(--bg-subtle)",
                              color: "var(--text-muted)",
                            }}
                          >
                            Expression
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <AnimatePresence initial={false}>
                {expanded && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden"
                  >
                    <div
                      className="px-4 pb-4 pt-0"
                      style={{ background: "var(--bg-card)" }}
                    >
                      {item.example && (
                        <div
                          className="mt-2 rounded-xl px-3 py-2.5"
                          style={{
                            background: "var(--bg-subtle)",
                            border: "1px solid var(--border)",
                          }}
                        >
                          <p
                            className="text-xs font-medium italic leading-relaxed"
                            style={{ color: "var(--text)" }}
                          >
                            &ldquo;{item.example}&rdquo;
                          </p>
                          {item.exampleTranslation && (
                            <p
                              className="text-[11px] mt-1 leading-relaxed"
                              style={{ color: "var(--text-muted)" }}
                            >
                              {item.exampleTranslation}
                            </p>
                          )}
                        </div>
                      )}

                      {item.hint && (
                        <div
                          className="mt-2 flex items-start gap-1.5 px-3 py-2 rounded-xl text-xs font-medium"
                          style={{
                            background: "var(--accent-blue-soft)",
                            color: "var(--accent-blue)",
                          }}
                        >
                          <span className="shrink-0">💡</span>
                          <span>{item.hint}</span>
                        </div>
                      )}

                      <div className="mt-3 flex items-center justify-between gap-3">
                        <div
                          className="text-xs flex items-center gap-2 flex-wrap"
                          style={{ color: "var(--text-muted)" }}
                        >
                          {item.pos && (
                            <span>
                              {item.pos}
                              {item.gender === "m"
                                ? " (m)"
                                : item.gender === "f"
                                  ? " (f)"
                                  : ""}
                            </span>
                          )}
                          {item.ipa && (
                            <span className="font-mono opacity-70">
                              {item.ipa}
                            </span>
                          )}
                        </div>
                        <motion.button
                          whileTap={{ scale: 0.97 }}
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            onReviewSelected([item.id]);
                          }}
                          className="px-3 py-2 rounded-xl text-xs font-bold cursor-pointer"
                          style={{
                            background: "var(--primary)",
                            color: "white",
                          }}
                        >
                          Review
                        </motion.button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>

      {/* Bottom bar */}
      <AnimatePresence>
        {selectedList.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.2 }}
            className="fixed left-0 right-0 bottom-4 px-5 z-40"
          >
            <div
              className="rounded-2xl p-3 flex items-center justify-between gap-3"
              style={{
                background: "var(--bg-card)",
                border: "1px solid var(--border)",
                boxShadow: "var(--shadow-md)",
              }}
            >
              <div
                className="text-xs font-semibold"
                style={{ color: "var(--text-secondary)" }}
              >
                {selectedList.length} selected
              </div>
              <div className="flex items-center gap-2">
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  onClick={() => setSelectedIds({})}
                  className="px-3 py-2 rounded-xl text-xs font-bold cursor-pointer"
                  style={{
                    background: "var(--bg-subtle)",
                    color: "var(--text-secondary)",
                    border: "1px solid var(--border)",
                  }}
                >
                  Clear
                </motion.button>
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  onClick={() => onReviewSelected(selectedList)}
                  className="px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
                  style={{ background: "var(--primary)", color: "white" }}
                >
                  Review selected
                </motion.button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

