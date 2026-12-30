// A new version is live: a rocket leaves the roof.
// Event: { kind: "live", name: "Shop", color: "#d8343f", text: "IS LIVE" } (color and text are optional)
import { COLORS, P, SPRITES, dither, rect, sprite } from "../engine/kit.js";

export default {
    length: 4.6,
    keep: 600,
    before({ e, T, stage }) {
        if (T < 4.2) stage.sign = [String(e.name || "UPDATE").toUpperCase(), String(e.text || "IS LIVE").toUpperCase()];
    },
    after({ e, T, f, sky }) {
        const k = Math.max(0, T - 1.1),
            y = 33 - k * k * 14,
            x = 247 + (T < 1.1 ? f & 1 : 0);
        for (let i = 0; i < 16; i++) {
            // the smoke stays where the rocket was
            const q = T - i * 0.13;
            if (q < 0 || q > 1.8) continue;
            const y0 = 45 - Math.max(0, i * 0.13 - 1.1) ** 2 * 14,
                w = 3 + q * 5;
            dither(
                252 - w / 2 + Math.sin(i * 7) * q * 5,
                Math.min(40, y0 + q * 3),
                w,
                w * 0.8,
                sky.dark ? P.steel : P.white,
                0.75 - q * 0.4,
            );
        }
        if (y < -14) return;
        if (T > 0.5) {
            const h = 3 + (f % 3);
            rect(x + 4, y + 11, 3, h, P.orange);
            rect(x + 5, y + 11, 1, h + 1, P.butter);
        }
        sprite(x, y, SPRITES.rocket, { ...COLORS, r: /^#[0-9a-f]{6}$/i.test(e.color || "") ? e.color : P.red, q: P.sky });
    },
    demo: () => ({ name: "Shop" }),
};
