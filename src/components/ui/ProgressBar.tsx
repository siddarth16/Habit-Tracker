"use client";

import { motion } from "framer-motion";
import { cn, clamp } from "@/lib/utils";

interface ProgressBarProps {
  value: number;     // 0–100
  color?: string;
  height?: number;
  className?: string;
  showPercent?: boolean;
  animate?: boolean;
}

export default function ProgressBar({
  value,
  color = "bg-brand-500",
  height = 8,
  className,
  showPercent = false,
  animate = true,
}: ProgressBarProps) {
  const pct = clamp(value, 0, 100);

  return (
    <div className={cn("relative", className)}>
      <div
        className="w-full bg-brand-100 rounded-full overflow-hidden"
        style={{ height }}
      >
        <motion.div
          className={cn("h-full rounded-full", color)}
          initial={animate ? { width: 0 } : { width: `${pct}%` }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.8, ease: [0.4, 0, 0.2, 1] }}
        />
      </div>
      {showPercent && (
        <span className="absolute right-0 -top-5 text-xs text-brand-500 font-medium">
          {Math.round(pct)}%
        </span>
      )}
    </div>
  );
}
