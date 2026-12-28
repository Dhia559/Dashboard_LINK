"use client";

import { useState } from "react";
import { MapPin } from "lucide-react";
import { avatarTone } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Place } from "@/lib/types";

/**
 * Place picture, or, when none was uploaded, a small map-like tile:
 * contour lines in the place's tone with a pin in the middle.
 */
export function PlaceThumb({ place, className }: { place: Pick<Place, "id" | "name" | "picture">; className?: string }) {
  const [brokenSrc, setBrokenSrc] = useState<string | null>(null);
  const base = cn("relative shrink-0 overflow-hidden rounded-lg", className ?? "size-10");
  if (place.picture && brokenSrc !== place.picture) {
    // eslint-disable-next-line @next/next/no-img-element -- uploaded data URL
    return <img src={place.picture} alt="" onError={() => setBrokenSrc(place.picture)} className={cn(base, "object-cover")} />;
  }
  const tone = avatarTone(place.id);
  const shift = (place.id % 5) * 4;
  return (
    <span aria-hidden="true" className={cn(base, "flex items-center justify-center")} style={{ backgroundColor: `${tone}14` }}>
      <svg viewBox="0 0 40 40" className="absolute inset-0 size-full" preserveAspectRatio="xMidYMid slice">
        {[10, 17, 24, 31].map((r) => (
          <circle key={r} cx={14 + shift} cy={26 - shift / 2} r={r} fill="none" stroke={tone} strokeOpacity="0.18" strokeWidth="1" />
        ))}
      </svg>
      <MapPin className="relative size-[40%]" style={{ color: tone }} />
    </span>
  );
}
