"use client";

import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";

interface HabitCheckboxProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  icon?: string;
  disabled?: boolean;
  size?: "sm" | "md";
}

export default function HabitCheckbox({
  label,
  checked,
  onChange,
  icon,
  disabled = false,
  size = "md",
}: HabitCheckboxProps) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "flex items-center gap-3 w-full text-left transition-all duration-150 rounded-xl px-3",
        size === "md" ? "py-3" : "py-2",
        checked
          ? "bg-brand-50 border border-brand-200"
          : "bg-white border border-brand-100 hover:border-brand-200 hover:bg-cream-50",
        disabled && "opacity-50 cursor-not-allowed"
      )}
      aria-pressed={checked}
    >
      {/* Checkbox circle */}
      <div
        className={cn(
          "shrink-0 rounded-full border-2 flex items-center justify-center transition-all duration-200",
          size === "md" ? "w-6 h-6" : "w-5 h-5",
          checked
            ? "bg-brand-500 border-brand-500"
            : "bg-white border-brand-300"
        )}
      >
        <AnimatePresence>
          {checked && (
            <motion.svg
              key="check"
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0, opacity: 0 }}
              transition={{ type: "spring", stiffness: 500, damping: 25 }}
              width={size === "md" ? "12" : "10"}
              height={size === "md" ? "12" : "10"}
              viewBox="0 0 12 12"
              fill="none"
            >
              <path
                d="M2 6l3 3 5-5"
                stroke="white"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </motion.svg>
          )}
        </AnimatePresence>
      </div>

      {icon && <span className="text-base leading-none">{icon}</span>}

      <span
        className={cn(
          "flex-1 font-medium transition-colors duration-150",
          size === "md" ? "text-sm" : "text-xs",
          checked ? "text-brand-700 line-through opacity-70" : "text-brand-800"
        )}
      >
        {label}
      </span>
    </button>
  );
}
