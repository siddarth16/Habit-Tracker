"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/dashboard",          icon: "☀️",  label: "Today"    },
  { href: "/dashboard/history",  icon: "📅",  label: "History"  },
  { href: "/dashboard/progress", icon: "📈",  label: "Progress" },
  { href: "/dashboard/profile",  icon: "👤",  label: "Profile"  },
];

export default function BottomNav() {
  const pathname = usePathname();

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-brand-100 shadow-[0_-2px_12px_rgba(46,26,10,0.08)] z-40 safe-area-pb">
      <div className="flex">
        {navItems.map((item) => {
          const active =
            item.href === "/dashboard"
              ? pathname === "/dashboard"
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex-1 flex flex-col items-center justify-center py-2.5 gap-0.5 transition-colors duration-150",
                active ? "text-brand-600" : "text-brand-400 hover:text-brand-600"
              )}
            >
              <span className="text-xl leading-none">{item.icon}</span>
              <span className={cn("text-[10px] font-medium", active && "font-semibold")}>
                {item.label}
              </span>
              {active && (
                <span className="absolute bottom-0 w-6 h-0.5 bg-brand-500 rounded-t-full" />
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
