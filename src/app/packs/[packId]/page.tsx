"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { getItemsByPack, getPackById } from "@/lib/content";
import { VocabItem } from "@/lib/types";
import { useAppStore } from "@/lib/store";
import { PackWordList } from "@/components/PackWordList";

export default function PackWordsPage() {
  const router = useRouter();
  const params = useParams();
  const packId = params.packId as string;
  const pack = useMemo(() => getPackById(packId), [packId]);
  const { getPackProgress, reviewStates, startAdHocSession } = useAppStore();

  const [items, setItems] = useState<VocabItem[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    getItemsByPack(packId)
      .then((res) => {
        if (cancelled) return;
        setItems(res);
      });
    return () => {
      cancelled = true;
    };
  }, [packId]);

  const progress = getPackProgress(packId);

  const handleReview = async (ids: string[]) => {
    await startAdHocSession(ids);
    router.push("/session");
  };

  if (!pack) {
    return (
      <div className="px-5 pt-12 pb-24">
        <h1
          className="font-display text-2xl font-extrabold mb-2"
          style={{ color: "var(--text)" }}
        >
          Pack not found
        </h1>
        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={() => router.push("/packs")}
          className="px-6 py-3 rounded-xl font-display font-bold text-sm text-white cursor-pointer"
          style={{ background: "var(--primary)" }}
        >
          Back to packs
        </motion.button>
      </div>
    );
  }

  return (
    <div className="px-5 pt-10 pb-28">
      <div className="flex items-center gap-3 mb-6">
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={() => router.push("/packs")}
          className="w-9 h-9 flex items-center justify-center rounded-full cursor-pointer"
          style={{ background: "var(--bg-subtle)" }}
          aria-label="Back"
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
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </motion.button>
        <div className="flex-1 min-w-0">
          <h1
            className="font-display text-xl font-extrabold leading-tight truncate"
            style={{ color: "var(--text)" }}
          >
            {pack.name}
          </h1>
          <p className="text-xs mt-0.5" style={{ color: "var(--text-secondary)" }}>
            {progress.learned}/{progress.total} learned
          </p>
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="rounded-2xl p-4 mb-4"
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
            <p
              className="text-sm leading-relaxed"
              style={{ color: "var(--text-secondary)" }}
            >
              {pack.description}
            </p>
            <div className="mt-3 h-2 rounded-full overflow-hidden" style={{ background: "var(--border)" }}>
              <div
                className="h-full rounded-full"
                style={{
                  width: `${progress.total > 0 ? (progress.learned / progress.total) * 100 : 0}%`,
                  background: pack.color,
                }}
              />
            </div>
          </div>
        </div>
      </motion.div>

      {items === null ? (
        <div className="flex items-center justify-center py-10">
          <div
            className="w-8 h-8 rounded-full border-[3px] border-t-transparent animate-spin"
            style={{ borderColor: "var(--border)", borderTopColor: "transparent" }}
          />
        </div>
      ) : (
        <PackWordList
          items={items}
          reviewStates={reviewStates}
          onReviewSelected={handleReview}
        />
      )}
    </div>
  );
}

