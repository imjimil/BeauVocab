"use client";

import { useAppStore } from "@/lib/store";

type HapticPattern = "tap" | "reveal" | "success" | "complete" | "streak";
type SoundName = "flip" | "correct" | "complete" | "streak";

const HAPTIC_PATTERNS: Record<HapticPattern, number | number[]> = {
  tap: 8,
  reveal: 12,
  success: [8, 30, 8],
  complete: [40, 40, 60],
  streak: [20, 40, 20, 40, 50],
};

let audioContext: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!audioContext) {
    try {
      audioContext = new (window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext)();
    } catch {
      return null;
    }
  }
  return audioContext;
}

function playTone(
  frequency: number,
  duration: number,
  volume: number = 0.15,
  type: OscillatorType = "sine",
  delay: number = 0
) {
  const ctx = getAudioContext();
  if (!ctx) return;

  if (ctx.state === "suspended") {
    ctx.resume();
  }

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(frequency, ctx.currentTime + delay);

  gain.gain.setValueAtTime(0, ctx.currentTime + delay);
  gain.gain.linearRampToValueAtTime(
    volume,
    ctx.currentTime + delay + 0.01
  );
  gain.gain.exponentialRampToValueAtTime(
    0.001,
    ctx.currentTime + delay + duration
  );

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(ctx.currentTime + delay);
  osc.stop(ctx.currentTime + delay + duration);
}

const SOUND_EFFECTS: Record<SoundName, () => void> = {
  flip: () => {
    playTone(800, 0.08, 0.06, "sine");
    playTone(1200, 0.06, 0.04, "sine", 0.03);
  },
  correct: () => {
    playTone(523, 0.12, 0.1, "sine");
    playTone(659, 0.12, 0.1, "sine", 0.1);
    playTone(784, 0.15, 0.08, "sine", 0.2);
  },
  complete: () => {
    playTone(523, 0.15, 0.12, "sine");
    playTone(659, 0.15, 0.12, "sine", 0.12);
    playTone(784, 0.15, 0.12, "sine", 0.24);
    playTone(1047, 0.25, 0.1, "sine", 0.36);
  },
  streak: () => {
    playTone(523, 0.1, 0.1, "sine");
    playTone(659, 0.1, 0.1, "sine", 0.08);
    playTone(784, 0.1, 0.1, "sine", 0.16);
    playTone(1047, 0.1, 0.12, "sine", 0.24);
    playTone(1319, 0.2, 0.1, "sine", 0.32);
    playTone(1568, 0.3, 0.08, "sine", 0.4);
  },
};

export function haptic(pattern: HapticPattern): void {
  try {
    const settings = useAppStore.getState().settings;
    if (!settings.hapticEnabled) return;

    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      navigator.vibrate(HAPTIC_PATTERNS[pattern]);
    }
  } catch {
    // Vibration not supported
  }
}

export function playSound(sound: SoundName): void {
  try {
    const settings = useAppStore.getState().settings;
    if (!settings.soundEnabled) return;

    SOUND_EFFECTS[sound]?.();
  } catch {
    // Audio not supported
  }
}
