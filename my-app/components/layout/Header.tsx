"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { LogOut, PanelLeft, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { getProfile, useAuth } from "@/lib/client";
import { adminInitials, LogoutDialog } from "./account";
import { navItemFor } from "./nav";
import { SidebarContent } from "./Sidebar";
import { ThemeToggle } from "./ThemeToggle";

function Breadcrumb() {
  const pathname = usePathname();
  const item = navItemFor(pathname);
  const Icon = item.icon;
  const isDetail = item.href !== "/" && pathname !== item.href;
  return (
    <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2 text-sm">
      <Link href={item.href} className="flex items-center gap-2 rounded font-medium hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50">
        <Icon className="size-4" />
        {item.label}
      </Link>
      {isDetail && (
        <>
          <span className="text-muted-foreground">/</span>
          <span className="truncate text-muted-foreground">Details</span>
        </>
      )}
    </nav>
  );
}

export function Header({ onToggleSidebar }: { onToggleSidebar: () => void }) {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const { token } = useAuth();
  const profile = token ? getProfile() : { name: "LINK user", email: "" };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <header className="sticky top-0 z-20 flex h-14 items-center gap-3 rounded-t-xl border-b bg-background/95 px-3 backdrop-blur sm:px-4">
      <Button variant="ghost" size="icon" className="hidden lg:inline-flex" onClick={onToggleSidebar}>
        <PanelLeft />
        <span className="sr-only">Toggle sidebar</span>
      </Button>
      <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setMenuOpen(true)}>
        <PanelLeft />
        <span className="sr-only">Open navigation</span>
      </Button>
      <Separator orientation="vertical" className="h-5!" />
      <Suspense fallback={<span className="text-sm font-medium">LINK Admin</span>}>
        <Breadcrumb />
      </Suspense>

      <div className="ml-auto flex items-center gap-2">
        <ThemeToggle />
        <DropdownMenu>
          <DropdownMenuTrigger className="flex size-9 items-center justify-center rounded-full bg-foreground text-xs font-semibold text-background outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
            {adminInitials(profile.name)}
            <span className="sr-only">Account menu</span>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel className="font-normal">
              <span className="block text-sm font-medium">{profile.name}</span>
              <span className="block text-xs text-muted-foreground">{profile.email}</span>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => router.push("/settings")}>
              <Settings /> Account settings
            </DropdownMenuItem>
            <DropdownMenuItem variant="destructive" onSelect={() => setConfirmLogout(true)}>
              <LogOut /> Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <LogoutDialog open={confirmLogout} onOpenChange={setConfirmLogout} />

      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="left" className="w-72 p-0">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <SheetDescription className="sr-only">Main navigation for LINK Admin</SheetDescription>
          <SidebarContent onNavigate={() => setMenuOpen(false)} />
        </SheetContent>
      </Sheet>
    </header>
  );
}
