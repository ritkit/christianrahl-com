// Formatting helpers shared by the /lab components (build time) and lab.ts (browser).

/** CSS class for a storage category (see src/styles/lab.css) */
export function categoryClass(name: string): string {
  const map: Record<string, string> = {
    Media: "lab-c-media",
    Games: "lab-c-games",
    "Personal files": "lab-c-personal",
    "Virtual machines": "lab-c-vms",
    Other: "lab-c-other",
    Free: "lab-c-free",
  };
  return map[name] ?? "lab-c-other";
}

export const num = (v: number | null | undefined, digits = 0): string =>
  v == null || Number.isNaN(v)
    ? "–"
    : Number(v).toLocaleString("en-US", { maximumFractionDigits: digits, minimumFractionDigits: digits });

export const pct = (v: number | null | undefined, digits = 0): string => (v == null ? "–" : `${num(v * 100, digits)} %`);

export function duration(s: number | null | undefined): string {
  if (s == null) return "–";
  s = Math.floor(s);
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (d) return `${d} d ${h} h`;
  if (h) return `${h} h ${m} min`;
  if (m) return `${m} min`;
  return `${s} s`;
}

export function bytes(b: number | null | undefined): string {
  if (b == null) return "–";
  const units = ["B", "KB", "MB", "GB", "TB", "PB"];
  let i = 0;
  while (b >= 1000 && i < units.length - 1) {
    b /= 1000;
    i++;
  }
  return `${num(b, b < 10 && i > 0 ? 1 : 0)} ${units[i]}`;
}

export function ago(seconds: number): string {
  if (seconds < 60) return `${Math.max(0, Math.round(seconds))} s ago`;
  return `${duration(seconds)} ago`;
}

/** 0 ok, 1 warn, 2 bad, null unknown. `low` = small values are bad (battery, runtime). */
export function level(v: number | null | undefined, warn: number, bad: number, low = false): 0 | 1 | 2 | null {
  if (v == null) return null;
  if (low) return v <= bad ? 2 : v <= warn ? 1 : 0;
  return v >= bad ? 2 : v >= warn ? 1 : 0;
}
