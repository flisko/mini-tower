// Somebody starred the repository: a shooting star crosses the sky and lands in the star room (or behind the houses when there is none).
// Event: { kind: "star", stars: 1235, added: 1, repo: "owner/name" }
import { P, dither, rect } from "../engine/kit.js";
import { PARTY_COLORS, burst } from "../engine/effects.js";
import { amount, ease, part } from "../engine/shows.js";
import { bell, tone } from "../engine/sound.js";
import { world } from "../engine/world.js";

const LAND = 2.4;
const goal = () => {
    const r = world.tenants.stars;
    return r ? [r.x + r.w / 2, r.y + 8] : [50, 128];
};

export default {
    length: 8,
    keep: 3600,
    rank: 1,
    prepare: e => ({ ...e, repo: String(e.repo ?? ""), stars: amount(e.stars), added: amount(e.added) || 1 }),
    join: list => ({ ...list.at(-1), added: list.reduce((a, e) => a + (e.added || 1), 0) }),
    sounds: [
        [0.1, at => tone(at, 2600, 2.1, 0.04, "triangle", 700)],
        [LAND, at => [76, 83, 88, 95].forEach((n, i) => bell(at + i * 0.09, 440 * 2 ** ((n - 69) / 12), 0.12, 0.9))],
    ],
    window: e => ({
        at: "stars",
        title: "New star",
        text: ["Star no. " + e.stars, e.added > 1 ? e.added + " new ones at once" : "Somebody likes " + (e.repo || "it").split("/").pop()],
    }),
    before({ T, e, stage }) {
        if (T < 6) stage.sign = ["NEW STAR", "NO. " + e.stars];
        if (T > LAND) stage.cheer = r => r.id === "stars" || r.id === "agents";
    },
    after({ T, e, t }) {
        const [gx, gy] = goal(),
            way = k => [330 + (gx - 330) * k, 4 + (gy - 4) * k * k];
        if (T < LAND) {
            const k = ease(T / LAND) * 0.6 + (T / LAND) * 0.4;
            for (let i = 40; i > 0; i--) {
                const q = k - i * 0.008;
                if (q < 0) continue;
                const [x, y] = way(q);
                dither(x, y - 1, 3, 3, i < 12 ? P.white : i < 26 ? P.butter : P.orange, 1 - i / 42);
            }
            const [x, y] = way(k);
            rect(x - 2, y, 7, 1, P.white);
            rect(x + 1, y - 3, 1, 7, P.white);
            rect(x, y - 1, 3, 3, P.butter);
            if ((t * 10) & 1) {
                rect(x - 1, y - 2, 1, 1, P.butter);
                rect(x + 3, y + 2, 1, 1, P.butter);
            }
        } else {
            const q = part(T, LAND, LAND + 1.6); // it bursts into small ones
            if (q < 1)
                for (let i = 0; i < 28; i++) {
                    const a = i * 0.224,
                        r = ease(q) * (18 + (i % 4) * 9);
                    if (q < 0.7 || (i + ((t * 9) | 0)) % 3)
                        rect(gx + Math.cos(a) * r, gy + Math.sin(a) * r * 0.6 + q * q * 12, 1 + (i & 1), 1 + (i & 1), PARTY_COLORS[i % 6]);
                }
            if (T < LAND + 2.2) burst(gx, gy - 14, "+" + (e.added || 1), T - LAND);
        }
    },
    demo: () => ({ stars: 1338, added: 1, repo: "you/your-repo" }),
};
