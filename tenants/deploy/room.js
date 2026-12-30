// Deploy: one crate for each repository. Green flag = the newest commit passed all its checks, orange = building (the belt runs), red and tilted = failed, no flag = nothing is known.
// Reading: { repos: [{ name, state: "passed" | "building" | "failed" | "unknown", at }] }. at = when that state began. The first three are drawn.
// Config: { "repos": ["owner/name"] }, collect.js asks GitHub. A build that passes starts a rocket.
import { P, rect, smallWidth, small, sign, shell, hm } from "../../engine/kit.js";

export default {
    name: "Deploy",
    size: "half",
    draw({ r, data, f, label }) {
        // one crate for each product; the belt runs only while something is being built
        const l = data.repos;
        shell(r, "#8b7fa8", "#6a5f88", "#4d4468");
        const run = l.some(x => x.state === "building"),
            move = run ? (f >> 1) % 4 : 0;
        rect(r.x + 1, r.y + 17, 48, 3, P.ink);
        for (let i = 0; i < 13; i++) rect(r.x + 2 + i * 4 - move + (i ? 0 : move), r.y + 18, 2, 1, P.steel);
        l.slice(0, 3).forEach((p, i) => {
            const x = r.x + 4 + i * 16,
                bad = p.state === "failed",
                now = p.state === "building",
                y = r.y + (bad ? 11 : 12) - (now ? (f >> 1) & 1 : 0),
                c = [P.red, P.butter, P.blue][i];
            if (bad)
                for (let k = 0; k < 10; k++) {
                    rect(x + k, y + (k >> 2), 1, 5, P.tan);
                    rect(x + k, y + 1 + (k >> 2), 1, 2, c);
                }
            else {
                rect(x, y, 10, 5, P.tan);
                rect(x, y, 10, 1, P.sand);
                rect(x, y + 2, 10, 2, c);
                rect(x + 9, y + 1, 1, 4, P.brown);
            }
            rect(x + 3, y - 4, 1, 4, P.ink);
            if (p.state === "unknown") return;
            if (!now || (f >> 2) & 1) {
                rect(x + 4, y - 4, 4, 2, bad ? P.red : now ? P.orange : P.lime);
                rect(x + 4, y - 2, 3, 1, bad ? P.red : now ? P.orange : P.lime);
            }
        });
        const at = l.length ? hm(Math.max(...l.map(x => x.at || 0))) : "";
        sign(r.x + 1, r.y + 1, label, P.ink, l.some(x => x.state === "failed") ? P.red : P.lime);
        small(at, r.x + r.w - 2 - smallWidth(at), r.y + 2, P.white);
    },
    card({ data }) {
        if (!data.repos.length) return { text: ["No repositories", "Name one in the config"] };
        return data.repos.slice(0, 4).map(x => [x.name, x.state === "passed" ? hm(x.at) : x.state === "unknown" ? "no checks" : x.state]);
    },
    demo({ now, mood }) {
        return {
            repos: [
                ["Shop", mood === "busy" ? "building" : mood === "down" ? "failed" : "passed"],
                ["App", "passed"],
                ["Docs", "passed"],
            ].map(([name, state], i) => ({ name, state, at: now - i * 72e5 - 6e5 })),
        };
    },
};
