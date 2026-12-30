// New order: a sleigh, airship or UFO brings a crate, a giant printer prints the order number, the last digit sticks, the till rings and it rains the amount in coins.
// Event: { kind: "order", no: "#1024", cents: 4990, country: "SE", name: "Two mugs", facts: ["2 pcs", "1.2 kg"], hex: "#e8622c", express: true, heavy: true }. Only "no" is required.
import {
    plain,
    UFO,
    DEER,
    canvas,
    g,
    P,
    rect,
    clamp,
    BAYER,
    dither,
    sprite,
    frame,
    disc,
    F7,
    smallWidth,
    textWidth,
    small,
    text,
    digit,
    flag,
    mix,
    crowd,
    person,
    SPRITES,
    COLORS,
    light,
    SLEIGH,
    moneyExact,
} from "../engine/kit.js";
import { iris, ring, burst, confetti, bigSprite, PARTY_COLORS } from "../engine/effects.js";
import { amount, ease, part, words } from "../engine/shows.js";
import { bell, hiss, hz, tone } from "../engine/sound.js";
import { PLACE } from "../engine/world.js";

const num = no => +String(no).replace(/\D/g, "") || 0,
    RIDES = ["sleigh", "airship", "ufo"];
const glyph = c => F7[c] || F7["?"];
let rides = 0;
// Money rain: one coin for every dollar (or euro, or pound), one note for every fifty. It stays on the edge of the stage.
const loot = e => {
    const eur = Math.round((e.cents || 0) / 100);
    return { notes: Math.min(40, (eur / 50) | 0), coins: Math.min(60, eur % 50), n: Math.min(40, (eur / 50) | 0) + Math.min(60, eur % 50) };
};
const lands = i => 0.45 + i * 0.045 + ((i * 37) % 11) * 0.02; // seconds after the till rings
function coinRain(T, e, f) {
    const m = loot(e);
    for (let i = 0; i < m.n; i++) {
        const note = i < m.notes,
            k = T - lands(i) + 0.75,
            x = 8 + ((i * 97 + i * i * 13) % 296),
            floor = 148 - ((i * 7) % 9),
            y =
                k < 0
                    ? -20
                    : k < 0.75
                      ? -10 + (floor + 10) * (k / 0.75) ** 1.6
                      : floor - Math.abs(Math.sin((k - 0.75) * 9)) * 7 * Math.exp(-(k - 0.75) * 6);
        if (k < 0) continue;
        const lies = k > 1.6;
        if (note) {
            const dx = lies ? 0 : Math.sin(k * 7 + i) * 4;
            rect(x + dx, y - 5, 13, 7, P.moss);
            rect(x + dx + 1, y - 4, 11, 5, P.mint);
            rect(x + dx + 5, y - 3, 3, 3, P.moss);
        } else if (lies) {
            rect(x, y - 1, 6, 2, P.orange);
            rect(x + 1, y - 1, 4, 1, P.butter);
        } else {
            const w = [7, 5, 1, 5][(f + i) & 3],
                a = x + 3 - (w >> 1);
            if (w > 1) rect(a + 1, y - 7, w - 2, 7, P.orange);
            rect(a, y - 6, w, 5, P.orange);
            if (w > 1) {
                rect(a + 1, y - 6, w - 2, 5, P.butter);
                rect(a + 1, y - 6, 1, 3, P.white);
            }
            if (w === 7) rect(a + 3, y - 5, 1, 3, P.clay);
        }
    }
}

function crate(x, y, t) {
    rect(x, y, 11, 10, P.brown);
    rect(x + 1, y + 1, 9, 8, P.orange);
    rect(x + 1, y + 1, 9, 1, P.butter);
    rect(x + 5, y + 1, 1, 8, P.white);
    rect(x + 1, y + 5, 9, 1, P.white);
    if (((t * 6) | 0) % 3 === 0) {
        rect(x + 8, y - 2, 1, 5, P.white);
        rect(x + 6, y, 5, 1, P.white);
    }
}

