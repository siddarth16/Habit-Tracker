"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import Image from "next/image";

const navItems = [
  { href: "/dashboard",          icon: "☀️",  label: "Today"    },
  { href: "/dashboard/history",  icon: "📅",  label: "History"  },
  { href: "/dashboard/progress", icon: "📈",  label: "Progress" },
  { href: "/dashboard/profile",  icon: "👤",  label: "Profile"  },
];

interface SidebarProps {
  userName: string;
  avatarUrl: string | null;
}

export default function Sidebar({ userName, avatarUrl }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();

  async function handleSignOut() {
    await supabase.auth.signOut();
    router.push("/auth/signin");
    router.refresh();
  }

  return (
    <aside className="hidden md:flex flex-col fixed left-0 top-0 h-screen w-64 bg-white border-r border-brand-100 shadow-card z-40">
      {/* Brand */}
      <div className="flex items-center gap-3 px-6 py-5 border-b border-brand-100">
        <div className="w-9 h-9 bg-brand-500 rounded-xl flex items-center justify-center text-lg shrink-0">
          ☀️
        </div>
        <span className="text-xl font-bold text-brand-800 tracking-tight">Ritual</span>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-1">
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
                "flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-150",
                active
                  ? "bg-brand-500 text-white shadow-sm"
                  : "text-brand-700 hover:bg-brand-50 hover:text-brand-800"
              )}
            >
              <span className="text-base">{item.icon}</span>
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* User */}
      <div className="px-3 pb-5 pt-3 border-t border-brand-100">
        <div className="flex items-center gap-3 px-3 py-2">
          <div className="w-8 h-8 rounded-full bg-brand-200 overflow-hidden shrink-0">
            {avatarUrl ? (
              <Image src={avatarUrl} alt={userName} width={32} height={32} />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-brand-600 text-sm font-bold">
                {userName.charAt(0).toUpperCase()}
              </div>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-brand-800 truncate">{userName}</p>
          </div>
          <button
            onClick={handleSignOut}
            className="text-brand-400 hover:text-brand-600 transition-colors p-1 rounded-lg hover:bg-brand-50"
            title="Sign out"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
          </button>
        </div>
      </div>
    </aside>
  );
}
