// Contract for /lab/data.json, the public home-lab feed.
// The feed is built in the home lab (Watchtower, wt-sitefeed) from summary series only and uploaded to the
// site's S3 bucket every 30 s. It never contains addresses, hostnames, names, titles or folder names.
// Bump `v` when a field changes meaning; the page shows "unknown format" for any other version.

/** 0 = working, 1 = needs attention, 2 = down, null = no data */
export type Status = 0 | 1 | 2 | null;

export interface LabFeed {
  v: 1;
  /** Unix seconds when the lab built this snapshot */
  generated: number;
  /** In display order */
  services: { name: string; status: Status }[];
  internet: {
    up: 0 | 1 | null;
    rtt_ms: number | null;
    jitter_ms: number | null;
    loss_pct: number | null;
    /** Last speed test, Mbps */
    down_mbps: number | null;
    up_mbps: number | null;
    /** Traffic right now, Mbps */
    in_mbps: number | null;
    out_mbps: number | null;
    /** 95th percentile download over 24 h, Mbps */
    in_p95_24h: number | null;
    /** Moments with packet loss over 24 h */
    outages_24h: number | null;
    /** 24 h of [unix seconds, Mbps], 10 min steps */
    series: { in: [number, number][]; out: [number, number][] };
  };
  power: {
    /** 0 on mains, 1 on battery, 2 battery low, 3 dead (battery fault), null = no data */
    status: 0 | 1 | 2 | 3 | null;
    charge_pct: number | null;
    runtime_s: number | null;
    load_pct: number | null;
    outages_30d: number | null;
    outage_s_30d: number | null;
  };
  hosting: {
    nodes: {
      /** "Node 1", "Node 2", "Node 3": never a hostname */
      name: string;
      /** 0..1 */
      cpu: number | null;
      /** 0..1 */
      mem: number | null;
      storage: {
        free_bytes: number | null;
        /** Generic categories only */
        groups: { name: Category; bytes: number }[];
      };
    }[];
  };
  security: {
    /** Blocked connection attempts, last 24 h */
    blocked_24h: number | null;
    /** Distinct sources behind them, last 24 h */
    sources_24h: number | null;
    /** By country only; lat/lon is the country's centre */
    countries: { code: string; name: string; lat: number; lon: number; n: number }[];
    /** How they tried, e.g. "SSH", "Web (https)", "Other TCP" */
    kinds: { kind: string; n: number }[];
  };
}

export const CATEGORIES = ["Media", "Games", "Personal files", "Virtual machines", "Other"] as const;
export type Category = (typeof CATEGORIES)[number];
