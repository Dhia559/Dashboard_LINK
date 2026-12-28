"use client";

import { MoreHorizontal, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export interface RowAction {
  label: string;
  icon: LucideIcon;
  onSelect: () => void;
  destructive?: boolean;
  disabled?: boolean;
}

/** "⋯" menu at the end of a table row. Destructive actions are grouped last. */
export function RowActions({ actions, label }: { actions: RowAction[]; label: string }) {
  const normal = actions.filter((a) => !a.destructive);
  const destructive = actions.filter((a) => a.destructive);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" className="text-muted-foreground">
          <MoreHorizontal />
          <span className="sr-only">Actions for {label}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        {normal.map(({ label: l, icon: Icon, onSelect, disabled }) => (
          <DropdownMenuItem key={l} onSelect={onSelect} disabled={disabled}>
            <Icon /> {l}
          </DropdownMenuItem>
        ))}
        {destructive.length > 0 && normal.length > 0 && <DropdownMenuSeparator />}
        {destructive.map(({ label: l, icon: Icon, onSelect, disabled }) => (
          <DropdownMenuItem key={l} variant="destructive" onSelect={onSelect} disabled={disabled}>
            <Icon /> {l}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
