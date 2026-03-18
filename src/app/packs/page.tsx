"use client";

import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useAppStore } from "@/lib/store";
import { getAllPacks } from "@/lib/content";
import { PackCard } from "@/components/PackCard";

export default function PacksPage() {
  const router = useRouter();
  const { startSession, getPackProgress } = useAppStore();
  const packs = getAllPacks();

  const handleStartPack = (packId: string) => {
    startSession(packId);
    router.push("/session");
  };

  return (
    <div className="px-5 pt-12 pb-6">
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-6"
      >
        <h1 className="font-display text-2xl font-extrabold mb-1" style={{ color: "var(--text)" }}>
          Topic Packs
        </h1>
        <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
          Focus on the vocabulary you need most
        </p>
      </motion.div>

      <div className="space-y-3">
        {packs.map((pack, index) => (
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
