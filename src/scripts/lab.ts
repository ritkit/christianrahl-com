// /lab page: loads the public home-lab feed (/lab/data.json, uploaded by the lab every 30 s) and fills the page.
// Bundled by Astro (served from /_astro/, allowed by the CSP's script-src 'self'). Builds SVG with
// createElementNS and class/geometry attributes only: never style="" (the CSP has no 'unsafe-inline').
import type { LabFeed, Status } from "./lab/types";
import { ago, bytes, categoryClass, duration, level, num, pct } from "./lab/format";
import { equalEarth } from "./lab/world-constants";

const FEED = "/lab/data.json";
const RELOAD_MS = 30_000;
const STALE_S = 180; // the lab uploads every 30 s: 3 min without news = something is wrong
// Sample data: local `npm run dev`, and the dev site (PUBLIC_LAB_SAMPLE=1 in dev-site-deploy.yml) until the real
// feed exists there. Never on www: the import below is dropped from builds where both are false.
const SAMPLE_OK = import.meta.env.DEV || import.meta.env.PUBLIC_LAB_SAMPLE === "1";

const SVG = "http://www.w3.org/2000/svg";
const OVERALL = ["All systems working", "Something needs attention", "Something is down"];
const WORDS = ["Working", "Needs attention", "Down"];
const POWER = ["On mains", "On battery", "Battery low", "Battery fault"];

let feed: LabFeed | null = null;
let isSample = false;

function sv<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number> = {}): SVGElementTagNameMap[K] {
  const el = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  return el;
}

const $ = (sel: string) => document.querySelector(sel);

/** Fill [data-k=k]; lvl colours the value (lab-s0/1/2) */
function set(k: string, text: string, lvl: 0 | 1 | 2 | null = null, sub?: string) {
  const el = document.querySelector(`[data-k="${k}"]`);
  if (el) {
    el.textContent = text;
    el.classList.remove("lab-s0", "lab-s1", "lab-s2");
    if (lvl != null) el.classList.add(`lab-s${lvl}`);
  }
  if (sub !== undefined) {
    const s = document.querySelector(`[data-k="${k}.sub"]`);
    if (s) s.textContent = sub;
  }
}

function lightClass(s: Status | undefined): string {
  return s == null ? "lab-sx" : `lab-s${s}`;
}

function light(s: Status | undefined): SVGSVGElement {
  const svg = sv("svg", { viewBox: "0 0 26 26", class: "w-4 h-4 shrink-0", "aria-hidden": "true" });
  svg.append(
    sv("circle", { cx: 13, cy: 13, r: 13, class: `lab-light-glow ${lightClass(s)}` }),
    sv("circle", { cx: 13, cy: 13, r: 8.5, class: lightClass(s) }),
  );
  return svg;
}

function services(f: LabFeed, stale: boolean) {
  const list = $("[data-services]");
  if (!list) return;
  list.replaceChildren(
    ...f.services.map((s) => {
      const st = stale ? null : s.status;
      const li = document.createElement("li");
      li.className = "rounded-lg border border-gray-300 dark:border-gray-600 p-2 flex items-center gap-2";
      const txt = document.createElement("div");
      const name = document.createElement("p");
      name.className = "text-sm font-bold";
      name.textContent = s.name;
      const word = document.createElement("p");
      word.className = "text-xs text-gray-600 dark:text-gray-400";
      word.textContent = st == null ? "No data" : WORDS[st];
      txt.append(name, word);
      li.append(light(st), txt);
      return li;
    }),
  );
  const known = f.services.map((s) => s.status).filter((s): s is 0 | 1 | 2 => s != null);
  const worst = stale || !known.length ? null : (Math.max(...known) as 0 | 1 | 2);
  const ol = $("[data-overall-light]");
  if (ol) ol.querySelectorAll("circle").forEach((c, i) => c.setAttribute("class", (i === 0 ? "lab-light-glow " : "") + lightClass(worst)));
  set("overall", worst == null ? "The lab isn't reporting right now" : OVERALL[worst]);
}

