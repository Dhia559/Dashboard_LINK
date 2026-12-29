"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useState } from "react";
import { LogOut } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { LogoutDialog } from "./account";
import { Logo } from "./Logo";
import { NAV, isActive, type NavItem } from "./nav";

function NavLink({ item, active, collapsed, onNavigate }: { item: NavItem; active: boolean; collapsed: boolean; onNavigate?: () => void }) {
  const Icon = item.icon;
  const link = (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex h-9 items-center gap-3 rounded-md px-2.5 text-sm outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50",
        active ? "bg-orange-soft text-orange font-medium" : "text-foreground/75 hover:bg-accent/70 hover:text-foreground",
        collapsed && "justify-center px-0",
      )}
    >
      <Icon className="size-4 shrink-0" />
      <span className={cn("truncate", collapsed && "sr-only")}>{item.label}</span>
    </Link>
  );

  if (!collapsed) return link;
  return (
    <Tooltip>
      <TooltipTrigger asChild>{link}</TooltipTrigger>
      <TooltipContent side="right">
        {item.label}
      </TooltipContent>
    </Tooltip>
  );
}

function NavList({ pathname, collapsed, onNavigate }: { pathname: string | null; collapsed: boolean; onNavigate?: () => void }) {
  return (
    <div className="space-y-5">
      {NAV.map((group) => (
        <div key={group.label}>
          <p className={cn("mb-2 px-2.5 text-xs font-medium tracking-wide text-muted-foreground", collapsed && "sr-only")}>{group.label}</p>
          <ul className="space-y-0.5">
            {group.items.map((item) => (
              <li key={item.href}>
                <NavLink item={item} active={pathname !== null && isActive(pathname, item.href)} collapsed={collapsed} onNavigate={onNavigate} />
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

function ActiveNavList(props: { collapsed: boolean; onNavigate?: () => void }) {
  return <NavList pathname={usePathname()} {...props} />;
}

export function SidebarContent({ collapsed, onNavigate }: { collapsed?: boolean; onNavigate?: () => void }) {
  const [confirmLogout, setConfirmLogout] = useState(false);

  return (
    <div className="flex h-full flex-col">
      <div className={cn("flex h-14 shrink-0 items-center border-b px-4", collapsed && "justify-center px-0")}>
        <Logo compact={collapsed} />
      </div>

      <div className={cn("border-b p-3", collapsed && "flex justify-center p-2")}>
        <div className={cn("flex items-center gap-3", collapsed && "justify-center")}>
          <span aria-hidden="true" className="size-6 shrink-0 rounded-full bg-[conic-gradient(from_200deg,#22c55e,#60a5fa,#a78bfa,#22c55e)]" />
          <span className={cn("min-w-0 truncate text-sm font-medium", collapsed && "sr-only")}>LINK Social</span>
        </div>
      </div>

      <nav aria-label="Main" className="flex-1 overflow-y-auto p-2 pt-4">
        <Suspense fallback={<NavList pathname={null} collapsed={!!collapsed} onNavigate={onNavigate} />}>
          <ActiveNavList collapsed={!!collapsed} onNavigate={onNavigate} />
        </Suspense>
      </nav>

      <div className="border-t p-2">
        <button
          type="button"
          onClick={() => setConfirmLogout(true)}
          className={cn(
            "flex h-9 w-full items-center gap-3 rounded-md px-2.5 text-sm text-foreground/75 outline-none hover:bg-accent/70 hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50",
            collapsed && "justify-center px-0",
          )}
        >
          <LogOut className="size-4" />
          <span className={cn(collapsed && "sr-only")}>Log out</span>
        </button>
      </div>

      <LogoutDialog open={confirmLogout} onOpenChange={setConfirmLogout} />
    </div>
  );
}

export function Sidebar({ collapsed }: { collapsed: boolean }) {
  return (
    <aside
      className={cn(
        "sticky top-2 hidden h-[calc(100svh-1rem)] shrink-0 overflow-hidden rounded-xl border bg-sidebar transition-[width] duration-200 lg:block",
        collapsed ? "w-16" : "w-64",
      )}
    >
      <SidebarContent collapsed={collapsed} />
    </aside>
  );
}
