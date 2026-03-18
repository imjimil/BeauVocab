"use client";

import { motion } from "framer-motion";
import { useEffect, useState } from "react";

const COLORS = ["#FF6B4A", "#14B8A6", "#8B5CF6", "#EAB308", "#2563EB", "#22C55E"];
const SHAPES = ["●", "■", "▲", "★"];

interface Particle {
  id: number;
  x: number;
  color: string;
  shape: string;
  delay: number;
  rotation: number;
  scale: number;
}

export function Confetti({ show }: { show: boolean }) {
  const [particles, setParticles] = useState<Particle[]>([]);

  useEffect(() => {
    if (!show) {
      setParticles([]);
      return;
    }

    const newParticles: Particle[] = Array.from({ length: 24 }, (_, i) => ({
      id: i,
      x: Math.random() * 100,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      shape: SHAPES[Math.floor(Math.random() * SHAPES.length)],
      delay: Math.random() * 0.4,
      rotation: Math.random() * 720 - 360,
      scale: 0.5 + Math.random() * 0.8,
    }));

    setParticles(newParticles);

    const timer = setTimeout(() => setParticles([]), 1800);
    return () => clearTimeout(timer);
  }, [show]);

  if (particles.length === 0) return null;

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
            duration: 1.5 + Math.random() * 0.5,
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
