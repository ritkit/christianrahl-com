// /lab/world.svg: the world outline as its own static file (built once at build time), so browsers and Cloudflare
// cache it across visits instead of it riding along in every /lab page load. Used as a CSS mask in LabSecurity.
import type { APIRoute } from "astro";
import { worldSvg } from "../../scripts/lab/world";

export const GET: APIRoute = () =>
  new Response(worldSvg(), { headers: { "Content-Type": "image/svg+xml" } });
