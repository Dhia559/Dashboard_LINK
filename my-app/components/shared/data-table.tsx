"use client";

import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, ChevronsUpDown, Download, MoreHorizontal, RotateCcw, Search, X, type LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";

export interface Column<T> {
  id: string;
  header: string;
  cell: (row: T) => React.ReactNode;
  /** Provide to make the column sortable (also used for CSV export). */
  sort?: (row: T) => string | number;
  /** Value written to CSV when it differs from the sort value. */
  exportValue?: (row: T) => string | number;
  className?: string;
  /** Hide on narrow screens. */
  hideBelow?: "sm" | "md" | "lg" | "xl";
}

const HIDE: Record<NonNullable<Column<unknown>["hideBelow"]>, string> = {
  sm: "hidden sm:table-cell",
  md: "hidden md:table-cell",
  lg: "hidden lg:table-cell",
  xl: "hidden xl:table-cell",
};

type SortState = { id: string; dir: "asc" | "desc" } | null;

interface DataTableProps<T extends { id: number }> {
  label: string;
  /** Card title shown top-left, e.g. "All users". */
  title?: string;
  icon?: LucideIcon;
  rows: T[];
  columns: Column<T>[];
  search?: { placeholder: string; text: (row: T) => string };
  /** Filter controls. The parent filters `rows`. */
  filters?: React.ReactNode;
  onResetFilters?: () => void;
  filtersActive?: boolean;
  bulkActions?: (selected: T[], clear: () => void) => React.ReactNode;
  rowActions?: (row: T) => React.ReactNode;
  onRowClick?: (row: T) => void;
  initialSort?: SortState;
  pageSize?: number;
  emptyTitle?: string;
  highlightId?: number | null;
  /** Extra buttons in the card header, e.g. "Add friendship". */
  headerActions?: React.ReactNode;
}

