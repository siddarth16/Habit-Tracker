"use client";

import { cn } from "@/lib/utils";

interface NumberInputProps {
  label: string;
  value: number | "";
  onChange: (value: number | "") => void;
  unit?: string;
  placeholder?: string;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  className?: string;
}

export default function NumberInput({
  label,
  value,
  onChange,
  unit,
  placeholder = "—",
  min,
  max,
  step = 1,
  disabled = false,
  className,
}: NumberInputProps) {
  return (
    <div className={cn("flex flex-col gap-1", className)}>
      <label className="label">{label}</label>
      <div className="flex items-center gap-1.5">
        <input
          type="number"
          value={value}
          onChange={(e) =>
            onChange(e.target.value === "" ? "" : Number(e.target.value))
          }
          placeholder={placeholder}
          min={min}
          max={max}
          step={step}
          disabled={disabled}
          className="input flex-1 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
        />
        {unit && (
          <span className="text-sm text-brand-400 font-medium shrink-0 min-w-[2.5rem]">
            {unit}
          </span>
        )}
      </div>
    </div>
  );
}
