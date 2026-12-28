"use client";

import { useState } from "react";
import Link from "next/link";
import { UserRound } from "lucide-react";
import { fullName } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { User } from "@/lib/types";

const SIZES = {
  xs: "size-6 text-[10px]",
  sm: "size-8 text-xs",
  md: "size-10 text-sm",
  lg: "size-16 text-lg",
  xl: "size-24 text-2xl",
};

export function UserAvatar({
  user,
  size = "sm",
  className,
}: {
  user: User | undefined;
  size?: keyof typeof SIZES;
  className?: string;
}) {
  const [brokenSrc, setBrokenSrc] = useState<string | null>(null);
  const base = cn("inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full font-semibold text-white select-none", SIZES[size], className);
  const src = user?.profilePicture;
  if (src && brokenSrc !== src) {
    // eslint-disable-next-line @next/next/no-img-element -- data URLs from uploads; next/image adds nothing here
    return <img src={src} alt="" onError={() => setBrokenSrc(src)} className={cn(base, "object-cover")} />;
  }
  return (
    <span aria-hidden="true" className={cn(base, "bg-muted text-muted-foreground")}>
      <UserRound className="size-[55%]" />
    </span>
  );
}

/** Avatar + name (+ optional secondary line), linking to the profile. */
export function UserCell({
  user,
  secondary,
  size = "sm",
  link = true,
}: {
  user: User | undefined;
  secondary?: React.ReactNode;
  size?: keyof typeof SIZES;
  link?: boolean;
}) {
  const name = fullName(user);
  const content = (
    <>
      <UserAvatar user={user} size={size} />
      <span className="min-w-0 leading-tight">
        <span className={cn("block truncate font-medium", user ? "text-foreground" : "text-muted-foreground italic")}>{name}</span>
        {secondary && <span className="block truncate text-xs text-muted-foreground">{secondary}</span>}
      </span>
    </>
  );
  if (!user || !link) return <span className="flex min-w-0 items-center gap-2.5">{content}</span>;
  return (
    <Link
      href={`/users/${user.id}`}
      onClick={(e) => e.stopPropagation()}
      className="group/user flex min-w-0 items-center gap-2.5 rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50 [&:hover_span_span:first-child]:underline [&:hover_span_span:first-child]:underline-offset-2"
    >
      {content}
    </Link>
  );
}

/**
 * Two people joined by a link: the visual signature for friendships.
 * The requester is always drawn first.
 */
export function ConnectionPair({ a, b, size = "sm" }: { a: User | undefined; b: User | undefined; size?: "xs" | "sm" | "md" }) {
  return (
    <span className="relative inline-flex items-center">
      <UserAvatar user={a} size={size} className="ring-2 ring-card" />
      <span aria-hidden="true" className="relative z-10 -mx-1 h-0.5 w-3 rounded-full bg-primary" />
      <UserAvatar user={b} size={size} className="ring-2 ring-card" />
    </span>
  );
}