function internet(f: LabFeed) {
  const n = f.internet;
  set("net.up", n.up == null ? "–" : n.up ? "Up" : "Down", n.up == null ? null : n.up ? 0 : 2);
  set("net.rtt", n.rtt_ms == null ? "–" : `${num(n.rtt_ms, 1)} ms`, level(n.rtt_ms, 50, 150), n.jitter_ms == null ? "" : `jitter ${num(n.jitter_ms, 1)} ms`);
  set("net.loss", n.loss_pct == null ? "–" : `${num(n.loss_pct, 1)} %`, level(n.loss_pct, 1, 5));
  // utilization = share of the line's tested speed in use; yellow from 70 %, red from 90 %
  const use = (util: number | null) => (util == null ? "" : `${pct(util)} of the line in use`);
  set("net.down", n.in_mbps == null ? "–" : `${num(n.in_mbps, 1)} Mbps`, level(n.down_util, 0.7, 0.9), use(n.down_util));
  set("net.upl", n.out_mbps == null ? "–" : `${num(n.out_mbps, 1)} Mbps`, level(n.up_util, 0.7, 0.9), use(n.up_util));
  set("net.outages", num(n.outages_24h), level(n.outages_24h, 1, 5));
  chart(n.series.in, n.series.out);
}

function chart(inS: [number, number][], outS: [number, number][]) {
  const svg = $("[data-chart]");
  if (!svg) return;
  const W = 600, H = 170, L = 92, B = 24, T = 10;
  const all = [...inS, ...outS];
  svg.replaceChildren();
  if (!all.length) {
    const t = sv("text", { x: W / 2, y: H / 2, "text-anchor": "middle", class: "fill-gray-600 dark:fill-gray-400 text-[17px]" });
    t.textContent = "No traffic data yet";
    svg.append(t);
    return;
  }
  const t0 = Math.min(...all.map((p) => p[0])), t1 = Math.max(...all.map((p) => p[0]));
  const vmax = Math.max(1, ...all.map((p) => p[1])) * 1.1;
  const x = (t: number) => L + ((t - t0) / Math.max(1, t1 - t0)) * (W - L - 4);
  const y = (v: number) => T + (1 - v / vmax) * (H - T - B);
  const line = (s: [number, number][]) => s.map((p, i) => `${i ? "L" : "M"}${x(p[0]).toFixed(1)},${y(p[1]).toFixed(1)}`).join("");
  // grid + labels
  for (const f of [0, 0.5, 1]) {
    const v = vmax * f, yy = y(v);
    svg.append(sv("line", { x1: L, x2: W - 4, y1: yy, y2: yy, class: "stroke-gray-300 dark:stroke-gray-600", "stroke-width": 1 }));
    const lab = sv("text", { x: L - 8, y: yy + 6, "text-anchor": "end", class: "fill-gray-600 dark:fill-gray-400 text-[17px]" });
    lab.textContent = f === 1 ? `${num(v)} Mbps` : num(v);
    svg.append(lab);
  }
  const left = sv("text", { x: L, y: H - 2, class: "fill-gray-600 dark:fill-gray-400 text-[17px]" });
  left.textContent = "24 h ago";
  const right = sv("text", { x: W - 4, y: H - 2, "text-anchor": "end", class: "fill-gray-600 dark:fill-gray-400 text-[17px]" });
  right.textContent = "now";
  svg.append(left, right);
  if (inS.length) {
    const base = y(0).toFixed(1);
    svg.append(sv("path", { d: `${line(inS)}L${x(inS[inS.length - 1][0]).toFixed(1)},${base}L${x(inS[0][0]).toFixed(1)},${base}Z`, class: "lab-area-in" }));
    svg.append(sv("path", { d: line(inS), class: "lab-line-in" }));
  }
  if (outS.length) svg.append(sv("path", { d: line(outS), class: "lab-line-out" }));
}

