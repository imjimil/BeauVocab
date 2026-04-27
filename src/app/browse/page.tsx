"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { getAllItems, getAllPacks } from "@/lib/content";
import { DifficultyBand, ReviewState, VocabItem } from "@/lib/types";
import { useAppStore } from "@/lib/store";
import { getMasteryLevel, isDue, isNew } from "@/lib/srs";

type StatusFilter = "all" | "new" | "learning" | "mastered";

function statusFor(rs?: ReviewState): {
  label: string;
  kind: "new" | "learning" | "mastered";
  due: boolean;
} {
  if (!rs) return { label: "New", kind: "new", due: false };
  const due = !isNew(rs) && isDue(rs);
  const level = getMasteryLevel(rs);
  if (level === "mastered") return { label: "Mastered", kind: "mastered", due };
  if (level === "new") return { label: "New", kind: "new", due };
  return { label: "Learning", kind: "learning", due };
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

function statusLabel(s: StatusFilter) {
  switch (s) {
    case "new":
      return "New";
    case "learning":
      return "Learning";
    case "mastered":
      return "Mastered";
    default:
      return "All";
  }
}

function bandLabel(b: DifficultyBand | "all") {
  switch (b) {
    case "beginner":
      return "Beginner";
    case "intermediate":
      return "Intermediate";
    case "advanced":
      return "Advanced";
    default:
      return "Any level";
  }
}

function FilterGroup({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div
        className="text-[10px] font-bold uppercase tracking-wider mb-1.5"
        style={{ color: "var(--text-muted)" }}
      >
        {label}
      </div>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </div>
  );
}

function FilterChip({
  active,
  current,
  onClick,
  children,
}: {
  active: boolean;
  current?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  let background = "var(--bg-subtle)";
  let color = "var(--text-secondary)";
  let border = "var(--border)";
  if (active) {
    background = "var(--primary)";
    color = "white";
    border = "var(--primary)";
  } else if (current) {
    background = "var(--bg-card)";
    color = "var(--text)";
    border = "var(--text-muted)";
  }
  return (
    <motion.button
      whileTap={{ scale: 0.96 }}
      onClick={onClick}
      className="shrink-0 px-3 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors"
      style={{
        background,
        color,
        border: `1px solid ${border}`,
      }}
    >
      {children}
    </motion.button>
  );
}

function ActiveChip({
  label,
  onRemove,
}: {
  label: string;
  onRemove: () => void;
}) {
  return (
    <span
      className="inline-flex items-center gap-1 pl-2.5 pr-1 py-1 rounded-lg text-[11px] font-semibold"
      style={{
        background: "var(--primary-soft)",
        color: "var(--primary)",
      }}
    >
      <span>{label}</span>
      <button
        onClick={onRemove}
        className="w-4 h-4 rounded-full flex items-center justify-center cursor-pointer hover:opacity-70 text-[12px] leading-none"
        style={{ color: "var(--primary)" }}
        aria-label={`Remove ${label} filter`}
      >
        ×
      </button>
    </span>
  );
}

const PAGE_SIZE = 60;

export default function BrowsePage() {
  const router = useRouter();
  const { reviewStates, startAdHocSession } = useAppStore();
  const packs = useMemo(() => getAllPacks(), []);
  const packMap = useMemo(
    () => Object.fromEntries(packs.map((p) => [p.id, p])),
    [packs]
  );

  const [allItems, setAllItems] = useState<VocabItem[] | null>(null);
  const [query, setQueryRaw] = useState("");
  const [packId, setPackIdRaw] = useState<string | "all">("all");
  const [band, setBandRaw] = useState<DifficultyBand | "all">("all");
  const [status, setStatusRaw] = useState<StatusFilter>("all");
  const [quebecOnly, setQuebecOnlyRaw] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Record<string, boolean>>({});
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getAllItems().then((res) => {
      if (cancelled) return;
      setAllItems(res);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const setQuery = (v: string) => {
    setQueryRaw(v);
    setPage(1);
  };
  const setPackId = (v: string | "all") => {
    setPackIdRaw(v);
    setPage(1);
  };
  const setBand = (v: DifficultyBand | "all") => {
    setBandRaw(v);
    setPage(1);
  };
  const setStatus = (v: StatusFilter) => {
    setStatusRaw(v);
    setPage(1);
  };
  const setQuebecOnly = (updater: boolean | ((prev: boolean) => boolean)) => {
    setQuebecOnlyRaw(updater);
    setPage(1);
  };

  const normalizedQuery = query.trim().toLowerCase();

  const filtered = useMemo(() => {
    if (!allItems) return [];
    return allItems
      .slice()
      .sort((a, b) => a.rank - b.rank)
      .filter((item) => {
        if (normalizedQuery) {
          const hay = `${item.french} ${item.english}`.toLowerCase();
          if (!hay.includes(normalizedQuery)) return false;
        }
        if (packId !== "all" && item.packId !== packId) return false;
        if (band !== "all" && item.difficultyBand !== band) return false;
        if (quebecOnly && !item.isQuebec) return false;
        if (status !== "all") {
          const rs = reviewStates[item.id];
          const st = statusFor(rs);
          if (status === "new" && st.kind !== "new") return false;
          if (status === "learning" && st.kind !== "learning") return false;
          if (status === "mastered" && st.kind !== "mastered") return false;
        }
        return true;
      });
  }, [allItems, normalizedQuery, packId, band, status, quebecOnly, reviewStates]);

  const visible = filtered.slice(0, page * PAGE_SIZE);
  const hasMore = visible.length < filtered.length;

  const selectedList = useMemo(
    () => Object.keys(selectedIds).filter((id) => selectedIds[id]),
    [selectedIds]
  );

  const toggleSelected = (id: string) => {
    setSelectedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleReview = async (ids: string[]) => {
    if (ids.length === 0) return;
    await startAdHocSession(ids);
    router.push("/session");
  };

  const clearFilters = () => {
    setQueryRaw("");
    setPackIdRaw("all");
    setBandRaw("all");
    setStatusRaw("all");
    setQuebecOnlyRaw(false);
    setPage(1);
  };

  const activeFilterCount =
    (packId !== "all" ? 1 : 0) +
    (band !== "all" ? 1 : 0) +
    (status !== "all" ? 1 : 0) +
    (quebecOnly ? 1 : 0);

  return (
    <div className="px-5 pt-12 pb-32">
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-5"
      >
        <h1
          className="font-display text-2xl font-extrabold mb-1"
          style={{ color: "var(--text)" }}
        >
          Browse
        </h1>
        <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
          Search the entire library — filter, build your own session
        </p>
      </motion.div>

      {/* Search + filters toggle */}
      <div
        className="rounded-2xl p-3 mb-3"
        style={{
          background: "var(--bg-card)",
          border: "1px solid var(--border)",
          boxShadow: "var(--shadow-sm)",
        }}
      >
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <span
              className="absolute left-3 top-1/2 -translate-y-1/2 text-sm"
              style={{ color: "var(--text-muted)" }}
              aria-hidden
            >
              🔍
            </span>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search French or English"
              className="w-full pl-9 pr-3 py-3 rounded-xl text-sm outline-none"
              style={{
                background: "var(--bg-subtle)",
                border: "1px solid var(--border)",
                color: "var(--text)",
              }}
            />
            {query && (
              <button
                onClick={() => setQuery("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full flex items-center justify-center cursor-pointer"
                style={{
                  background: "var(--bg-card)",
                  color: "var(--text-muted)",
                  border: "1px solid var(--border)",
                }}
                aria-label="Clear search"
              >
                ×
              </button>
            )}
          </div>

          <motion.button
            whileTap={{ scale: 0.96 }}
            onClick={() => setFiltersOpen((v) => !v)}
            className="shrink-0 px-3 py-3 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            style={{
              background:
                activeFilterCount > 0 || filtersOpen
                  ? "var(--primary-soft)"
                  : "var(--bg-subtle)",
              color:
                activeFilterCount > 0 || filtersOpen
                  ? "var(--primary)"
                  : "var(--text-secondary)",
              border: "1px solid var(--border)",
            }}
            aria-expanded={filtersOpen}
            aria-controls="browse-filters"
          >
            <span>Filters</span>
            {activeFilterCount > 0 && (
              <span
                className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-extrabold"
                style={{
                  background: "var(--primary)",
                  color: "white",
                }}
              >
                {activeFilterCount}
              </span>
            )}
            <span className="text-[10px] opacity-70">{filtersOpen ? "▲" : "▼"}</span>
          </motion.button>
        </div>

        {/* Active filter chips (compact, removable) */}
        {activeFilterCount > 0 && !filtersOpen && (
          <div className="mt-2 flex flex-wrap gap-1.5 items-center">
            {status !== "all" && (
              <ActiveChip
                label={statusLabel(status)}
                onRemove={() => setStatus("all")}
              />
            )}
            {band !== "all" && (
              <ActiveChip
                label={bandLabel(band)}
                onRemove={() => setBand("all")}
              />
            )}
            {packId !== "all" && packMap[packId] && (
              <ActiveChip
                label={`${packMap[packId].icon} ${packMap[packId].name}`}
                onRemove={() => setPackId("all")}
              />
            )}
            {quebecOnly && (
              <ActiveChip
                label="Québec only"
                onRemove={() => setQuebecOnly(false)}
              />
            )}
            <button
              onClick={clearFilters}
              className="ml-auto text-[11px] font-semibold underline cursor-pointer"
              style={{ color: "var(--text-muted)" }}
            >
              Clear all
            </button>
          </div>
        )}

        {/* Expandable filter panel */}
        <AnimatePresence initial={false}>
          {filtersOpen && (
            <motion.div
              id="browse-filters"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden"
            >
              <div className="pt-3 space-y-3">
                <FilterGroup label="Status">
                  {(
                    [
                      ["all", "All"],
                      ["new", "New"],
                      ["learning", "Learning"],
                      ["mastered", "Mastered"],
                    ] as const
                  ).map(([key, label]) => (
                    <FilterChip
                      key={key}
                      active={status === key && key !== "all"}
                      current={status === key}
                      onClick={() => setStatus(key)}
                    >
                      {label}
                    </FilterChip>
                  ))}
                </FilterGroup>

                <FilterGroup label="Level">
                  {(
                    [
                      ["all", "Any"],
                      ["beginner", "Beginner"],
                      ["intermediate", "Intermediate"],
                      ["advanced", "Advanced"],
                    ] as const
                  ).map(([key, label]) => (
                    <FilterChip
                      key={key}
                      active={band === key && key !== "all"}
                      current={band === key}
                      onClick={() => setBand(key as DifficultyBand | "all")}
                    >
                      {label}
                    </FilterChip>
                  ))}
                </FilterGroup>

                <FilterGroup label="Region">
                  <FilterChip
                    active={false}
                    current={!quebecOnly}
                    onClick={() => setQuebecOnly(false)}
                  >
                    All
                  </FilterChip>
                  <FilterChip
                    active={quebecOnly}
                    current={quebecOnly}
                    onClick={() => setQuebecOnly(true)}
                  >
                    Québec only
                  </FilterChip>
                </FilterGroup>

                <FilterGroup label="Pack">
                  <div className="flex gap-1.5 overflow-x-auto -mx-1 px-1 pb-1 scrollbar-thin">
                    <FilterChip
                      active={false}
                      current={packId === "all"}
                      onClick={() => setPackId("all")}
                    >
                      All packs
                    </FilterChip>
                    {packs.map((p) => (
                      <FilterChip
                        key={p.id}
                        active={packId === p.id}
                        current={packId === p.id}
                        onClick={() => setPackId(p.id)}
                      >
                        <span className="mr-1">{p.icon}</span>
                        {p.name}
                      </FilterChip>
                    ))}
                  </div>
                </FilterGroup>

                <div className="flex items-center justify-end gap-3 pt-1">
                  {(activeFilterCount > 0 || normalizedQuery) && (
                    <button
                      onClick={clearFilters}
                      className="text-[11px] font-semibold underline cursor-pointer"
                      style={{ color: "var(--text-muted)" }}
                    >
                      Clear all
                    </button>
                  )}
                  <button
                    onClick={() => setFiltersOpen(false)}
                    className="px-3 py-2 rounded-xl text-xs font-bold cursor-pointer"
                    style={{
                      background: "var(--primary)",
                      color: "white",
                    }}
                  >
                    Done
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Result count */}
      <div className="flex items-center justify-between px-1 mb-2">
        <span
          className="text-xs font-semibold"
          style={{ color: "var(--text-secondary)" }}
        >
          {allItems === null
            ? "Loading…"
            : `${filtered.length.toLocaleString()} result${filtered.length === 1 ? "" : "s"}`}
        </span>
        {selectedList.length > 0 && (
          <span
            className="text-[11px] font-bold"
            style={{ color: "var(--primary)" }}
          >
            {selectedList.length} selected
          </span>
        )}
      </div>

      {/* List */}
      {allItems === null ? (
        <div className="flex items-center justify-center py-10">
          <div
            className="w-8 h-8 rounded-full border-[3px] border-t-transparent animate-spin"
            style={{
              borderColor: "var(--border)",
              borderTopColor: "transparent",
            }}
          />
        </div>
      ) : visible.length === 0 ? (
        <div
          className="rounded-2xl p-8 text-center"
          style={{
            background: "var(--bg-card)",
            border: "1px dashed var(--border)",
          }}
        >
          <p
            className="text-sm font-medium"
            style={{ color: "var(--text-secondary)" }}
          >
            No words match your filters.
          </p>
          {(activeFilterCount > 0 || normalizedQuery) && (
            <button
              onClick={clearFilters}
              className="mt-3 text-xs font-bold underline cursor-pointer"
              style={{ color: "var(--primary)" }}
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          {visible.map((item) => {
            const rs = reviewStates[item.id];
            const st = statusFor(rs);
            const expanded = expandedId === item.id;
            const selected = !!selectedIds[item.id];
            const pack = packMap[item.packId];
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
                        background: selected
                          ? "var(--primary)"
                          : "var(--bg-subtle)",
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

                      <div className="mt-2 flex flex-wrap gap-1.5 items-center">
                        {pack && (
                          <span
                            className="text-[10px] font-bold uppercase tracking-wide px-2 py-1 rounded-lg flex items-center gap-1"
                            style={{
                              background: `${pack.color}14`,
                              color: pack.color,
                            }}
                          >
                            <span>{pack.icon}</span>
                            <span>{pack.name}</span>
                          </span>
                        )}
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
                      </div>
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
                            className="text-[11px] flex items-center gap-2 flex-wrap"
                            style={{ color: "var(--text-muted)" }}
                          >
                            {item.pos
                              ? `${item.pos}${item.gender === "m" ? " (m)" : item.gender === "f" ? " (f)" : ""}`
                              : item.type === "expression"
                                ? "expression"
                                : ""}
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
                              handleReview([item.id]);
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

          {hasMore && (
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={() => setPage((p) => p + 1)}
              className="w-full py-3 rounded-xl text-xs font-bold cursor-pointer"
              style={{
                background: "var(--bg-subtle)",
                color: "var(--text-secondary)",
                border: "1px solid var(--border)",
              }}
            >
              Show more ({(filtered.length - visible.length).toLocaleString()} left)
            </motion.button>
          )}
        </div>
      )}

      {/* Bottom action bar */}
      <AnimatePresence>
        {selectedList.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.2 }}
            className="fixed left-0 right-0 bottom-20 px-5 z-40"
          >
            <div
              className="max-w-lg mx-auto rounded-2xl p-3 flex items-center justify-between gap-3"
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
                  onClick={() => handleReview(selectedList)}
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
