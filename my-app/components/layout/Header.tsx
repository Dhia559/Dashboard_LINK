"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Bell, CalendarDays, Handshake, Inbox, LogOut, Mail, MapPin, PanelLeft, Search, Settings } from "lucide-react";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { formatDate, fullName } from "@/lib/format";
import { useStore } from "@/lib/store";
import { adminInitials, LogoutDialog } from "./account";
import { navItemFor } from "./nav";
import { SidebarContent } from "./Sidebar";
import { ThemeToggle } from "./ThemeToggle";

function GlobalSearch({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { db } = useStore();
  const router = useRouter();
  const go = (href: string) => {
    onOpenChange(false);
    router.push(href);
  };

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange} title="Search LINK" description="Find people, events and places">
      <Command>
        <CommandInput placeholder="Search people, events and places…" />
        <CommandList>
          <CommandEmpty>Nothing matches that search.</CommandEmpty>
          <CommandGroup heading="People">
            {db?.users.map((u) => (
              <CommandItem key={u.id} value={`user ${fullName(u)} ${u.email} ${u.id}`} onSelect={() => go(`/users/${u.id}`)}>
                <UserAvatar user={u} size="xs" />
                <span>{fullName(u)}</span>
                <span className="ml-auto text-xs text-muted-foreground">{u.email}</span>
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading="Events">
            {db?.events.map((e) => (
              <CommandItem key={e.id} value={`event ${e.name} ${e.id}`} onSelect={() => go(`/events/${e.id}`)}>
                <CalendarDays />
                <span>{e.name}</span>
                <span className="ml-auto text-xs text-muted-foreground">{formatDate(e.eventDate)}</span>
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading="Places">
            {db?.places.map((p) => (
              <CommandItem key={p.id} value={`place ${p.name} ${p.id}`} onSelect={() => go(`/places?focus=${p.id}`)}>
                <MapPin />
                <span>{p.name}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </Command>
    </CommandDialog>
  );
}

/** Bell: everything waiting for an answer, with links to the filtered lists. */
function Notifications() {
  const { db } = useStore();
  const items = [
    { icon: Handshake, label: "friend requests waiting", count: db?.friendships.filter((f) => f.status === "PENDING").length ?? 0, href: "/friendships?status=PENDING" },
    { icon: Mail, label: "invitations waiting", count: db?.invitations.filter((i) => i.status === "PENDING").length ?? 0, href: "/invitations?status=PENDING" },
    { icon: Inbox, label: "join requests waiting", count: db?.requests.filter((r) => r.status === "PENDING").length ?? 0, href: "/requests?status=PENDING" },
  ];
  const total = items.reduce((n, i) => n + i.count, 0);
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" size="icon" className="relative size-9">
          <Bell />
          {total > 0 && <span aria-hidden="true" className="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-foreground" />}
          <span className="sr-only">{total} items waiting</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 p-0">
        <p className="border-b px-3 py-2.5 text-sm font-medium">Waiting for an answer</p>
        <ul className="p-1">
          {items.map(({ icon: Icon, label, count, href }) => (
            <li key={href}>
              <Link href={href} onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-md px-2 py-2 text-sm hover:bg-accent">
                <Icon className="size-4 text-muted-foreground" />
                <span className="flex-1">
                  <span className="font-medium tabular-nums">{count}</span> {label}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  );
}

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
  const { session } = useStore();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);

  // Ctrl/⌘ + K opens the search from anywhere.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setSearchOpen((o) => !o);
      }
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
        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          className="flex h-9 items-center gap-2 rounded-md border px-2.5 text-sm text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <Search className="size-4" />
          <span className="sr-only">Search</span>
          <span className="hidden items-center gap-1 sm:flex" aria-hidden="true">
            <kbd className="rounded border bg-muted px-1.5 font-mono text-[11px]">Ctrl</kbd>
            <kbd className="rounded border bg-muted px-1.5 font-mono text-[11px]">K</kbd>
          </span>
        </button>
        <ThemeToggle />
        <Notifications />
        <DropdownMenu>
          <DropdownMenuTrigger className="flex size-9 items-center justify-center rounded-full bg-foreground text-xs font-semibold text-background outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
            {adminInitials(session.admin.name)}
            <span className="sr-only">Account menu</span>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel className="font-normal">
              <span className="block text-sm font-medium">{session.admin.name}</span>
              <span className="block text-xs text-muted-foreground">{session.admin.email}</span>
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

      <GlobalSearch open={searchOpen} onOpenChange={setSearchOpen} />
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
