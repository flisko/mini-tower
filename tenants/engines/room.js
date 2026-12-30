// The engine room and the chimney: the processor. One piston for each core (more than 12 share), the fire is its load, the smoke its heat.
// Reading: { cores: [0..1, ...], total: 0..1, load, uptime, temp }. uptime in seconds, temp in °C or null.
import { P, rect, clamp, dither, small, text, span } from "../../engine/kit.js";

const fire = [],
    piston = [],
    smoke = [];

export default {
    name: "Engine room",
    outside: { x: 96, y: 138, w: 219, h: 20 },
    draw({ data, t, dt, sky }) {
        const d = data || { cores: [], total: 0 };
        rect(234, 30, 8, 15, P.brick);
        rect(233, 29, 10, 2, "#83343a");
        for (let y = 33; y < 45; y += 3) rect(234, y, 8, 1, "#8f3b36");
        const load = d.total,
            temp = d.temp || 40;
        if (Math.random() < 0.05 + load * 0.5 + clamp((temp - 45) / 60) * 0.3) smoke.push([238, 28, 0, Math.random()]);
        for (let i = smoke.length - 1; i >= 0; i--) {
            const s = smoke[i];
            s[1] -= 0.35;
            s[0] += 0.12 + s[3] * 0.25;
            s[2] += 0.02;
            const r = (1 + s[2] * 2.2) | 0;
            if (s[2] > 1) smoke.splice(i, 1);
            else dither(s[0] - r, s[1] - r, r * 2 + 1, r * 2 + 1, sky.dark ? "#6c6a94" : temp > 80 ? P.dusk : P.white, 0.9 - s[2] * 0.75);
        }
        rect(94, 138, 223, 22, P.dusk);
        rect(96, 139, 219, 20, "#2a2136");
        rect(96, 139, 219, 1, P.ink);
        for (let i = 0; i < 219; i += 12) rect(96 + i, 141, 6, 1, "#3b2f4b");
        rect(94, 159, 223, 1, P.ink);
        const n = Math.min(12, d.cores.length),
            w = Math.min(24, Math.floor(170 / n) - 1);
        let x = 98;
        for (let i = 0; i < n; i++) {
            const share = d.cores.filter((_, k) => k % n === i),
                v = share.reduce((a, b) => a + b, 0) / share.length,
                y = 158;
            fire[i] = (fire[i] || 0) + (v - (fire[i] || 0)) * 0.25;
            const c = fire[i];
            piston[i] = (piston[i] || i) + dt * (0.6 + c * 16);
            const up = Math.round((Math.sin(piston[i]) + 1) * 2);
            rect(x + (w >> 1) - 1, y - 14 - up, 2, 6, P.silver);
            rect(x + (w >> 1) - 3, y - 15 - up, 6, 2, P.steel);
            rect(x, y - 11, w, 11, P.steel);
            rect(x, y - 11, w, 1, P.silver);
            rect(x + w - 1, y - 10, 1, 10, "#5b5566");
            rect(x + 2, y - 8, w - 4, 7, P.ink);
            const high = 1 + Math.round(c * 5);
            for (let k = 0; k < w - 6; k++) {
                const h = clamp(high + ((k * 5 + ((t * 9) | 0) * 3 + i) % 3) - 1, 1, 6),
                    core = Math.max(1, h >> 1);
                rect(x + 3 + k, y - 2 - h, 1, h, c > 0.75 ? P.red : P.clay);
                rect(x + 3 + k, y - 2 - core, 1, core, c > 0.4 ? P.white : P.butter);
            }
            x += w + 1;
        }
        const p = data ? Math.round(d.total * 100) + "%" : "-";
        small("CPU", 273, 142, P.lilac);
        text(p, 287, 141, d.total > 0.85 ? P.red : P.butter);
        const c = d.temp;
        small("HEAT", 269, 152, P.lilac);
        text(c ? Math.round(c) + "°" : "-", 287, 151, c > 90 ? P.red : c > 70 ? P.orange : P.cream);
    },
    card({ data }) {
        return [
            ["BUSY", Math.round(data.total * 100) + "%"],
            ["LOAD", data.load == null ? "-" : data.load.toFixed(1)],
            ["HEAT", data.temp ? Math.round(data.temp) + "°C" : "-"],
            ["UP", span(data.uptime)],
        ];
    },
    news({ data }) {
        return ["Up for " + span(data.uptime)];
    },
    demo({ mood, t }) {
        const k = mood === "busy" ? 0.7 : 0.08;
        return {
            cores: Array.from({ length: 12 }, (_, i) => clamp(k + Math.sin(i * 2.1 + t * 0.2) * k * 0.6)),
            total: k,
            temp: mood === "busy" ? 78 : 46,
            load: k * 9,
            uptime: 174054 + t,
        };
    },
};
