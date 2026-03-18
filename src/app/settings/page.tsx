"use client";

import { motion } from "framer-motion";
import { useAppStore } from "@/lib/store";
import { clearAllData } from "@/lib/storage";
import { useState } from "react";
import { haptic, playSound } from "@/lib/feedback";

export default function SettingsPage() {
  const { settings, updateSettings, streak, totalItemCount } = useAppStore();
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  const handleReset = () => {
    clearAllData();
    window.location.reload();
  };

  return (
    <div className="px-5 pt-12 pb-6">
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
          Settings
        </h1>
        <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
          Customize your learning experience
        </p>
      </motion.div>

      <div className="space-y-4">
        {/* Session size */}
        <SettingCard
          title="Session Size"
          description="Cards per session"
          delay={0.05}
        >
          <div className="flex items-center gap-3">
            {[8, 12, 16, 20].map((size) => (
              <motion.button
                key={size}
                whileTap={{ scale: 0.93 }}
                onClick={() => {
                  haptic("tap");
                  updateSettings({ sessionSize: size });
                }}
                className="w-11 h-11 rounded-xl font-display font-bold text-sm cursor-pointer transition-all"
                style={{
                  background:
                    settings.sessionSize === size
                      ? "var(--primary)"
                      : "var(--bg-subtle)",
                  color:
                    settings.sessionSize === size
                      ? "white"
                      : "var(--text-secondary)",
                }}
              >
                {size}
              </motion.button>
            ))}
          </div>
        </SettingCard>

        {/* Daily new words */}
        <SettingCard
          title="New Words per Day"
          description="How many new words to introduce"
          delay={0.1}
        >
          <div className="flex items-center gap-3">
            {[3, 5, 8, 10].map((count) => (
              <motion.button
                key={count}
                whileTap={{ scale: 0.93 }}
                onClick={() => {
                  haptic("tap");
                  updateSettings({ dailyNewWords: count });
                }}
                className="w-11 h-11 rounded-xl font-display font-bold text-sm cursor-pointer transition-all"
                style={{
                  background:
                    settings.dailyNewWords === count
                      ? "var(--secondary)"
                      : "var(--bg-subtle)",
                  color:
                    settings.dailyNewWords === count
                      ? "white"
                      : "var(--text-secondary)",
                }}
              >
                {count}
              </motion.button>
            ))}
          </div>
        </SettingCard>

        {/* Québec slang toggle */}
        <SettingCard
          title="Québec Expressions"
          description="Include Québécois slang and colloquial terms"
          delay={0.15}
        >
          <Toggle
            enabled={settings.includeQuebecSlang}
            onToggle={() => {
              haptic("tap");
              updateSettings({
                includeQuebecSlang: !settings.includeQuebecSlang,
              });
            }}
          />
        </SettingCard>

        {/* Auto reveal toggle */}
        <SettingCard
          title="Auto-reveal"
          description="Show the answer automatically"
          delay={0.18}
        >
          <Toggle
            enabled={settings.autoReveal}
            onToggle={() => {
              haptic("tap");
              updateSettings({ autoReveal: !settings.autoReveal });
            }}
          />
        </SettingCard>

        {/* Sound toggle */}
        <SettingCard
          title="Sound Effects"
          description="Play sounds on card actions"
          delay={0.22}
        >
          <Toggle
            enabled={settings.soundEnabled}
            onToggle={() => {
              const newVal = !settings.soundEnabled;
              updateSettings({ soundEnabled: newVal });
              if (newVal) playSound("correct");
            }}
          />
        </SettingCard>

        {/* Haptic toggle */}
        <SettingCard
          title="Haptic Feedback"
          description="Vibrate on interactions"
          delay={0.27}
        >
          <Toggle
            enabled={settings.hapticEnabled}
            onToggle={() => {
              const newVal = !settings.hapticEnabled;
              updateSettings({ hapticEnabled: newVal });
              if (newVal) haptic("tap");
            }}
          />
        </SettingCard>

        {/* Stats */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.3 }}
          className="rounded-2xl p-4"
          style={{
            background: "var(--bg-card)",
            border: "1px solid var(--border)",
            boxShadow: "var(--shadow-sm)",
          }}
        >
          <h3
            className="font-display font-bold text-sm mb-3"
            style={{ color: "var(--text)" }}
          >
            Your Stats
          </h3>
          <div className="grid grid-cols-2 gap-3">
            <StatRow
              label="Current Streak"
              value={`${streak.currentStreak} days`}
            />
            <StatRow
              label="Longest Streak"
              value={`${streak.longestStreak} days`}
            />
            <StatRow
              label="Total Reviews"
              value={`${streak.totalWordsLearned}`}
            />
            <StatRow label="Sessions" value={`${streak.totalSessions}`} />
            <StatRow
              label="Total Words"
              value={totalItemCount.toLocaleString()}
            />
          </div>
        </motion.div>

        {/* Reset */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35, duration: 0.3 }}
        >
          {!showResetConfirm ? (
            <button
              onClick={() => setShowResetConfirm(true)}
              className="w-full py-3 rounded-xl font-display font-semibold text-sm cursor-pointer transition-colors"
              style={{ color: "var(--error)", background: "var(--error-soft)" }}
            >
              Reset All Progress
            </button>
          ) : (
            <div
              className="rounded-xl p-4 text-center"
              style={{ background: "var(--error-soft)" }}
            >
              <p
                className="text-sm font-semibold mb-3"
                style={{ color: "var(--error)" }}
              >
                This will erase all your progress. Are you sure?
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => setShowResetConfirm(false)}
                  className="flex-1 py-2.5 rounded-lg font-display font-semibold text-sm cursor-pointer"
                  style={{
                    color: "var(--text-secondary)",
                    background: "var(--bg-card)",
                    border: "1px solid var(--border)",
                  }}
                >
                  Cancel
                </button>
                <button
                  onClick={handleReset}
                  className="flex-1 py-2.5 rounded-lg font-display font-bold text-sm text-white cursor-pointer"
                  style={{ background: "var(--error)" }}
                >
                  Reset
                </button>
              </div>
            </div>
          )}
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="text-center pt-4"
        >
          <p
            className="text-xs font-medium"
            style={{ color: "var(--text-muted)" }}
          >
            BeauVocab v2.0
          </p>
          <p
            className="text-xs mt-0.5"
            style={{ color: "var(--text-muted)" }}
          >
            {totalItemCount.toLocaleString()} words&nbsp;&middot;&nbsp;Built for learning
            Québec French
          </p>
        </motion.div>
      </div>
    </div>
  );
}