function power(f: LabFeed) {
  const p = f.power;
  set("pwr.status", p.status == null ? "–" : POWER[p.status], p.status == null ? null : (Math.min(p.status, 2) as 0 | 1 | 2));
  set("pwr.charge", p.charge_pct == null ? "–" : `${num(p.charge_pct)} %`, level(p.charge_pct, 50, 20, true));
  set("pwr.runtime", duration(p.runtime_s), level(p.runtime_s, 900, 300, true));
  set("pwr.load", p.load_pct == null ? "–" : `${num(p.load_pct)} %`, level(p.load_pct, 70, 90));
  set("pwr.outages", num(p.outages_30d));
  set("pwr.onbatt", duration(p.outage_s_30d));
}

function meter(label: string, v: number | null): HTMLElement {
  const wrap = document.createElement("div");
  const row = document.createElement("p");
  row.className = "flex justify-between text-xs";
  const a = document.createElement("span");
  a.textContent = label;
  const b = document.createElement("span");
  b.textContent = pct(v);
  b.dataset.k = "meter";
  const lvl = level(v, 0.8, 0.95);
  if (lvl != null) b.classList.add(`lab-s${lvl}`);
  row.append(a, b);
  const bar = sv("svg", { viewBox: "0 0 100 6", preserveAspectRatio: "none", class: "w-full h-1.5 mt-1", "aria-hidden": "true" });
  bar.append(sv("rect", { width: 100, height: 6, rx: 3, class: "lab-track" }));
  if (v != null) bar.append(sv("rect", { width: Math.max(0, Math.min(1, v)) * 100, height: 6, rx: 3, class: `lab-s${lvl ?? 0}` }));
  wrap.append(row, bar);
  return wrap;
}

function donut(groups: { name: string; bytes: number }[], free: number | null): SVGSVGElement {
  const slices = [...groups.filter((g) => g.bytes > 0), ...(free ? [{ name: "Free", bytes: free }] : [])];
  const total = slices.reduce((s, g) => s + g.bytes, 0);
  const r = 15.9155; // circumference 100
  const svg = sv("svg", { viewBox: "0 0 42 42", class: "lab-donut w-32 h-32 mx-auto -rotate-90", role: "img" });
  svg.append(sv("circle", { cx: 21, cy: 21, r, class: "lab-c-free" }));
  let at = 0;
  for (const g of slices) {
    const len = total ? (g.bytes / total) * 100 : 0;
    if (len < 0.3) continue;
    const c = sv("circle", { cx: 21, cy: 21, r, class: categoryClass(g.name), "stroke-dasharray": `${len.toFixed(2)} ${(100 - len).toFixed(2)}`, "stroke-dashoffset": (-at).toFixed(2) });
    const title = sv("title");
    title.textContent = `${g.name}: ${bytes(g.bytes)}`;
    c.append(title);
    svg.append(c);
    at += len;
  }
  svg.setAttribute("aria-label", slices.map((g) => `${g.name} ${bytes(g.bytes)}`).join(", ") || "No storage data");
  return svg;
}

function hosting(f: LabFeed) {
  const box = $("[data-nodes]");
  if (!box) return;
  for (const n of f.hosting.nodes) {
    // cards come from the labnodes collection (LabHosting.astro); a node without an entry gets a plain card
    let card = box.querySelector(`[data-node="${CSS.escape(n.name)}"]`);
    if (!card) {
      card = document.createElement("div");
      card.className = "rounded-lg border border-gray-300 dark:border-gray-600 p-3 flex flex-col gap-2";
      card.setAttribute("data-node", n.name);
      const h = document.createElement("h3");
      h.className = "font-bold";
      h.textContent = n.name;
      const live = document.createElement("div");
      live.className = "flex flex-col gap-2 mt-auto";
      live.setAttribute("data-node-live", "");
      card.append(h, live);
      box.append(card);
    }
    const live = card.querySelector("[data-node-live]");
    if (!live) continue;
    const used = n.storage.groups.reduce((s, g) => s + g.bytes, 0);
    const cap = document.createElement("p");
    cap.className = "text-xs text-center text-gray-600 dark:text-gray-400";
    cap.textContent = n.storage.free_bytes == null && !used ? "No storage data" : `${bytes(used)} used · ${bytes(n.storage.free_bytes)} free`;
    live.replaceChildren(meter("CPU", n.cpu), meter("Memory", n.mem), donut(n.storage.groups, n.storage.free_bytes), cap);
  }
}