// ---- who brings it. x, y = the point the crate hangs from
const RIDE = {
    airship(x, y, t, f, e) {
        y -= 15;
        const tail = 34;
        rect(x + tail - 6, y - 11, 9, 7, P.brick);
        rect(x + tail - 6, y + 5, 9, 7, P.brick);
        rect(x + tail - 4, y - 10, 7, 1, P.red);
        for (let j = -10; j <= 10; j++) {
            const w = (38 * Math.sqrt(1 - (j / 10.6) ** 2)) | 0;
            rect(x - w, y + j, w * 2, 1, j < -6 ? P.white : j < 4 ? P.cream : j < 8 ? P.sand : P.tan);
            if (j === -7 || j === 6) rect(x - w, y + j, w * 2, 1, P.red);
        }
        rect(x - 27, y - 5, 54, 10, P.ink);
        const s = e.express ? "EXPRESS ORDER" : "NEW ORDER";
        if (((t * 4) | 0) % 4) small(s, x - (smallWidth(s) >> 1), y - 2, e.express ? P.red : P.lime);
        rect(x - 8, y + 10, 16, 5, P.brown);
        for (let i = 0; i < 4; i++) rect(x - 6 + i * 4, y + 11, 2, 2, P.butter);
        rect(x + 9, y + 11 + (f & 1) * 2 - 2, 1, 5, P.silver);
    },
    ufo(x, y, t, f) {
        const blink = (f >> 1) % 3,
            w = 7 + (f & 1);
        sprite(x - 17, y - 14, SPRITES.ufo, { ...UFO, y: blink ? P.butter : P.white, p: blink === 1 ? P.white : P.pink });
        for (let j = 0; j < 26; j++) dither(x - w - j / 5, y + j, w * 2 + j / 2.5, 1, P.lime, 0.38);
    },
    sleigh(x, y, t, f) {
        const hop = i => Math.round(Math.sin(t * 9 + i * 1.6) * 1.5);
        y -= 12;
        rect(x - 41, y + 4, 36, 1, P.bark);
        for (let i = 0; i < 3; i++)
            sprite(x - 50 + i * 13, y - 2 + hop(i), ((f >> 1) + i) & 1 ? SPRITES.deerA : SPRITES.deerB, {
                ...DEER,
                n: i ? P.ink : (f >> 2) & 1 ? P.red : P.pink,
            });
        sprite(x - 9, y, SPRITES.sleigh, SLEIGH);
        for (let i = 0; i < 12; i++) {
            const k = (t * 1.3 + i / 12) % 1;
            rect(x + 12 + k * 40, y + 5 + Math.sin(i * 4 + t * 3) * 6 + k * 8, 1, 1, i & 1 ? P.white : P.butter);
        }
    },
};

// ---- the giant printer. Number: 5 x 7 letters, each pixel 6 x 6, printed in layers of 2, with depth to the upper right
const Z = 6,
    TOP = 62,
    BED = TOP + 7 * Z,
    DEEP = 4,
    on = (c, col, row) => row >= 0 && col >= 0 && col < c.length && (c[col] >> row) & 1;
