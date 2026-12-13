// What each node is, shown on its /lab card. Keyed by the feed's node name ("Node 1"…). Public text: hardware
// and role only (no hostnames, addresses or software versions). Edit here when a node changes.
export const NODE_ABOUT: Record<string, string> = {
  "Node 1":
    "A custom-built 3U rackmount server: 24-thread Xeon, 128 GB of memory, the big disk pool and a small GPU for video. Holds the files and the media.",
  "Node 2": "A Lenovo desktop: 12-thread Core i7, 48 GB of memory. Runs networking, sign-in, VPN and mail.",
  "Node 3":
    "Node 2's Lenovo twin. Runs monitoring, logs, remote desktop and the Wi-Fi controller, and takes over networking if Node 2 goes down.",
};
