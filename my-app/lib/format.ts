// Formatting helpers shared by every page. Pure functions, no React.

import type { User } from "./types";

const dateFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });
const dateTimeFmt = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});
const shortDateFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" });
const numberFmt = new Intl.NumberFormat("en-GB");

export const fullName = (u: Pick<User, "firstName" | "lastName"> | undefined) =>
  u ? `${u.firstName} ${u.lastName}` : "Deleted user";

export const initials = (u: Pick<User, "firstName" | "lastName"> | undefined) =>
  u ? `${u.firstName[0] ?? ""}${u.lastName[0] ?? ""}`.toUpperCase() : "?";

export function age(birthDate: string, now = new Date()) {
  const b = new Date(birthDate);
  let years = now.getFullYear() - b.getFullYear();
  const beforeBirthday =
    now.getMonth() < b.getMonth() || (now.getMonth() === b.getMonth() && now.getDate() < b.getDate());
  if (beforeBirthday) years -= 1;
  return years;
}

export const formatDate = (iso: string | null) => (iso ? dateFmt.format(new Date(iso)) : "—");
export const formatDateTime = (iso: string | null) => (iso ? dateTimeFmt.format(new Date(iso)) : "—");
export const formatShortDate = (iso: string) => shortDateFmt.format(new Date(iso));
export const formatNumber = (n: number) => numberFmt.format(n);

export function relativeTime(iso: string, now = new Date()) {
  const diff = new Date(iso).getTime() - now.getTime();
  const abs = Math.abs(diff);
  const minutes = Math.round(abs / 60_000);
  const hours = Math.round(abs / 3_600_000);
  const days = Math.round(abs / 86_400_000);
  let text: string;
  if (minutes < 1) return "just now";
  if (minutes < 60) text = `${minutes} min`;
  else if (hours < 24) text = `${hours} h`;
  else if (days < 31) text = `${days} ${days === 1 ? "day" : "days"}`;
  else return formatDate(iso);
  return diff < 0 ? `${text} ago` : `in ${text}`;
}

const pad = (n: number) => String(n).padStart(2, "0");

/** ISO → value for <input type="date"> */
export const toDateInput = (iso: string) => iso.slice(0, 10);

/** ISO → value for <input type="datetime-local"> in local time */
export function toDateTimeInput(iso: string) {
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** <input type="datetime-local"> value → ISO */
export const fromDateTimeInput = (value: string) => new Date(value).toISOString();

// Avatar backgrounds: quiet greys that fit the monochrome theme (white initials stay readable).
const AVATAR_TONES = ["#2b2b2b", "#363636", "#303030", "#3d3d3d", "#262626", "#424242"];
export const avatarTone = (id: number) => AVATAR_TONES[id % AVATAR_TONES.length];

export const coordinates = (lat: number, lng: number) =>
  `${Math.abs(lat).toFixed(4)}° ${lat >= 0 ? "N" : "S"}, ${Math.abs(lng).toFixed(4)}° ${lng >= 0 ? "E" : "W"}`;