function rankList(sel: string, rows: { label: string; n: number }[]) {
  const ol = $(sel);
  if (!ol) return;
  if (!rows.length) {
    const li = document.createElement("li");
    li.className = "text-gray-600 dark:text-gray-400";
    li.textContent = "None in the last 24 h";
    ol.replaceChildren(li);
    return;
  }
  ol.replaceChildren(
    ...rows.map((r) => {
      const li = document.createElement("li");
      li.className = "flex justify-between gap-2";
      const a = document.createElement("span");
      a.textContent = r.label;
      const b = document.createElement("span");
      b.textContent = num(r.n);
      b.dataset.k = "count";
      li.append(a, b);
      return li;
    }),
  );
}

function security(f: LabFeed) {
  const s = f.security;
  set("sec.blocked", num(s.blocked_24h));
  set("sec.sources", num(s.sources_24h), null, "different addresses");
  const g = $("[data-dots]");
  const map = $("[data-map]") as SVGSVGElement | null;
  if (g && map) {
    const k = Number(map.dataset.k), tx = Number(map.dataset.tx), ty = Number(map.dataset.ty);
    const max = Math.max(1, ...s.countries.map((c) => c.n));
    g.replaceChildren(
      ...[...s.countries].sort((a, b) => b.n - a.n).map((c) => {
        const [cx, cy] = equalEarth(c.lon, c.lat, k, tx, ty);
        const dot = sv("circle", { cx: cx.toFixed(1), cy: cy.toFixed(1), r: (3 + 13 * Math.sqrt(c.n / max)).toFixed(1), class: "lab-dot" });
        const t = sv("title");
        t.textContent = `${c.name}: ${num(c.n)}`;
        dot.append(t);
        return dot;
      }),
    );
  }
  rankList("[data-countries]", s.countries.slice(0, 6).map((c) => ({ label: c.name, n: c.n })));
  rankList("[data-kinds]", s.kinds.slice(0, 6).map((k) => ({ label: k.kind, n: k.n })));
}

function age(): number {
  return feed ? Date.now() / 1000 - feed.generated : Infinity;
}

function freshness() {
  const a = age();
  const up = $("[data-updated]");
  if (up) up.textContent = feed ? `Updated ${ago(a)}${isSample ? " · sample data" : ""}` : "Waiting for the lab…";
  const banner = $("[data-banner]");
  if (!banner) return;
  let msg = "";
  if (isSample) msg = "Sample data: the live feed isn't connected on this site yet.";
  else if (!feed) msg = "The lab's status can't be loaded right now.";
  else if (a > STALE_S) msg = `The lab hasn't reported for ${duration(a)}. It may be offline; the numbers below are from its last report.`;
  banner.textContent = msg;
  banner.classList.toggle("hidden", !msg);
}

function render() {
  if (!feed) return;
  const stale = !isSample && age() > STALE_S;
  services(feed, stale);
  internet(feed);
  power(feed);
  hosting(feed);
  security(feed);
}

async function sample(): Promise<LabFeed> {
  const s = (await import("../content/lab-sample.json")).default as unknown as LabFeed;
  return { ...s, generated: Math.floor(Date.now() / 1000) - 12 };
}

async function load() {
  let next: LabFeed | null = null;
  try {
    const r = await fetch(FEED, { cache: "no-cache" });
    if (r.ok) {
      const j = (await r.json()) as LabFeed;
      if (j && j.v === 1) next = j;
    }
  } catch {
    /* offline or not there yet */
  }
  if (next) {
    feed = next;
    isSample = false;
  } else if (SAMPLE_OK) {
    feed = await sample();
    isSample = true;
  }
  render();
  freshness();
}

load();
setInterval(load, RELOAD_MS);
setInterval(freshness, 5_000);
