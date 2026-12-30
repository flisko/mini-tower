// The network: bytes per second through all real network cards. Two looks make one reading, so the first round has none.
import fs from "node:fs";

export const every = 2;
let last = null;

async function counters(sh) {
    // [received, sent] since the computer started, or null
    if (process.platform === "linux")
        return fs
            .readFileSync("/proc/net/dev", "utf8")
            .split("\n")
            .map(l => /^\s*(\S+):\s*(.+)$/.exec(l))
            .filter(m => m && !/^(lo|docker|br-|veth|virbr|tun|tap)/.test(m[1]))
            .map(m => m[2].trim().split(/\s+/))
            .reduce(([a, b], f) => [a + +f[0], b + +f[8]], [0, 0]);
    if (process.platform === "win32") {
        const row = (await sh("netstat", ["-e"])).out
            .split("\n")
            .map(l => l.match(/\d+/g))
            .find(m => m?.length === 2);
        return row ? row.map(Number) : null;
    }
    const r = await sh("netstat", ["-ibn"]),
        cards = new Set();
    if (!r.ok) return null;
    let sum = [0, 0];
    for (const l of r.out.split("\n")) {
        const f = l.trim().split(/\s+/);
        if (!/^en\d+$/.test(f[0]) || cards.has(f[0]) || !/^<Link/.test(f[2])) continue;
        cards.add(f[0]);
        const n = f.slice(-7);
        sum = [sum[0] + (+n[2] || 0), sum[1] + (+n[5] || 0)];
    }
    return cards.size ? sum : null;
}
export async function collect({ sh }) {
    const now = await counters(sh),
        t = Date.now(),
        was = last;
    if (!now) return null;
    last = { now, t };
    if (!was || now[0] < was.now[0] || now[1] < was.now[1]) return null; // the first look, or the counters started again
    const s = (t - was.t) / 1000;
    return { down: (now[0] - was.now[0]) / s, up: (now[1] - was.now[1]) / s };
}