function solid(ch, x, y, m, cut, nx = 1e9) {
    // cut = first finished line from the top; nx = how far the nozzle is on the line above it
    const c = glyph(ch);
    for (let k = DEEP; k >= 0; k--)
        for (let l = Math.max(0, cut - 1); l < 7 * Z; l++) {
            const row = (l / Z) | 0;
            for (let i = 0; i < c.length; i++) {
                if (!on(c, i, row)) continue;
                let w = Z;
                const X = x + i * Z + k,
                    Y = y + l - k;
                if (l < cut) {
                    w = Math.min(Z, nx - x - i * Z);
                    if (w <= 0 || k) continue;
                }
                const top = (l <= cut && cut > 0) || (l % Z === 0 && !on(c, i, row - 1));
                rect(X, Y, w, 1, k ? (top ? m.lite : m.dark) : top && l < 2 ? m.lite : (l >> 1) & 1 ? m.base : m.line);
                if (!k && !on(c, i - 1, row)) rect(X, Y, 1, 1, m.lite);
            }
        }
}
const RAYS = {};
function rays(kind, n) {
    // eight still pictures of turning sun rays, painted once
    const key = kind + n;
    if (RAYS[key]) return RAYS[key];
    const cv = Object.assign(document.createElement("canvas"), { width: 320, height: 180 }),
        c = cv.getContext("2d"),
        [a, b, edge] = kind === "bright" ? ["#f3b05e", "#f8cd84", "#d9824a"] : ["#2b2152", "#3b2d6c", "#191436"];
    for (let y = 0; y < 180; y++)
        for (let x = 0, was = null, x0 = 0; x <= 320; x++) {
            const q = Math.hypot(x - 134, (y - 84) * 1.3),
                v =
                    x === 320
                        ? "end"
                        : q > 120 && BAYER[y & 3][x & 3] < (q - 120) / 7
                          ? edge
                          : ((Math.atan2(y - 84, x - 134) / Math.PI) * 10 + n / 4 + 40) % 2 < 1
                            ? a
                            : b;
            if (v !== was) {
                if (was) {
                    c.fillStyle = was;
                    c.fillRect(x0, y, x - x0, 1);
                }
                was = v;
                x0 = x;
            }
        }
    return (RAYS[key] = cv);
}
const RUN = { done: 5.8, pop: 6.3, walk: 7, hit: [8.1, 8.7, 9.6], land: 10.6, till: 11.2, end: 16 }; // seconds in the scene
const CROWD = Array.from({ length: 17 }, (_, i) => ({
    shirt: [P.clay, P.leaf, P.navy, P.lilac, P.red, P.butter, P.blue][(i * 3) % 7],
    pants: [P.navy, P.brown, P.ink, P.plum][i % 4],
    hair: [P.pink, P.bark, P.silver, P.orange, P.ink, P.butter][(i * 5) % 6],
    hat: i % 6 === 2 ? P.sand : i % 6 === 5 ? P.navy : null,
    skin: i % 3 ? P.skin : P.skin2,
}));
const facts = e => (e.facts || []).slice(0, 3).join("  ");
function big(s, x, y, k, c, edge) {
    for (const [a, b] of [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
        [2, 2],
    ])
        text(s, x + a, y + b, edge, k);
    return text(s, x, y, c, k);
}
function llama(T, t, f, e, hex) {
    // it runs in the spool that feeds the printer
    const cx = 288,
        cy = 68,
        r = 27,
        busy = T > 0.4 && T < RUN.done,
        sp = T < 0.4 ? 0 : busy ? t * 9 : RUN.done * 9 + 6 * (1 - Math.exp(-(T - RUN.done) * 2)),
        k = T - RUN.done;
    rect(cx - 2, cy, 5, 134 - cy, P.dusk);
    rect(cx - 14, 131, 29, 4, P.dusk);
    disc(cx, cy, r - 3, "#2a2136");
    for (let i = 0; i < 6; i++) {
        const a = -sp + (i * Math.PI) / 3;
        for (let q = 3; q < r - 3; q += 1) rect(cx + Math.cos(a) * q, cy + Math.sin(a) * q, 1, 1, P.dusk);
    }
    ring(cx, cy, r, r - 4, P.ink);
    ring(cx, cy, r - 1, r - 1 - Math.round(3 - 2 * part(T, 0.4, RUN.done)), hex);
    for (let i = 0; i < 12; i++) {
        const a = -sp + (i * Math.PI) / 6;
        rect(cx + Math.cos(a) * (r - 1.5), cy + Math.sin(a) * (r - 1.5), 2, 2, P.white);
    }
    const rows = busy ? [...SPRITES.llama.slice(0, 11), ...(f & 1 ? SPRITES.gallopA : SPRITES.gallopB)] : SPRITES.llama;
    let x = cx - 13,
        y = cy - 5,
        up = false;
    if (k > 0 && k < 0.7) {
        const a = Math.PI / 2 + ease(k / 0.7) * Math.PI;
        x = cx - 13 + Math.cos(a) * 11;
        y = cy - 14 + Math.sin(a) * 9;
        up = k > 0.35;
    } else if (k >= 0.7) {
        y = Math.min(106, cy - 23 + (k - 0.7) ** 2 * 260);
        up = y < 90;
        if (y >= 106) y -= Math.max(0, Math.sin(clamp((k - 1.2) / 0.4) * Math.PI)) * 5;
    }
    if (busy) y -= f & 1;
    bigSprite(x, y, rows, COLORS, 2, up);
    if (e.express && !up) rect(x + 2, y + 2, 9, 2, P.red);
    if (k > 1.2) {
        if (num(e.no) % 3 === 0) {
            for (let i = 0; i < 9; i++) disc(x + 3 + (i % 3) * 3, y - 1 + ((i / 3) | 0) * 2, 1, hex);
            rect(x, y + 4, 1, 7, hex);
            rect(x + 11, y + 4, 1, 6, hex);
        }
        if (T < 11)
            for (let i = 0; i < 3; i++) rect(x + 5 + Math.cos(t * 6 + i * 2.1) * 9, y - 4 + Math.sin(t * 6 + i * 2.1) * 2, 2, 2, P.butter);
    } // a wig of loose filament, sometimes
    if (busy)
        for (let i = 0; i < 3; i++) {
            const q = (t * 3 + i / 3) % 1;
            rect(x + 22 + q * 9, y + 4 - q * 8 + i * 4, 1, 2, P.sky);
        }
}
function printer(e, T, t, f) {
    const hex = /^#[0-9a-f]{6}$/i.test(e.hex || "") ? e.hex : "#f09a4a",
        dim = light(hex) < 0.3,
        m = {
            base: dim ? mix(hex, "#ffffff", 0.1) : mix(hex, "#000000", light(hex) > 0.85 ? 0.05 : 0),
            line: mix(hex, dim ? "#ffffff" : "#000000", dim ? 0.2 : 0.14),
            dark: mix(hex, "#000000", dim ? 0.75 : 0.45),
            lite: mix(hex, "#ffffff", dim ? 0.42 : 0.55),
        };
    const heavy = !!e.heavy,
        s = e.no,
        luck = num(s) % 4 === 0,
        W = [...s].reduce((a, c) => a + glyph(c).length * Z + Z, -Z),
        x0 = 134 - (W >> 1),
        gold = num(s) % 25 === 0,
        dt = T - RUN.land,
        shake = dt > 0 && dt < 0.4 ? (f & 1 ? 1 : -1) * (heavy ? 3 : 2) : 0;
    g.drawImage(rays(dim ? "bright" : "deep", (f >> 1) & 7), 0, 0);
    g.save();
    g.translate(0, shake);
    // title
    const title = e.express ? "EXPRESS!" : e.also && e.also.length ? e.also.length + 1 + " ORDERS!" : gold ? "JUBILEE!" : "NEW ORDER!",
        cash = e.cents ? T - RUN.till : -1,
        word = cash > 0 ? "+" + moneyExact(e.cents * ease(cash / 1.5)) : title; // when the till rings, the title becomes the amount
    let x = 134 - ((textWidth(cash > 0 ? "+" + moneyExact(e.cents) : title) * 3) >> 1);
    [...word].forEach((c, i) => {
        const k = cash > 0 ? 1 : part(T, 0.1 + i * 0.05, 0.35 + i * 0.05),
            hop = cash > 0 && cash < 1.7 ? ((f + i) & 1) * 2 : Math.round(Math.sin(t * 5 - i * 0.6) * 1.4),
            col =
                cash > 0
                    ? dim
                        ? P.white
                        : P.butter
                    : e.express
                      ? ((f >> 2) + i) & 1
                          ? P.white
                          : dim
                            ? P.red
                            : P.orange
                      : gold && !dim
                        ? P.butter
                        : i % 2
                          ? P.white
                          : dim
                            ? P.red
                            : P.butter;
        if (k > 0) big(c, x, 6 - Math.round((1 - k) * 30) + hop, 3, col, P.ink);
        x += (glyph(c).length + 1) * 3;
    });
    // frame, bed and the display with the facts
    rect(12, 108, 244, 27, P.ink);
    rect(13, 109, 242, 25, P.dusk);
    rect(13, 109, 242, 1, P.steel);
    rect(18, 112, 232, 19, P.ink);
    rect(19, 113, 230, 17, "#16283a");
    rect(18, 34, 6, 75, P.ink);
    rect(19, 34, 4, 75, P.steel);
    rect(19, 34, 1, 75, P.silver);
    rect(244, 34, 6, 75, P.ink);
    rect(245, 34, 4, 75, P.steel);
    rect(245, 34, 1, 75, P.silver);
    rect(18, 32, 232, 5, P.ink);
    rect(19, 33, 230, 3, P.silver);
    const n = 1 + ((T * 14) | 0),
        txt = facts(e),
        k2 = textWidth(txt) * 2 > 192 ? 1 : 2;
    if (e.country) flag(e.country, 23, 115, 22, 13, t, 0);
    text(txt.slice(0, n), 148 - ((textWidth(txt) * k2) >> 1), k2 === 2 ? 115 : 118, P.lime, k2);
    if (e.also && e.also.length && T > RUN.till + 2) {
        rect(50, 113, 198, 17, "#16283a");
        text("and " + e.also.slice(-4).join(" "), 54, 118, P.butter);
    }
    const flex = T > RUN.pop - 0.2 && T < RUN.pop + 0.5 ? Math.sin(((T - RUN.pop + 0.2) / 0.7) * Math.PI) * 6 : 0;
    for (let i = 0; i < 220; i += 2) {
        const y = BED - Math.round(flex * ((i - 110) / 110) ** 2);
        rect(24 + i, y, 2, 1, P.white);
        rect(24 + i, y + 1, 2, 3, "#d9a53c");
        if (i % 6 < 3) rect(24 + i, y + 2, 2, 1, "#b0802c");
    } // the plate bends and the number snaps off
    // the number grows
    const q = part(T, 0.5, RUN.done),
        cut = Math.ceil((1 - q) * 7 * Z),
        sweep = (T * 1.6) % 2,
        nx = x0 - 6 + (sweep < 1 ? sweep : 2 - sweep) * (W + 12),
        pop = T - RUN.pop;
    let X = x0;
    const lastX = x0 + W - glyph(s.at(-1)).length * Z;
    [...s].forEach((c, i) => {
        const end = i === s.length - 1;
        let dy = 0;
        if (!end && pop > 0) {
            const k = pop - i * 0.08;
            if (k > 0) dy = -Math.abs(Math.sin(k * 6)) * 12 * Math.exp(-k * 2.2);
        }
        if (dt > 0) dy -= Math.abs(Math.sin(Math.max(0, dt - (s.length - i) * 0.05) * 7)) * (heavy ? 9 : 6) * Math.exp(-dt * 2.6);
        if (end && luck && dt > 0) dy = -14 * (1 - part(dt, 0.9, 1.05) ** 2); // caught
        if (end && T > RUN.pop && dt < 0) {
            const h = RUN.hit;
            if (pop < 0.5) dy = f & 1 ? -1 : 0;
            if (T > h[2]) {
                const k = T - h[2];
                dy = k < 0.5 ? -k * 290 : k < 0.75 ? -200 : -200 + (luck ? 186 : 200) * part(T, h[2] + 0.75, RUN.land) ** 2;
            } else for (const a of h.slice(0, 2)) if (T > a && T < a + 0.3) X += f & 1 ? 1 : -1;
        }
        if (cut < 7 * Z) solid(c, X, TOP + Math.round(dy), m, cut, q < 1 ? nx : 1e9);
        X += (glyph(c).length + 1) * Z;
    });
    if (T > RUN.land + 1) {
        const k = ((T - RUN.land - 1) * 130) % 420;
        for (let y = 0; y < 7 * Z; y++) {
            const l = (k - y * 0.6) | 0;
            let xx = x0;
            for (const c of s) {
                for (let i = 0; i < 5; i++)
                    if (on(glyph(c), ((l + i - xx) / Z) | 0, (y / Z) | 0) && l + i >= xx) rect(l + i, TOP + y, 1, 1, P.white);
                xx += (glyph(c).length + 1) * Z;
            }
        }
    } // a glint runs over it
    // the print head looks where the action is
    const ny = q < 1 ? TOP + cut : 54,
        hx = q < 1 ? nx : nx + (34 - nx) * ease((T - RUN.done) / 0.6),
        look = T > RUN.hit[2] && dt < 0 ? -1 : 1;
    rect(24, ny - 12, 220, 3, P.ink);
    rect(24, ny - 11, 220, 1, P.silver);
    rect(hx - 10, ny - 18, 21, 15, P.ink);
    rect(hx - 9, ny - 17, 19, 13, P.clay);
    rect(hx - 9, ny - 17, 19, 2, P.orange);
    for (const a of [-5, 3]) {
        rect(hx + a, ny - 13, 4, 5, P.white);
        rect(hx + a + 1, ny - (look < 0 ? 13 : 11), 2, 2, P.ink);
    }
    rect(hx - 2, ny - 6, 5, 1, P.ink);
    rect(hx - 1, ny - 3, 3, 2, P.butter);
    if (q < 1 && q > 0) {
        rect(hx, ny - 1, 1, 1, P.white);
        dither(hx - 4, ny - 3, 9, 6, P.butter, 0.35);
    }
    for (let i = 0; i <= 40; i++) {
        const k = i / 40;
        rect(hx + (276 - hx) * k, ny - 18 + (44 - ny + 18) * k - Math.sin(k * Math.PI) * 14, 1, 1, i % 2 ? hex : m.lite);
    } // filament from the spool to the head
    llama(T, t, f, e, dim ? mix(hex, "#ffffff", 0.18) : hex);
    // the last digit sticks: a technician with a scraper
    if (T > RUN.walk) {
        const h = RUN.hit,
            end = lastX + glyph(s.at(-1)).length * Z + DEEP;
        let px = 240 - (240 - end - 9) * ease(part(T, RUN.walk, h[0] - 0.2)),
            y = BED,
            pose = T < h[0] - 0.2 ? "walk" : "type";
        for (const a of h) if (T > a - 0.12 && T < a + 0.12) px -= 5;
        if (T > h[1] + 0.3 && T < h[2] - 0.12) px += 9 * ease(part(T, h[1] + 0.3, h[2] - 0.25)); // a run-up for the third
        const who = { shirt: dim ? P.red : P.orange, pants: dim ? P.navy : P.blue, hat: dim ? P.white : P.butter, flip: true, f: f >> 1 };
        if (T < h[2] + 0.35) {
            person(px, y, { ...who, pose });
            rect(px - 6, y - 6, 8, 1, P.brown);
            rect(px - 9, y - 7, 3, 4, P.silver);
            rect(px - 10, y - 4, 2, 2, P.white);
        } else if (dt < 0) person(px + (lastX + 10 - px) * ease(part(T, h[2] + 0.35, h[2] + 0.75)), y, { ...who, pose: "walk" });
        else if (dt < 0.9 && !luck) {
            rect(lastX - 1, y - 2, 18, 1, P.butter);
            rect(lastX - 3, y - 1, 22, 1, P.orange);
            rect(lastX + 3, y - 1, 6, 1, P.blue);
        } else if (luck) {
            person(lastX + 10 + (end - lastX) * ease(part(dt, 0.6, 0.9)), y, { ...who, pose: "wave" });
            if (dt < 0.7) text("!", end + 3, y - 14, dim ? P.red : P.butter);
        } else
            person(lastX + 9, TOP - DEEP + 2 - Math.max(0, Math.sin(part(T, RUN.land + 0.9, RUN.land + 1.3) * Math.PI)) * 12, {
                ...who,
                pose: "wave",
            });
        for (const a of h.slice(0, 2)) if (T > a && T < a + 0.35) small("TINK", lastX + 8, TOP - 14, dim ? P.ink : P.white);
        if (T > h[2] && T < h[2] + 0.4) burst(lastX + 14, TOP + 30, "POP!", T - h[2]);
    }
    if (dt > 0 && dt < 0.5)
        for (let i = 0; i < 14; i++) rect(lastX + 12 + (i - 7) * (4 + dt * 40) * 0.6, BED - 2 - (i % 3) * dt * 20, 3, 2, P.beige);
    // the house watches
    rect(0, 136, 320, 44, P.ink);
    rect(0, 137, 320, 1, P.plum);
    const wild = dt > 0,
        gasp = T > RUN.hit[2] + 0.1 && !wild,
        hop = (i, k) => (wild ? [0, 3, 5, 3][((f >> 1) + i * 3) & 3] : gasp ? 0 : ((f >> 2) + i) & 1 ? k : 0);
    for (let i = 0; i < 40; i++) {
        const y = 151 - hop(i, 1);
        disc(2 + i * 8, y, 2, "#33254a");
        rect(i * 8 - 1, y + 2, 7, 14, "#33254a");
        if (wild && ((f >> 2) + i) & 1) rect(i * 8 - 1, y - 4, 2, 7, "#33254a");
    }
    for (let row = 0; row < 2; row++)
        for (let i = 0; i < 19; i++) {
            const j = i + row * 7,
                x = 2 + i * 17 + row * 8,
                y = 165 + row * 14 - hop(j, 1),
                p = CROWD[(j * 5 + row) % 17];
            if (row && i === 4) sprite(x, y - 11, SPRITES.robot, { ...COLORS, r: (f >> 2) & 1 ? P.red : P.butter, k: P.aqua });
            else if (row && i === 9) sprite(x - 2, y - 6, SPRITES.cat, { k: P.orange, y: P.ink });
            else if (row && i === 13) sprite(x - 2, y - 11, SPRITES.snowman, COLORS);
            else person(x, y, { ...p, pose: wild ? "wave" : "stand", f: (f >> 1) + i, flip: i & 1 });
            if (wild && (j * 7) % 3 === 0) rect(x + 5, y - 13 - ((f + j) & 1), 1, 4, PARTY_COLORS[j % 6]);
            if (gasp && j % 3 === 0) {
                rect(x + 2, y - 20, 1, 4, P.butter);
                rect(x + 2, y - 15, 1, 1, P.butter);
            }
        }
    if (e.cents) coinRain(cash, e, f);
    else confetti(dt, 0, 320);
    g.restore();
    if (T < 0.5) dither(0, 0, 320, 180, P.butter, 1 - T * 2);
    if (dt > 0 && dt < 0.09) dither(0, 0, 320, 180, P.white, 0.6);
}

