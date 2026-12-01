"use client";

import { useState } from "react";
import { CalendarDays, Check, ChevronsUpDown, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { formatDate, fullName } from "@/lib/format";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { UserAvatar } from "./user-avatar";

type Kind = "user" | "event" | "place";

interface Option {
  id: number;
  label: string;
  hint?: string;
  icon: React.ReactNode;
}

/**
 * Searchable picker for a user, event or place — the frontend
 * equivalent of choosing a foreign key.
 */
export function EntitySelect({
  kind,
  value,
  onChange,
  id,
  placeholder,
  exclude = [],
  allowNone,
  invalid,
}: {
  kind: Kind;
  value: number | null;
  onChange: (id: number | null) => void;
  id?: string;
  placeholder?: string;
  exclude?: number[];
  allowNone?: string;
  invalid?: boolean;
}) {
  const { db } = useStore();
  const [open, setOpen] = useState(false);
  if (!db) return null;

  const options: Option[] =
    kind === "user"
      ? db.users.map((u) => ({ id: u.id, label: fullName(u), hint: u.email, icon: <UserAvatar user={u} size="xs" /> }))
      : kind === "event"
        ? db.events.map((e) => ({ id: e.id, label: e.name, hint: formatDate(e.eventDate), icon: <CalendarDays /> }))
        : db.places.map((p) => ({ id: p.id, label: p.name, icon: <MapPin /> }));

  const available = options.filter((o) => !exclude.includes(o.id) || o.id === value);
  const selected = options.find((o) => o.id === value);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          aria-invalid={invalid || undefined}
          className="h-9 w-full justify-between font-normal"
        >
          <span className={cn("flex min-w-0 items-center gap-2 truncate", !selected && "text-muted-foreground")}>
            {selected ? (
              <>
                {selected.icon}
                {selected.label}
              </>
            ) : value === null && allowNone ? (
              allowNone
            ) : (
              (placeholder ?? `Choose a ${kind}`)
            )}
          </span>
          <ChevronsUpDown className="opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-(--radix-popover-trigger-width) min-w-72 p-0" align="start">
        <Command>
          <CommandInput placeholder={`Search ${kind}s…`} />
          <CommandList>
            <CommandEmpty>No {kind} matches that search.</CommandEmpty>
            <CommandGroup>
              {allowNone && (
                <CommandItem
                  value="__none"
                  onSelect={() => {
                    onChange(null);
                    setOpen(false);
                  }}
                >
                  <span className="text-muted-foreground">{allowNone}</span>
                  <Check className={cn("ml-auto", value === null ? "opacity-100" : "opacity-0")} />
                </CommandItem>
              )}
              {available.map((o) => (
                <CommandItem
                  key={o.id}
                  value={`${o.label} ${o.hint ?? ""} ${o.id}`}
                  onSelect={() => {
                    onChange(o.id);
                    setOpen(false);
                  }}
                >
                  {o.icon}
                  <span className="truncate">{o.label}</span>
                  {o.hint && <span className="ml-auto truncate text-xs text-muted-foreground">{o.hint}</span>}
                  <Check className={cn("shrink-0", value === o.id ? "opacity-100" : "opacity-0")} />
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
