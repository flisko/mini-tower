// Storage: how full the disk is. The shelves fill with boxes.
// Reading: { used, total } in bytes.
import { P, rect, smallWidth, person, sign, shell, gb } from "../../engine/kit.js";

export default {
    name: "Storage",
    label: "DISK",
    size: "half",
    draw({ r, data, t, f, label }) {
        shell(r, "#8f9aa0", "#6f7a80", P.steel);
        const pc = data.total ? data.used / data.total : 0,
            n = Math.round(pc * 24),
            cc = [P.clay, P.tan, P.leaf, P.blue];
        for (let j = 0; j < 3; j++) {
            rect(r.x + 1, r.y + 12 + j * 4 - 0, 33, 1, P.dusk);
            for (let i = 0; i < 8; i++) if (j * -8 + 16 + i < n) rect(r.x + 2 + i * 4, r.y + 9 + j * 4, 3, 3, cc[(i * 3 + j) % 4]);
        }
        person(r.x + 40 + ((Math.sin(t * 0.5) * 3) | 0), r.y + 20, {
            shirt: P.orange,
            pants: P.blue,
            hat: P.butter,
            pose: "carry",
            f: f >> 2,
            flip: Math.cos(t * 0.5) < 0,
        });
        sign(r.x + 1, r.y + 1, label);
        const p = Math.round(pc * 100) + "%";
        sign(r.x + r.w - smallWidth(p) - 5, r.y + 1, p, P.ink, pc > 0.9 ? P.red : P.white);
    },
    card({ data }) {
        return [
            ["USED", gb(data.used)],
            ["FREE", gb(data.total - data.used)],
            ["OF", gb(data.total)],
        ];
    },
    demo({ mood }) {
        return { total: 494384795648, used: mood === "down" ? 471e9 : 143376736256 };
    },
};
