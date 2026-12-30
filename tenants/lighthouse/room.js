// The lighthouse on the roof: one service you care about. Its lamp burns while the service is up.
// Reading: { up: true, since: 1767000000000, players: 3 }. since = when it started, players = people on it right now (both optional).
// Config: { "name": "Game server", "check": "port:25565" }
import { P, rect, dither, sprite, text, SPRITES, COLORS, span } from "../../engine/kit.js";

export default {
    name: "Lighthouse",
    outside: { x: 98, y: 5, w: 31, h: 40 },
    draw({ data, t, night }) {
        const d = data || {};
        for (let y = 18; y < 45; y++) {
            const w = 8 + Math.round(((y - 18) / 27) * 5),
                x = 108 - (w >> 1);
            rect(x, y, w, 1, (((y - 18) / 7) | 0) & 1 ? P.brick : P.white);
            rect(x + w - 2, y, 2, 1, (((y - 18) / 7) | 0) & 1 ? "#83343a" : P.silver);
        }
        rect(102, 17, 13, 1, P.ink);
        rect(102, 15, 1, 2, P.ink);
        rect(114, 15, 1, 2, P.ink);
        rect(104, 10, 9, 7, P.dusk);
        const lit = d.up;
        rect(105, 11, 7, 5, lit ? P.butter : P.night);
        if (lit) rect(107, 12, 3, 3, P.white);
        rect(103, 9, 11, 1, P.brick);
        rect(105, 7, 7, 2, P.red);
        rect(107, 6, 3, 1, P.red);
        rect(108, 4, 1, 2, P.ink);
        rect(106, 38, 4, 7, P.bark);
        rect(107, 27, 2, 3, P.navy);
        if (lit && night) {
            const a = t * 0.9,
                c = Math.cos(a),
                L = Math.abs(c) * 96,
                s = c > 0 ? 1 : -1;
            for (let i = 5; i < L; i++) {
                const h = 1 + i * 0.14;
                dither(108 + i * s, 13 - h / 2, 1, h + 1, d.players ? P.pink : P.butter, 0.5 * (1 - i / 110));
            }
        }
        if (d.players) {
            text(String(d.players), 118, 27, P.pink);
            sprite(125, 29, SPRITES.heart, COLORS);
        }
    },
    card({ data, now }) {
        return data.up
            ? [
                  ["LAMP", "lit"],
                  ["PEOPLE", data.players ?? "-"],
                  ["UP", data.since ? span((now - data.since) / 1000) : "-"],
              ]
            : [["LAMP", "dark"]];
    },
    demo({ now, mood }) {
        return mood === "down" ? { up: false } : { up: true, since: now - 1218e3, players: mood === "busy" ? 3 : 1 };
    },
};