function Toggle({
  enabled,
  onToggle,
}: {
  enabled: boolean;
  onToggle: () => void;
}) {
  return (
    <motion.button
      whileTap={{ scale: 0.95 }}
      onClick={onToggle}
      className="relative w-12 h-7 rounded-full cursor-pointer transition-colors duration-200"
      style={{
        background: enabled ? "var(--primary)" : "var(--border)",
      }}
    >
      <motion.div
        className="absolute top-0.5 w-6 h-6 rounded-full bg-white"
        style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.15)" }}
        animate={{ left: enabled ? 22 : 2 }}
        transition={{ type: "spring", stiffness: 500, damping: 30 }}
      />
    </motion.button>
  );
}

function SettingCard({
  title,
  description,
  delay = 0,
  children,
}: {
  title: string;
  description: string;
  delay?: number;
  children: React.ReactNode;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.3 }}
      className="rounded-2xl p-4"
      style={{
        background: "var(--bg-card)",
        border: "1px solid var(--border)",
        boxShadow: "var(--shadow-sm)",
      }}
    >
      <div className="flex items-center justify-between gap-4">
        <div>
          <h3
            className="font-display font-bold text-sm"
            style={{ color: "var(--text)" }}
          >
            {title}
          </h3>
          <p
            className="text-xs mt-0.5"
            style={{ color: "var(--text-secondary)" }}
          >
            {description}
          </p>
        </div>
        {children}
      </div>
    </motion.div>
  );
}

function StatRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div
        className="font-display font-bold text-sm tabular-nums"
        style={{ color: "var(--text)" }}
      >
        {value}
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
