"use client";

import { Tag } from "@/lib/types";

const TAG_STYLES: Record<string, { bg: string; text: string }> = {
  quebec: { bg: "var(--accent-blue-soft)", text: "var(--accent-blue)" },
  colloquial: { bg: "var(--accent-purple-soft)", text: "var(--accent-purple)" },
  immigration: { bg: "var(--primary-soft)", text: "var(--primary)" },
  work: { bg: "var(--secondary-soft)", text: "var(--secondary)" },
  healthcare: { bg: "#FDF2F8", text: "#DB2777" },
  housing: { bg: "var(--secondary-soft)", text: "var(--secondary)" },
  food: { bg: "#FFFBEB", text: "#D97706" },
  social: { bg: "var(--accent-purple-soft)", text: "var(--accent-purple)" },
  "daily-life": { bg: "var(--bg-subtle)", text: "var(--text-secondary)" },
  bureaucracy: { bg: "var(--accent-blue-soft)", text: "var(--accent-blue)" },
  transport: { bg: "var(--bg-subtle)", text: "var(--text-secondary)" },
  shopping: { bg: "#FFFBEB", text: "#D97706" },
  weather: { bg: "var(--accent-blue-soft)", text: "var(--accent-blue)" },
  emotions: { bg: "#FDF2F8", text: "#DB2777" },
  education: { bg: "var(--accent-purple-soft)", text: "var(--accent-purple)" },
  nature: { bg: "#ECFDF5", text: "#059669" },
  technology: { bg: "#EEF2FF", text: "#6366F1" },
  travel: { bg: "#FFF7ED", text: "#EA580C" },
};

const TAG_LABELS: Record<string, string> = {
  quebec: "Québec",
  colloquial: "Colloquial",
  immigration: "Immigration",
  work: "Work",
  healthcare: "Health",
  housing: "Housing",
  food: "Food",
  social: "Social",
  "daily-life": "Daily",
  bureaucracy: "Gov",
  transport: "Transport",
  shopping: "Shopping",
  weather: "Weather",
  emotions: "Emotions",
  education: "Education",
  nature: "Nature",
  technology: "Tech",
  travel: "Travel",
};

interface TagChipProps {
  tag: Tag;
}

export function TagChip({ tag }: TagChipProps) {
  const style = TAG_STYLES[tag] || TAG_STYLES["daily-life"];
  const label = TAG_LABELS[tag] || tag;

  return (
    <span
      className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold tracking-wide uppercase"
      style={{ background: style.bg, color: style.text }}
    >
      {label}
    </span>
  );
}