function toCsv<T>(rows: T[], columns: Column<T>[]) {
  const exportable = columns.filter((c) => c.exportValue || c.sort);
  const escape = (v: string | number) => {
    const s = String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const head = exportable.map((c) => escape(c.header)).join(",");
  const body = rows.map((r) => exportable.map((c) => escape((c.exportValue ?? c.sort)!(r))).join(","));
  return [head, ...body].join("\n");
}

export function DataTable<T extends { id: number }>({
  label,
  title,
  icon: Icon,
  rows,
  columns,
  search,
  filters,
  onResetFilters,
  filtersActive,
  bulkActions,
  rowActions,
  onRowClick,
  initialSort = null,
  pageSize: initialPageSize = 10,
  emptyTitle = "No records match these filters",
  highlightId,
  headerActions,
}: DataTableProps<T>) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortState>(initialSort);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(initialPageSize);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [jumpedTo, setJumpedTo] = useState<number | null>(null);

  const processed = useMemo(() => {
    const q = query.trim().toLowerCase();
    let out = q && search ? rows.filter((r) => search.text(r).toLowerCase().includes(q)) : rows;
    const col = sort && columns.find((c) => c.id === sort.id);
    if (col?.sort) {
      const get = col.sort;
      const factor = sort!.dir === "asc" ? 1 : -1;
      out = [...out].sort((a, b) => {
        const va = get(a);
        const vb = get(b);
        return (typeof va === "number" && typeof vb === "number" ? va - vb : String(va).localeCompare(String(vb))) * factor;
      });
    }
    return out;
  }, [rows, query, search, sort, columns]);

  const pageCount = Math.max(1, Math.ceil(processed.length / pageSize));

  // Jump once to the page holding a highlighted row (e.g. ?focus=12 from the activity feed).
  if (highlightId != null && highlightId !== jumpedTo) {
    const index = processed.findIndex((r) => r.id === highlightId);
    setJumpedTo(highlightId);
    if (index >= 0) setPage(Math.floor(index / pageSize));
  }

  const current = Math.min(page, pageCount - 1);
  const visible = processed.slice(current * pageSize, current * pageSize + pageSize);

  const selectedRows = processed.filter((r) => selected.has(r.id));
  const allVisibleSelected = visible.length > 0 && visible.every((r) => selected.has(r.id));
  const someVisibleSelected = visible.some((r) => selected.has(r.id));
  const clear = () => setSelected(new Set());

  const toggleSort = (id: string) => setSort((s) => (s?.id !== id ? { id, dir: "asc" } : s.dir === "asc" ? { id, dir: "desc" } : null));
  const toggleRow = (id: number) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const toggleVisible = () =>
    setSelected((prev) => {
      const next = new Set(prev);
      visible.forEach((r) => (allVisibleSelected ? next.delete(r.id) : next.add(r.id)));
      return next;
    });

  const exportCsv = () => {
    const source = selectedRows.length ? selectedRows : processed;
    const blob = new Blob([toCsv(source, columns)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `link-${label.toLowerCase().replace(/\s+/g, "-")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${source.length} ${source.length === 1 ? "row" : "rows"}`);
  };

  const from = processed.length === 0 ? 0 : current * pageSize + 1;
  const to = Math.min(processed.length, (current + 1) * pageSize);
  const colSpan = columns.length + (bulkActions ? 1 : 0) + (rowActions ? 1 : 0);

  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      {/* Card header: title left, search and menu right */}
      <div className="flex flex-col gap-3 border-b px-4 py-3 sm:flex-row sm:items-center sm:px-5">
        <div className="flex min-w-0 items-center gap-2 text-sm">
          {Icon && <Icon className="size-4 text-muted-foreground" aria-hidden="true" />}
          <span className="font-medium">{title ?? label}</span>
          <span className="text-muted-foreground tabular-nums">
            {processed.length === rows.length ? rows.length : `${processed.length} of ${rows.length}`}
          </span>
        </div>
        <div className="flex items-center gap-2 sm:ml-auto">
          {headerActions}
          {search && (
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(0);
                }}
                placeholder={search.placeholder}
                aria-label={search.placeholder}
                className="h-9 pl-9"
              />
            </div>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="icon" className="size-9 shrink-0">
                <MoreHorizontal />
                <span className="sr-only">Table options</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              <DropdownMenuItem onSelect={exportCsv}>
                <Download /> {selectedRows.length ? `Export ${selectedRows.length} selected` : "Export as CSV"}
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setSort(initialSort)}>
                <RotateCcw /> Reset sorting
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {filters && (
        <div className="flex flex-wrap items-center gap-2 border-b px-4 py-2.5 sm:px-5">
          {filters}
          {(filtersActive || query) && onResetFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setQuery("");
                onResetFilters();
                setPage(0);
              }}
            >
              <X /> Clear filters
            </Button>
          )}
        </div>
      )}

      {bulkActions && selectedRows.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 border-b bg-muted/60 px-4 py-2 sm:px-5">
          <p className="mr-2 text-sm font-medium tabular-nums">{selectedRows.length} selected</p>
          {bulkActions(selectedRows, clear)}
          <Button variant="ghost" size="sm" className="ml-auto" onClick={clear}>
            Clear selection
          </Button>
        </div>
      )}

      <Table aria-label={label}>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            {bulkActions && (
              <TableHead className="w-12 pl-5">
                <Checkbox
                  checked={allVisibleSelected ? true : someVisibleSelected ? "indeterminate" : false}
                  onCheckedChange={toggleVisible}
                  aria-label="Select all rows on this page"
                />
              </TableHead>
            )}
            {columns.map((col) => {
              const active = sort?.id === col.id;
              return (
                <TableHead
                  key={col.id}
                  className={cn("h-12 text-sm font-semibold text-foreground", col.hideBelow && HIDE[col.hideBelow], col.className)}
                  aria-sort={active ? (sort!.dir === "asc" ? "ascending" : "descending") : undefined}
                >
                  {col.sort ? (
                    <button
                      type="button"
                      onClick={() => toggleSort(col.id)}
                      className="-ml-1.5 inline-flex items-center gap-1.5 rounded px-1.5 py-1 outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50"
                    >
                      {col.header}
                      {active ? (
                        sort!.dir === "asc" ? <ArrowUp className="size-3.5" /> : <ArrowDown className="size-3.5" />
                      ) : (
                        <ChevronsUpDown className="size-3.5 text-muted-foreground" />
                      )}
                    </button>
                  ) : (
                    col.header
                  )}
                </TableHead>
              );
            })}
            {rowActions && <TableHead className="w-16 pr-5 text-right text-sm font-semibold text-foreground">Actions</TableHead>}
          </TableRow>
        </TableHeader>
        <TableBody>
          {visible.length === 0 ? (
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={colSpan} className="py-16 text-center">
                <p className="font-medium">{emptyTitle}</p>
                <p className="mt-1 text-sm text-muted-foreground">Try a different search or clear the filters.</p>
              </TableCell>
            </TableRow>
          ) : (
            visible.map((row) => (
              <TableRow
                key={row.id}
                data-state={selected.has(row.id) ? "selected" : undefined}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={cn("h-16", onRowClick && "cursor-pointer", highlightId === row.id && "bg-warning-soft hover:bg-warning-soft")}
              >
                {bulkActions && (
                  <TableCell className="pl-5" onClick={(e) => e.stopPropagation()}>
                    <Checkbox checked={selected.has(row.id)} onCheckedChange={() => toggleRow(row.id)} aria-label={`Select row ${row.id}`} />
                  </TableCell>
                )}
                {columns.map((col) => (
                  <TableCell key={col.id} className={cn("py-3 text-sm", col.hideBelow && HIDE[col.hideBelow], col.className)}>
                    {col.cell(row)}
                  </TableCell>
                ))}
                {rowActions && (
                  <TableCell className="pr-5 text-right" onClick={(e) => e.stopPropagation()}>
                    {rowActions(row)}
                  </TableCell>
                )}
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      <div className="flex flex-col gap-3 border-t px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <p className="text-muted-foreground tabular-nums">
          Showing {from}–{to} of {processed.length}
        </p>
        <div className="flex items-center gap-2">
          <span className="text-muted-foreground">Rows per page</span>
          <Select
            value={String(pageSize)}
            onValueChange={(v) => {
              setPageSize(Number(v));
              setPage(0);
            }}
          >
            <SelectTrigger size="sm" className="w-18" aria-label="Rows per page">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Array.from(new Set([initialPageSize, 10, 20, 50]))
                .sort((a, b) => a - b)
                .map((n) => (
                  <SelectItem key={n} value={String(n)}>
                    {n}
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>
          <span className="px-2 text-muted-foreground tabular-nums">
            Page {current + 1} of {pageCount}
          </span>
          <Button variant="outline" size="icon-sm" disabled={current === 0} onClick={() => setPage(current - 1)}>
            <ChevronLeft />
            <span className="sr-only">Previous page</span>
          </Button>
          <Button variant="outline" size="icon-sm" disabled={current >= pageCount - 1} onClick={() => setPage(current + 1)}>
            <ChevronRight />
            <span className="sr-only">Next page</span>
          </Button>
        </div>
      </div>
    </div>
  );
}

/** Compact select used as a table filter. "ALL" means no filter. */
export function FilterSelect({
  label,
  value,
  onChange,
  options,
  className,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  className?: string;
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className={cn("h-8 min-w-32", value !== "ALL" && "border-foreground/30 bg-accent", className)} aria-label={label}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="ALL">{label}: all</SelectItem>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/** Monospace record ID, e.g. #01024. */
export function RecordId({ id }: { id: number }) {
  return <span className="font-mono text-sm text-muted-foreground">#{String(id).padStart(5, "0")}</span>;
}
