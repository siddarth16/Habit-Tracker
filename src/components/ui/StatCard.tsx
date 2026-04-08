import { cn } from "@/lib/utils";

interface StatCardProps {
  label: string;
  value: string | number;
  unit?: string;
  icon?: string;
  color?: "default" | "success" | "warning" | "danger";
  subtext?: string;
  className?: string;
}

const colorMap = {
  default: "text-brand-800",
  success: "text-success",
  warning: "text-warning",
  danger:  "text-danger",
};

export default function StatCard({
  label,
  value,
  unit,
  icon,
  color = "default",
  subtext,
  className,
}: StatCardProps) {
  return (
    <div className={cn("card flex flex-col gap-1", className)}>
      <div className="flex items-center gap-1.5 text-brand-400 text-xs font-medium uppercase tracking-wider">
        {icon && <span>{icon}</span>}
        {label}
      </div>
      <div className="flex items-end gap-1 mt-0.5">
        <span className={cn("text-2xl font-bold tabular-nums leading-none", colorMap[color])}>
          {value}
        </span>
        {unit && <span className="text-sm text-brand-400 mb-0.5">{unit}</span>}
      </div>
      {subtext && (
        <p className="text-xs text-brand-400 mt-0.5">{subtext}</p>
      )}
    </div>
  );
}
