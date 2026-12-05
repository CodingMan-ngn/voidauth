"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Shield,
  LayoutDashboard,
  FolderGit2,
  Users,
  Settings,
  Key,
  LogOut,
} from "lucide-react";

export function Sidebar() {
  const pathname = usePathname();

  const links = [
    { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
    { href: "/projects", label: "Projects", icon: FolderGit2 },
    { href: "/users", label: "Users & Keys", icon: Users },
    { href: "/settings", label: "API & Settings", icon: Settings },
  ];

  return (
    <aside className="w-64 border-r border-void-border bg-void-card flex flex-col h-screen fixed left-0 top-0">
      <div className="p-6 flex items-center gap-3 border-b border-void-border">
        <Shield className="w-6 h-6 text-indigo-500" />
        <span className="font-mono font-bold text-lg tracking-tight text-white">
          voidAuth
        </span>
      </div>

      <nav className="flex-1 p-4 space-y-2">
        {links.map((link) => {
          const isActive =
            pathname === link.href || pathname.startsWith(`${link.href}/`);
          const Icon = link.icon;
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors ${
                isActive
                  ? "bg-indigo-500/10 text-indigo-400 font-medium"
                  : "text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200"
              }`}
            >
              <Icon className="w-4 h-4" />
              {link.label}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-void-border space-y-2">
        <div className="flex items-center gap-3 px-3 py-2 rounded-md bg-zinc-900/50 text-sm font-mono text-zinc-500">
          <Key className="w-4 h-4 text-emerald-500" />
          <span className="truncate">Plan: Pro</span>
        </div>
        <Link
          href="/api/auth/signout"
          className="flex items-center gap-3 px-3 py-2 rounded-md text-sm text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </Link>
      </div>
    </aside>
  );
}
