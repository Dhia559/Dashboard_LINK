import {
  CalendarDays,
  Handshake,
  Inbox,
  LayoutGrid,
  Mail,
  MapPin,
  Settings,
  Ticket,
  Users,
  type LucideIcon,
} from "lucide-react";

export type PendingKey = "friendships" | "invitations" | "requests";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Shows the number of pending records next to the label. */
  pending?: PendingKey;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export const NAV: NavGroup[] = [
  { label: "Platform", items: [{ href: "/", label: "Overview", icon: LayoutGrid }] },
  {
    label: "Community",
    items: [
      { href: "/users", label: "Users", icon: Users },
      { href: "/friendships", label: "Friendships", icon: Handshake, pending: "friendships" },
    ],
  },
  {
    label: "Happenings",
    items: [
      { href: "/events", label: "Events", icon: CalendarDays },
      { href: "/places", label: "Places", icon: MapPin },
    ],
  },
  {
    label: "Engagement",
    items: [
      { href: "/invitations", label: "Invitations", icon: Mail, pending: "invitations" },
      { href: "/requests", label: "Requests", icon: Inbox, pending: "requests" },
      { href: "/participations", label: "Participations", icon: Ticket },
    ],
  },
  { label: "System", items: [{ href: "/settings", label: "Settings", icon: Settings }] },
];

export function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

/** The nav item that owns a path, used for the header breadcrumb. */
export function navItemFor(pathname: string): NavItem {
  const all = NAV.flatMap((g) => g.items);
  return all.find((i) => i.href !== "/" && isActive(pathname, i.href)) ?? all[0];
}