const SND = {
    arrive(at) {
        [72, 76, 79, 84, 0, 79, 84].forEach((n, i) => n && tone(at + i * 0.1, hz(n), 0.2, 0.07));
        for (let i = 0; i < 14; i++) hiss(at + 0.2 + i * 0.15, 0.05, i % 2 ? 0.05 : 0.09, 7000, 6);
    }, // fanfare and sleigh bells
    drop(at) {
        tone(at, 1500, 1.5, 0.06, "triangle", 260);
    },
    open(at) {
        for (let i = 0; i < 9; i++) tone(at + i * 0.05, hz(72 + [0, 4, 7, 12, 16, 19, 24, 28, 31][i]), 0.35, 0.045, "triangle");
        hiss(at, 0.7, 0.05, 900, 1, 6000);
    },
    motors(at) {
        for (let i = 0; i < 48; i++) tone(at + i * 0.11, hz(48 + (i >> 3) * 2 + [0, 7, 12, 15, 19, 15, 12, 7][i % 8]), 0.1, 0.035);
        for (let i = 0; i < 24; i++) {
            hiss(at + i * 0.22, 0.03, 0.09, 1300, 5);
            hiss(at + i * 0.22 + 0.07, 0.03, 0.06, 1000, 5);
        }
    }, // the printer hums a tune, the llama gallops
    flex(at) {
        tone(at, 160, 0.35, 0.14, "triangle", 420);
    },
    tink(at) {
        bell(at, 3100, 0.09, 0.25);
    },
    pop(at) {
        hiss(at, 0.09, 0.4, 1500, 0.7);
        tone(at, 240, 0.5, 0.1, "square", 1900);
    },
    fall(at) {
        tone(at, 1900, 0.27, 0.06, "triangle", 300);
    },
    thud(at, e) {
        const k = e.heavy ? 1.5 : 1;
        tone(at, 150, 0.35 * k, 0.5, "sine", 38);
        hiss(at, 0.12, 0.3, 300, 0.6);
        hiss(at + 0.1, 1.1, 0.07, 1100, 0.5, 1700);
    }, // and the crowd cheers
    till(at, e) {
        // cha ... ching!
        hiss(at, 0.05, 0.5, 2200, 0.9);
        hiss(at + 0.09, 0.07, 0.6, 1100, 0.9);
        tone(at + 0.09, 190, 0.07, 0.3, "triangle");
        bell(at + 0.19, 2093, 0.2, 1.3);
        bell(at + 0.27, 2637, 0.2, 1.6);
        hiss(at + 0.2, 0.3, 0.1, 500, 0.8);
        const n = loot(e).n,
            v = 0.05 / Math.sqrt(1 + n / 25);
        for (let i = 0; i < n; i++) {
            const a = at + lands(i),
                up = i % 5;
            tone(a, hz(83 + up), 0.05, v);
            tone(a + 0.05, hz(88 + up), 0.16, v);
        }
        [72, 76, 79, 84, 88].forEach((k, i) => tone(at + lands(n) + 0.25 + i * 0.08, hz(k), i === 4 ? 0.6 : 0.16, 0.06));
    },
};

