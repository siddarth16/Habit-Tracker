import { cn } from "@/lib/utils";

interface SectionCardProps {
  title: string;
  icon?: string;
  children: React.ReactNode;
  className?: string;
  action?: React.ReactNode;
}

export default function SectionCard({
  title,
  icon,
  children,
  className,
  action,
}: SectionCardProps) {
  return (
    <div className={cn("card", className)}>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          {icon && <span className="text-lg">{icon}</span>}
          <h3 className="font-semibold text-brand-800 text-sm tracking-wide uppercase">
            {title}
          </h3>
        </div>
        {action && <div>{action}</div>}
      </div>
      {children}
    </div>
  );
}
