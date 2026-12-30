// Reads the counters of cloudflared (start it with --metrics 127.0.0.1:20241). When they do not answer, the tunnel is not running. Anything else: push { up, requests }.
import { alive } from "../../lib/checks.js";

export const every = 5;
export async function collect({ options, previous, now, get }) {
    if (!options.metrics) return null;
    const text = await get(options.metrics, { ms: 3000 }).catch(() => ""),
        n = name => +(new RegExp(`^${name} (\\S+)`, "m").exec(text)?.[1] || 0),
        links = n("cloudflared_tunnel_ha_connections");
    return {
        ...alive(links > 0, previous, now, options.name || "Cloud"),
        links,
        requests: text ? n("cloudflared_tunnel_total_requests") : previous?.requests,
    };
}
