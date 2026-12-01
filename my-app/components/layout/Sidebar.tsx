"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useState } from "react";
import { ChevronsUpDown, Download, LogOut, RotateCcw, Settings } from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { exportDatabase, LogoutDialog } from "./account";
import { Logo } from "./Logo";
import { NAV, isActive, type NavItem, type PendingKey } from "./nav";

function NavLink({
  item,
  active,
  pending,
  collapsed,
  onNavigate,
}: {
  item: NavItem;
  active: boolean;
  pending?: number;
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  const Icon = item.icon;
  const link = (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex h-9 items-center gap-3 rounded-md px-2.5 text-sm text-foreground/75 transition-colors outline-none",
        "hover:bg-accent/70 hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50",
        active && "bg-accent font-medium text-foreground",
        collapsed && "justify-center px-0",
      )}
    >
      <Icon className="size-4 shrink-0" />
      <span className={cn("flex-1 truncate", collapsed && "sr-only")}>{item.label}</span>
      {pending && !collapsed ? (
        <span className="min-w-5 rounded-md bg-muted px-1.5 text-center text-xs leading-5 text-muted-foreground tabular-nums" aria-label={`${pending} pending`}>
          {pending}
        </span>
      ) : null}
    </Link>
  );
  if (!collapsed) return link;
  return (
    <Tooltip>
      <TooltipTrigger asChild>{link}</TooltipTrigger>
      <TooltipContent side="right">
        {item.label}
        {pending ? ` (${pending} pending)` : ""}
      </TooltipContent>
    </Tooltip>
  );
}

/** `pathname` is null in the prerendered Suspense fallback, where nothing is highlighted yet. */
function NavList({
  pathname,
  pending,
  collapsed,
  onNavigate,
}: {
  pathname: string | null;
  pending: Record<PendingKey, number>;
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  return (
    <div className="space-y-5">
      {NAV.map((group) => (
        <div key={group.label}>
          <p className={cn("mb-1 px-2.5 text-xs font-medium text-muted-foreground", collapsed && "sr-only")}>{group.label}</p>
          <div className="space-y-0.5">
            {group.items.map((item) => (
              <NavLink
                key={item.href}
                item={item}
                active={pathname !== null && isActive(pathname, item.href)}
                pending={item.pending ? pending[item.pending] : undefined}
                collapsed={collapsed}
                onNavigate={onNavigate}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

// usePathname() is runtime data: on dynamic routes it must sit inside <Suspense>.
function ActiveNavList(props: Omit<React.ComponentProps<typeof NavList>, "pathname">) {
  return <NavList pathname={usePathname()} {...props} />;
}

export function SidebarContent({ collapsed, onNavigate }: { collapsed?: boolean; onNavigate?: () => void }) {
  const { db, resetData } = useStore();
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const pending: Record<PendingKey, number> = {
    friendships: db?.friendships.filter((f) => f.status === "PENDING").length ?? 0,
    invitations: db?.invitations.filter((i) => i.status === "PENDING").length ?? 0,
    requests: db?.requests.filter((r) => r.status === "PENDING").length ?? 0,
  };

  return (
    <div className="flex h-full flex-col">
      <div className={cn("flex h-14 shrink-0 items-center border-b px-4", collapsed && "justify-center px-0")}>
        <Logo compact={collapsed} />
      </div>

      {/* Workspace menu: data tools for this prototype */}
      <div className={cn("border-b p-2", collapsed && "flex justify-center")}>
        <DropdownMenu>
          <DropdownMenuTrigger
            className={cn(
              "flex w-full items-center gap-3 rounded-md px-2 py-2 text-left outline-none hover:bg-accent/70 focus-visible:ring-3 focus-visible:ring-ring/50",
              collapsed && "w-auto justify-center",
            )}
          >
            <span aria-hidden="true" className="size-6 shrink-0 rounded-full bg-[conic-gradient(from_200deg,#22c55e,#60a5fa,#a78bfa,#22c55e)]" />
            <span className={cn("min-w-0 flex-1 leading-tight", collapsed && "sr-only")}>
              <span className="block truncate text-sm font-medium">LINK Social</span>
            </span>
            {!collapsed && <ChevronsUpDown className="size-4 text-muted-foreground" />}
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-56">
            <DropdownMenuLabel className="text-xs text-muted-foreground">Workspace data</DropdownMenuLabel>
            <DropdownMenuItem
              onSelect={() => {
                if (!db) return;
                exportDatabase(db);
                toast.success("Data exported");
              }}
            >
              <Download /> Export as JSON
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => setConfirmReset(true)}>
              <RotateCcw /> Reset demo data
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href="/settings" onClick={onNavigate}>
                <Settings /> Settings
              </Link>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <nav aria-label="Main" className="flex-1 overflow-y-auto p-2 pt-4">
        <Suspense fallback={<NavList pathname={null} pending={pending} collapsed={collapsed} onNavigate={onNavigate} />}>
          <ActiveNavList pending={pending} collapsed={collapsed} onNavigate={onNavigate} />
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
      <ConfirmDialog
        open={confirmReset}
        onOpenChange={setConfirmReset}
        title="Reset all demo data?"
        description="Your changes are discarded and a fresh set of mock users, friendships and events is generated for today."
        confirmLabel="Reset data"
        onConfirm={() => {
          resetData();
          toast.success("Demo data reset");
        }}
      />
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
