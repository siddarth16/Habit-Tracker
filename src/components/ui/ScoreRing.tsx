"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { cn, clamp } from "@/lib/utils";
import { getScoreColor, getScoreLabel } from "@/lib/calculations";

interface ScoreRingProps {
  score: number;
  size?: number;
  strokeWidth?: number;
  showLabel?: boolean;
  animate?: boolean;
}

export default function ScoreRing({
  score,
  size = 140,
  strokeWidth = 10,
  showLabel = true,
  animate = true,
}: ScoreRingProps) {
  const [displayScore, setDisplayScore] = useState(animate ? 0 : score);
  const clamped = clamp(score, 0, 100);

  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = (displayScore / 100) * circumference;

  useEffect(() => {
    if (!animate) {
      setDisplayScore(clamped);
      return;
    }
    let start: number | null = null;
    const duration = 1200;
    const startVal = 0;

    function step(timestamp: number) {
      if (!start) start = timestamp;
      const elapsed = timestamp - start;
      const t = Math.min(elapsed / duration, 1);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplayScore(Math.round(startVal + (clamped - startVal) * eased));
      if (t < 1) requestAnimationFrame(step);
    }

    requestAnimationFrame(step);
  }, [clamped, animate]);

  const strokeColor =
    clamped >= 80 ? "#4caf7d" :
    clamped >= 60 ? "#a97040" :
    clamped >= 40 ? "#e8a838" :
    "#e05c5c";

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          {/* Background track */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#e8d0b0"
            strokeWidth={strokeWidth}
          />
          {/* Progress arc */}
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: circumference - progress }}
            transition={{ duration: 1.2, ease: [0.4, 0, 0.2, 1] }}
          />
        </svg>

        {/* Center score */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <motion.span
            key={displayScore}
            className={cn("text-4xl font-bold tabular-nums", getScoreColor(displayScore))}
          >
            {displayScore}
          </motion.span>
          <span className="text-xs text-brand-400 font-medium">/ 100</span>
        </div>
      </div>

      {showLabel && (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8 }}
          className="text-sm font-semibold text-brand-600"
        >
          {getScoreLabel(clamped)}
        </motion.div>
      )}
    </div>
  );
}