const SCENE = 6,
    BACK = SCENE + RUN.end,
    DOOR = [150, 124],
    fall = T => 46 + 72 * part(T, 3.4, 4.9) ** 1.6;

const xmas = ms => {
    const d = new Date(ms);
    return d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() < 7);
};

export default {
    length: BACK + 9,
    keep: 12 * 3600, // seconds an order waits for somebody to look
    rank: 2, // goes before the smaller shows
    // the number becomes at most seven signs the printer can print; an order without one gets "#?"
    prepare: e => ({
        ...e,
        no:
            plain(e.no ?? "")
                .replace(/[^!-~]/g, "")
                .slice(0, 7) || "#?",
        also: words(e.also),
        facts: words(e.facts),
        name: words(e.name).join(" "),
        cents: amount(e.cents),
        hex: String(e.hex ?? ""),
        ride: RIDES.includes(e.ride) ? e.ride : null,
    }),
    join: list => ({ ...list.at(-1), also: list.slice(0, -1).map(e => e.no), cents: list.reduce((a, e) => a + (e.cents || 0), 0) }),
    sounds: [
        [0, SND.arrive],
        [3.4, SND.drop],
        [5.3, SND.open],
        [SCENE + 0.5, SND.motors],
        [SCENE + RUN.pop - 0.1, SND.flex],
        [SCENE + RUN.hit[0], SND.tink],
        [SCENE + RUN.hit[1], SND.tink],
        [SCENE + RUN.hit[2], SND.pop],
        [SCENE + RUN.hit[2] + 0.75, SND.fall],
        [SCENE + RUN.land, SND.thud],
        [SCENE + RUN.till, SND.till],
    ],
    before({ e, T, t, f, stage }) {
        if (T >= SCENE && T < BACK) {
            printer(e, T - SCENE, t, f);
            const k = part(T, BACK - 0.6, BACK - 0.1);
            if (k) iris(134, 84, (1 - k) * 190);
            return true;
        }
        stage.sign = T > BACK && e.cents ? ["+" + moneyExact(e.cents), e.no] : [e.express ? "EXPRESS" : "NEW ORDER", e.no];
        if (T < SCENE) stage.cheer = r => T > 3.4 && fall(T) > r.y && fall(T) < r.y + 40;
        else {
            stage.cheer = r => r.id === "orders" || r.id === "sales" || r.id === "printers";
            stage.rockets = num(e.no) % 25 === 0;
            if (T > BACK + 0.6)
                stage.window ||= {
                    at: "orders",
                    title: "New order",
                    text: [e.no + (e.cents ? " " + moneyExact(e.cents) : ""), [e.name, ...(e.facts || [])].filter(Boolean).join(", ")],
                };
        }
    },
    after({ e, T, t, f, now }) {
        if (T < SCENE) {
            const ride = e.ride || (xmas(now) ? "sleigh" : RIDES[1 + (num(e.no) % 2)]),
                x = T < 2.2 ? 206 + 180 * (1 - ease(T / 2.2)) : T < 3.4 ? 206 : 206 - 300 * part(T, 3.4, 5.6) ** 1.8,
                y = 27 + Math.sin(t * 3) * 1.5 - (T > 3.4 ? (T - 3.4) * 6 : 0),
                cy = T < 2.2 ? y : y + (36 - 10 - y + 8) * ease(part(T, 2.2, 3.3));
            if (T > 3.3)
                for (const Y of PLACE.floors) {
                    const k = 1 - Math.abs(fall(T) - Y - 8) / 26;
                    if (k > 0 && T < 5.2)
                        for (const [a, w] of [
                            [PLACE.left, 102],
                            [PLACE.right, 101],
                        ])
                            dither(a, Y, w, 20, P.butter, k * 0.4);
                }
            if (T < 3.4) {
                if (ride !== "ufo") rect(x, y, 1, Math.max(0, cy - y), P.sand);
                crate(x - 5, cy, t);
            } else if (T < 4.9) {
                for (let i = 1; i < 6; i++) dither(201, fall(T) - i * 5, 10, 5, P.butter, 0.6 - i * 0.1);
                crate(201, fall(T), t);
            } else crate(201 - 56 * ease(part(T, 4.9, 5.3)), 117 + 7 * part(T, 4.9, 5.3), t);
            g.save();
            g.beginPath();
            g.rect(86, 0, 234, 180);
            g.clip();
            RIDE[ride](x | 0, y | 0, t, f, e);
            g.restore(); // passes behind the clock
            if (T > 5.3) {
                const r = ((T - 5.3) / 0.6) ** 2 * 330;
                for (let a = 0; a < 16; a++)
                    for (let q = 0; q < r * 1.4; q += 3)
                        rect(DOOR[0] + Math.cos(a * 0.393 + t) * q, DOOR[1] + Math.sin(a * 0.393 + t) * q, 2, 2, P.white);
                disc(...DOOR, r | 0, P.butter);
                disc(...DOOR, (r * 0.7) | 0, P.cream);
            } // the crate opens and its light fills the picture
        } else {
            const U = T - BACK,
                k = part(U, 0, 0.7);
            if (k < 1) iris(...DOOR, k * k * 330);
            if (U > 1.5) {
                const h = ease(part(U, 1.5, 3));
                if (e.country) flag(e.country, 308, 38 - 16 * h, 11, 7, t, 1.5);
            } // up goes the flag
        }
    },
    demo: () => ({
        no: "#" + (1024 + rides),
        cents: 4990,
        country: ["SE", "US", "DE", "JP"][rides % 4],
        name: "Two mugs",
        facts: ["2 pcs", "1.2 kg"],
        hex: ["#e8622c", "#3c6fb3", "#4f7345", "#1b1626"][rides % 4],
        ride: RIDES[rides++ % 3],
    }),
};
