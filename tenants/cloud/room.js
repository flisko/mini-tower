// The cloud and the pipe into the tower: whatever connects you with the internet, such as a Cloudflare tunnel or a reverse proxy. Each capsule is a request.
// Reading: { up: true, requests: 1234, links: 4 }. requests = a counter that only grows, links = open connections (optional).
// Config: { "metrics": "http://127.0.0.1:20241/metrics" } for cloudflared
import { P, rect, smallWidth, small, closed, short } from "../../engine/kit.js";

const capsules = [];
let seen = null;

export default {
    name: "Cloud",
    outside: { x: 179, y: 4, w: 42, h: 17 },
    draw({ data, t, label }) {
        const on = data && data.up,
            cy = 5 + Math.round(Math.sin(t * 0.6));
        rect(199, 16, 3, 21, on ? "#dff1ef" : P.dusk);
        rect(200, 16, 1, 21, on ? "#a9d3d3" : P.ink);
        rect(185, cy, 14, 4, P.white);
        rect(193, cy - 2, 16, 6, P.white);
        rect(180, cy + 4, 40, 7, P.white);
        rect(182, cy + 11, 36, 1, "#b9d4dc");
        rect(180, cy + 9, 40, 2, "#dbe9ea");
        small(label, 200 - (smallWidth(label) >> 1), cy + 4, on ? P.blue : data ? P.red : P.steel);
        if (data) {
            const n = seen == null ? 0 : data.requests - seen;
            seen = data.requests;
            for (let i = 0; i < Math.min(n, 6); i++) capsules.push({ y: 14 - i * 9 });
        }
    },
    front({ dt }) {
        // the pipe goes on inside the lift shaft
        rect(199, 46, 3, 82, "#4a6a78");
        rect(200, 46, 1, 82, "#2f4752");
        for (let i = capsules.length - 1; i >= 0; i--) {
            const c = capsules[i];
            c.y += dt * 55;
            if (c.y >= 127) capsules.splice(i, 1);
            else if ((c.y > 16 && c.y < 37) || c.y > 46) {
                rect(199, c.y, 3, Math.min(5, 128 - c.y), P.orange);
                rect(200, c.y + 1, 1, 2, P.white);
            }
        }
    },
    card({ data }) {
        return [
            ["STATE", data.up ? "open" : "closed"],
            ["LINKS", data.links ?? "-"],
            ["VISITS", short(data.requests || 0)],
        ];
    },
    demo({ now, mood }) {
        return { up: mood !== "down", links: mood === "down" ? 0 : 4, requests: Math.floor(now / (mood === "busy" ? 400 : 1500)) % 1e6 };
    },
};
