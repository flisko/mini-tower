// Effects for shows: a closing circle, a comic star with a word in it, confetti, a fountain, sprites in double size.
import { P, rect, textWidth, text } from "./kit.js";

export function iris(cx, cy, r, c = P.ink) {
    for (let y = 0; y < 180; y++) {
        const q = r * r - (y - cy) * (y - cy),
            w = q > 0 ? Math.sqrt(q) | 0 : -1;
        if (w < 0) rect(0, y, 320, 1, c);
        else {
            if (cx - w > 0) rect(0, y, cx - w, 1, c);
            if (cx + w < 320) rect(cx + w, y, 320 - cx - w, 1, c);
        }
    }
}
export function ring(cx, cy, r, r0, c) {
    for (let y = -r; y <= r; y++) {
        const a = Math.sqrt(r * r - y * y + r * 0.6) | 0,
            b = Math.abs(y) < r0 ? Math.sqrt(r0 * r0 - y * y) | 0 : -1;
        if (b < 0) rect(cx - a, cy + y, a * 2 + 1, 1, c);
        else {
            rect(cx - a, cy + y, a - b, 1, c);
            rect(cx + b + 1, cy + y, a - b, 1, c);
        }
    }
}
export function burst(x, y, s, k, fill = P.butter, edge = P.red) {
    // comic star with a word in it
    if (k <= 0) return;
    const w = textWidth(s) / 2 + 9,
        m = Math.min(1, k * 5),
        rx = w * m,
        ry = 13 * m;
    for (let j = (-ry - 2) | 0; j <= ry + 2; j++)
        for (let i = (-rx - 2) | 0; i <= rx + 2; i++) {
            const a = Math.atan2(j / ry, i / rx),
                q = Math.hypot(i / rx, j / ry),
                e = 0.72 + 0.28 * Math.abs((((a / Math.PI) * 7 + 14) % 1) * 2 - 1);
            if (q < e + 0.16) rect(x + i, y + j, 1, 1, q < e ? fill : edge);
        }
    if (m === 1) text(s, x - (textWidth(s) >> 1), y - 3, P.ink);
}
export const PARTY_COLORS = [P.red, P.butter, P.lime, P.pink, P.aqua, P.white];
export function confetti(T, x0, x1, top = 0) {
    if (T < 0) return;
    for (let i = 0; i < 80; i++) {
        const y = top - 12 + T * (26 + (i % 7) * 7) - i * 1.7,
            x = x0 + ((i * 53) % (x1 - x0)) + Math.sin(T * 3 + i) * 5;
        if (y > top - 2 && y < 180) rect(x, y, 1 + (Math.sin(T * 9 + i * 2) > 0 ? 1 : 0), 2, PARTY_COLORS[i % 6]);
    }
}
export function fountain(T, x, y) {
    for (let i = 0; i < 40; i++) {
        const k = T - i * 0.05;
        if (k < 0 || k > 1.6) continue;
        rect(x + (((i * 37) % 41) - 20) * k * 1.4, y - (34 + (i % 5) * 7) * k + 42 * k * k, 2, 1 + (i & 1), PARTY_COLORS[i % 6]);
    }
}
export function bigSprite(x, y, rows, map, k, vflip) {
    rows.forEach((l, j) => {
        const yy = vflip ? rows.length - 1 - j : j;
        for (let i = 0; i < l.length; i++) if (map[l[i]]) rect(x + i * k, y + yy * k, k, k, map[l[i]]);
    });
}
