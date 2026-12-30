// The water tower: memory. It drips while the computer swaps, and once in a while a duck crosses it.
// Reading: { used, total, swap } in bytes.
import { COLORS, g, P, rect, clamp, sprite, textWidth, small, textOutlined, SPRITES, short, gb } from "../../engine/kit.js";
import { rare } from "../../engine/world.js";

export default {
    name: "Memory",
    outside: { x: 262, y: 10, w: 36, h: 35 },
    draw({ data, t }) {
        const mem = data ? data.used / data.total : 0;
        for (const x of [266, 292]) rect(x, 37, 2, 8, P.brown);
        rect(268, 41, 24, 1, P.brown);
        rect(264, 16, 32, 21, P.bark);
        rect(265, 17, 30, 19, "#d9c4a0");
        const lv = Math.round(mem * 19);
        for (let x = 0; x < 30; x++) {
            const h = clamp(lv + Math.round(Math.sin(t * 2 + x * 0.5) * 0.8), 0, 19);
            rect(265 + x, 36 - h, 1, h, mem > 0.9 ? P.red : P.blue);
            rect(265 + x, 36 - h, 1, 1, mem > 0.9 ? P.pink : P.sky);
        }
        for (let k = 0; k < 4; k++) rect(264 + k * 4, 15 - k, 32 - k * 8, 1, P.brick);
        const p = data ? Math.round(mem * 100) + "%" : "-";
        textOutlined(p, 280 - (textWidth(p) >> 1), 23, P.white, P.ink);
        rect(273, 37, 15, 7, P.ink);
        small("RAM", 275, 38, P.cream);
        {
            const k = rare(t, 420, 9, 60);
            if (k >= 0) {
                const y = 36 - lv,
                    x = 263 + k * 3.4,
                    dive = clamp((k - 7.2) / 0.8) * 6;
                g.save();
                g.beginPath();
                g.rect(265, 17, 30, Math.max(0, y - 16));
                g.clip();
                sprite(x, y - 3 + dive + Math.round(Math.sin(t * 2 + (x - 265) * 0.5) * 0.8), SPRITES.duck, { ...COLORS, k: P.ink }, true);
                g.restore();
                if (k > 8) for (let i = 0; i < 3; i++) rect(x + i * 2, y + 5 - (k - 8) * 5 - i, 1, 1, P.white);
            }
        } // a rubber duck crosses the memory
        if (data && data.swap > 5e8) {
            const k = (t * 1.5) % 1;
            rect(294, 37 + k * 7, 1, 2, P.sky);
        }
    },
    card({ data }) {
        return [
            ["USED", gb(data.used)],
            ["OF", gb(data.total)],
            ["SWAP", data.swap == null ? "-" : data.swap > 1e7 ? short(data.swap) + "B" : "none"],
        ];
    },
    demo({ mood }) {
        return { used: mood === "busy" ? 21e9 : 10.3e9, total: 25769803776, swap: mood === "busy" ? 9e8 : 0 };
    },
};
