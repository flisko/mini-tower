// GPU Club: the graphics processor. Below 4 % the cleaner sweeps the floor, above it the disco opens; the busier the chip, the more dancers.
// Reading: { busy: 0..1 }.
import { P, rect, dither, disc, textWidth, textOutlined, person, sign, closed } from "../../engine/kit.js";

export default {
    name: "GPU Club",
    size: "full",
    draw({ r, data, t, f, label }) {
        const v = data.busy,
            on = v > 0.04,
            beat = f >> 1;
        rect(r.x, r.y, r.w, 21, on ? "#2b1640" : "#1c1830");
        const cols = [P.pink, P.butter, P.aqua, P.orange, P.lilac, P.lime];
        if (on)
            for (let i = 0; i < 5; i++) {
                const a = Math.sin(t * 1.7 + i * 1.3) * 14,
                    x = r.x + 12 + i * 19,
                    c = cols[(i + (beat >> 2)) % 6];
                for (let k = 0; k < 17; k++) dither(x + (a * k) / 17 - k / 5, r.y + 2 + k, 1 + k / 2.5, 1, c, 0.32);
                rect(x - 1, r.y, 3, 2, c);
            }
        for (let i = 0; i < 17; i++)
            rect(r.x + i * 6, r.y + 18, 6, 3, on ? cols[(i * 7 + (beat >> 1) * 5) % 6] : i & 1 ? "#2c2748" : "#373158");
        rect(r.x, r.y + 18, r.w, 1, on ? P.white : "#4a4470");
        rect(r.x + 50, r.y, 1, 3, P.steel);
        disc(r.x + 50, r.y + 6, 3, on ? P.silver : P.steel);
        for (let i = 0; i < 5; i++) rect(r.x + 48 + ((i * 3 + beat) % 6), r.y + 4 + i, 1, 1, on ? P.white : P.dusk);
        if (on) {
            const n = 2 + Math.round(v * 6);
            for (let i = 0; i < n; i++)
                person(r.x + 20 + i * 9 + (i > 2 ? 8 : 0), r.y + 18 - ((beat + i) % 4 === 0 ? 1 : 0), {
                    shirt: cols[i % 6],
                    pants: cols[(i + 3) % 6],
                    hair: [P.bark, P.orange, P.ink][i % 3],
                    skin: i & 1 ? P.skin2 : P.skin,
                    pose: "wave",
                    f: beat + i,
                    flip: ((beat >> 2) + i) & 1,
                });
        } else {
            const k = (t * 4) % 130,
                x = r.x + 18 + (k < 65 ? k : 130 - k);
            person(x, r.y + 18, { shirt: P.steel, pants: P.dusk, pose: "carry", f: f >> 2, flip: k > 65 });
            rect(x + (k < 65 ? 6 : -2), r.y + 8, 1, 9, P.tan);
            rect(x + (k < 65 ? 5 : -3), r.y + 16, 3, 2, P.butter);
        }
        sign(r.x + 1, r.y + 1, label, P.ink, on ? P.pink : P.lilac);
        const p = Math.round(v * 100) + "%";
        textOutlined(p, r.x + r.w - textWidth(p) - 2, r.y + 2, on ? P.butter : P.lilac, P.ink);
    },
    card({ data }) {
        return [
            ["BUSY", Math.round(data.busy * 100) + "%"],
            ["MOOD", data.busy > 0.04 ? "disco!" : "closed"],
        ];
    },
    demo({ mood }) {
        return { busy: mood === "calm" ? 0 : 0.46 };
    },
};
