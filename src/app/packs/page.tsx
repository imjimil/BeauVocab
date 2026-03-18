"use client";

import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useAppStore } from "@/lib/store";
import { getAllPacks } from "@/lib/content";
import { PackCard } from "@/components/PackCard";

export default function PacksPage() {
  const router = useRouter();
  const { startSession, getPackProgress, isLoadingSession, packCounts } =
    useAppStore();
  const packs = getAllPacks();

  const packsWithCounts = packs.map((p) => ({
    ...p,
    itemCount: packCounts[p.id] || 0,
  }));

  const handleStartPack = async (packId: string) => {
    await startSession(packId);
    router.push("/session");
  };

  return (
    <div className="px-5 pt-12 pb-24">
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-6"
      >
        <h1
          className="font-display text-2xl font-extrabold mb-1"
          style={{ color: "var(--text)" }}
        >
          Topic Packs
        </h1>
        <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
          Focus on the vocabulary you need most
        </p>
      </motion.div>

      {isLoadingSession && (
        <div className="flex items-center justify-center py-4 mb-4">
          <div
            className="w-6 h-6 rounded-full border-[2px] border-t-transparent animate-spin mr-2"
            style={{
              borderColor: "var(--border)",
              borderTopColor: "transparent",
            }}
          />
          <span
            className="text-sm font-medium"
            style={{ color: "var(--text-secondary)" }}
          >
            Loading...
          </span>
        </div>
      )}

      <div className="space-y-3">
        {packsWithCounts
          .filter((p) => p.itemCount > 0)
          .map((pack, index) => (
            <PackCard
              key={pack.id}
              pack={pack}
              progress={getPackProgress(pack.id)}
              onStart={() => handleStartPack(pack.id)}
              index={index}
            />
          ))}
      </div>
    </div>
  );
}
