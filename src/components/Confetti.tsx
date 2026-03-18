"use client";

import { motion } from "framer-motion";
import { useMemo } from "react";

const COLORS = ["#FF6B4A", "#14B8A6", "#8B5CF6", "#EAB308", "#2563EB", "#22C55E"];
const SHAPES = ["●", "■", "▲", "★"];

interface Particle {
  id: number;
  x: number;
  color: string;
  shape: string;
  delay: number;
  duration: number;
  rotation: number;
  scale: number;
}

function mulberry32(seed: number) {
  let t = seed >>> 0;
  return function next() {
    t += 0x6d2b79f5;
    let x = Math.imul(t ^ (t >>> 15), 1 | t);
    x ^= x + Math.imul(x ^ (x >>> 7), 61 | x);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

export function Confetti({ show, seed }: { show: boolean; seed: number }) {
  const particles: Particle[] = useMemo(() => {
    const rand = mulberry32(seed);
    return Array.from({ length: 24 }, (_, i) => ({
      id: i,
      x: rand() * 100,
      color: COLORS[Math.floor(rand() * COLORS.length)],
      shape: SHAPES[Math.floor(rand() * SHAPES.length)],
      delay: rand() * 0.4,
      duration: 1.5 + rand() * 0.5,
      rotation: rand() * 720 - 360,
      scale: 0.5 + rand() * 0.8,
    }));
  }, [seed]);

  if (!show) return null;

  return (
    <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden">
      {particles.map((p) => (
        <motion.div
          key={p.id}
          initial={{
            x: `${p.x}vw`,
            y: "-5vh",
            rotate: 0,
            scale: p.scale,
            opacity: 1,
          }}
          animate={{
            y: "110vh",
            rotate: p.rotation,
            opacity: 0,
          }}
          transition={{
            duration: p.duration,
            delay: p.delay,
            ease: "easeIn",
          }}
          className="absolute text-sm"
          style={{ color: p.color }}
        >
          {p.shape}
        </motion.div>
      ))}
    </div>
  );
}
