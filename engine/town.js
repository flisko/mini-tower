// The town around the tower: sky, stars, moon, roof, street. It needs no tenant, but listens to the weather when there is one.
import { canvas, g, P, rect, clamp, BAYER, dither, sprite, disc, textWidth, text, flag, SPRITES, COLORS, sign } from "./kit.js";
import { world, now } from "./world.js";

let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const STARS = Array.from({ length: 70 }, () => [(rnd() * 320) | 0, (rnd() * 100) | 0, rnd()]);
const skyCv = Object.assign(document.createElement("canvas"), { width: 320, height: 138 });
let skyKey = "";
function mins(s, d) {
    const m = /(\d+):(\d+)/.exec(s || "");
    return m ? m[1] * 60 + +m[2] : d;
}
function sky(d) {
    const w = world.data.weather || {},
        m = d.getHours() * 60 + d.getMinutes(),
        up = mins(w.sunrise, 460),
        set = mins(w.sunset, 980),
        grey = w.code >= 45 || w.code === 3;
    const phase = m < up - 40 || m > set + 40 ? "night" : m < up + 35 ? "dawn" : m > set - 35 ? "dusk" : "day";
    world.sky = { phase, day: phase === "day", dark: phase === "night", m, up, set };
    const key = phase + grey;
    if (key === skyKey) return;
    skyKey = key;
    const bands = {
        night: ["#0e1230", "#151b42", "#202a5c", "#33366f", "#4a3f78"],
        dawn: ["#3a4a86", "#7a6aa6", "#d0809a", "#f0a47c", "#f7d08a"],
        day: grey ? ["#8a9db0", "#9dafbc", "#b3c1c8", "#c6d0d2", "#d5dad6"] : ["#4d9fcb", "#69b3d4", "#8cc8dc", "#afdae0", "#cfe8df"],
        dusk: ["#2b2f6b", "#5d4a8a", "#b4608c", "#e88468", "#f7bd72"],
    }[phase];
    const c = skyCv.getContext("2d");
    for (let y = 0; y < 138; y++) {
        const v = (y / 138) * (bands.length - 1),
            i = Math.min(bands.length - 2, v | 0),
            k = v - i;
        for (let x = 0; x < 320; x++) {
            c.fillStyle = bands[BAYER[y & 3][x & 3] / 16 < k ? i + 1 : i];
            c.fillRect(x, y, 1, 1);
        }
    }
}

function puff(x, y, k, c, c2) {
    rect(x + 3 * k, y, 6 * k, 2 * k, c);
    rect(x, y + 2 * k, 14 * k, 2 * k, c);
    rect(x + 1, y + 4 * k, 14 * k - 2, 1, c2);
}
export function heavens(d, t) {
    sky(d);
    g.drawImage(skyCv, 0, 0);
    const w = world.data.weather || {};
    if (!world.sky.day)
        for (const [x, y, k] of STARS) {
            if (world.sky.dark ? Math.sin(t * (0.6 + k) + k * 40) > -0.6 : k > 0.75) rect(x, y, 1, 1, k > 0.8 ? P.white : "#8f95c9");
        }
    if (world.sky.dark || world.sky.phase === "dawn") {
        const age = ((((now() / 864e5 - 10962.76) % 29.53) + 29.53) % 29.53) / 29.53,
            n = ((world.sky.m - world.sky.set + 1440) % 1440) / ((world.sky.up - world.sky.set + 1440) % 1440),
            x = 130 + clamp(n) * 48,
            y = 23 - Math.sin(clamp(n) * 3.14) * 12;
        const off = age < 0.5 ? -age * 28 : (1 - age) * 28,
            inside = (a, b) => a * a + b * b <= 40;
        for (let b = -6; b <= 6; b++)
            for (let a = -6; a <= 6; a++)
                if (inside(a, b) && !inside(a - off, b))
                    rect((x | 0) + a, (y | 0) + b, 1, 1, (a === -2 && b < 0 && b > -3) || (a > 1 && a < 4 && b === 2) ? P.beige : P.cream);
    } else if (!(w.code >= 45 || w.code === 3)) {
        const n = clamp((world.sky.m - world.sky.up) / (world.sky.set - world.sky.up)),
            x = 130 + n * 48,
            y = 25 - Math.sin(n * 3.14) * 13;
        disc(x, y, 6, P.butter);
        disc(x, y, 4, P.cream);
        if ((t | 0) & 1) for (let a = 0; a < 8; a++) rect(x + Math.cos(a * 0.785) * 9, y + Math.sin(a * 0.785) * 9, 1, 1, P.butter);
    }
    const n = w.code >= 45 || w.code === 3 ? 7 : w.code === 2 ? 4 : w.code === 1 ? 2 : 1,
        c = world.sky.dark ? "#3d437a" : world.sky.day ? P.white : "#e9b4b4",
        c2 = world.sky.dark ? "#2c3266" : world.sky.day ? "#b9d4dc" : "#c08aa0";
    for (let i = 0; i < n; i++) puff(((i * 67 + t * (1.2 + i * 0.3)) % 360) - 24, 4 + ((i * 29) % 40), 1 + (i & 1), c, c2);
}

export function fireworks(d, t) {
    // New Year's Eve: the first 20 minutes of the year; and after a new order
    if (!world.stage.rockets && !(d.getMonth() === 0 && d.getDate() === 1 && d.getHours() === 0 && d.getMinutes() < 20)) return;
    for (let i = 0; i < 5; i++) {
        const k = (t * 0.45 + i * 0.37) % 1,
            n = (t * 0.45 + i * 0.37) | 0,
            x = ((n * 97 + i * 71) % 300) + 10,
            y = 10 + ((n * 31 + i * 17) % 32),
            c = [P.red, P.butter, P.lime, P.pink, P.aqua][(n + i) % 5];
        if (k < 0.3) rect(x, 60 - ((60 - y) * k) / 0.3, 1, 3, P.butter);
        else {
            const q = (k - 0.3) / 0.7,
                r = q * 22;
            for (let a = 0; a < 20; a++)
                for (const s of [1, 0.6])
                    if (q < 0.8 || (a + ((t * 8) | 0)) % 3 === 0)
                        rect(x + Math.cos(a * 0.314) * r * s, y + Math.sin(a * 0.314) * r * s + q * q * 8, 1, 1, s === 1 ? c : P.white);
        }
    }
}

export function roof(d, t, f) {
    const night = !world.sky.day,
        b = 45;
    {
        const w = t % 90,
            x = w < 60 ? 118 : 118 + Math.sin(((w - 60) / 30) * Math.PI) * 66,
            go = w >= 60,
            fl = w >= 75;
        sprite(x, b - 6 - (go ? (f >> 1) & 1 : 0), SPRITES.cat, { k: P.orange, y: f % 60 < 3 ? P.orange : P.ink }, !fl && go);
    } // the ginger cat takes a walk every minute and a half
    // the sign on the roof
    rect(143, 41, 1, 4, P.ink);
    rect(190, 41, 1, 4, P.ink);
    rect(166, 41, 1, 4, P.ink);
    const s = world.layout.name || "Mini Tower",
        x = 166 - (textWidth(s) >> 1),
        flick = (f * 7919) % 97 < 3;
    if (night) {
        text(s, x, 33, "#7a2a52");
        if (!flick) text(s, x - 1, 32, P.pink);
    } else {
        text(s, x, 33, P.white);
        text(s, x - 1, 32, P.brick);
    }
    // the lift house and the mast
    rect(196, 37, 20, 8, P.sand);
    rect(195, 36, 22, 1, P.tan);
    rect(203, 40, 6, 5, P.brown);
    rect(307, 22, 1, 23, P.ink);
    rect(304, 28, 7, 1, P.ink);
    rect(305, 34, 5, 1, P.ink);
    rect(306, 20, 3, 2, (t | 0) & 1 ? P.red : P.brick);
    // one flag for every order of today, the last three
    world.events
        .filter(e => e.kind === "order" && e.country && new Date(e.at).toDateString() === d.toDateString() && e.at !== world.stage.e?.at)
        .slice(-3)
        .forEach((e, i) => flag(e.country, 308, 22 + i * 8, 11, 7, t + i));
    rect(94, 44, 223, 2, P.beige);
    rect(94, 45, 223, 1, P.sand);
    const mo = d.getMonth(),
        xmas = mo === 11 || (mo === 0 && d.getDate() < 7);
    if (xmas)
        for (let i = 0; i < 37; i++) {
            const c = [P.red, P.butter, P.lime, P.aqua, P.pink][i % 5];
            rect(96 + i * 6, 46 + (i & 1), 1, 1, P.moss);
            if ((i + (f >> 3)) % 3) rect(96 + i * 6, 47 + (i & 1), 2, 2, c);
        }
    if ((world.data.weather || {}).snow > 0.01) {
        rect(94, 43, 223, 1, P.white);
        for (let i = 0; i < 40; i++) rect(95 + i * 5.5, 44, 3, 1, P.white);
        rect(264, 11, 32, 1, P.white);
        rect(103, 6, 11, 1, P.white);
    }
}

// ---- the street and what lies under it
export function street(d, t, f) {
    const night = !world.sky.day,
        snow = (world.data.weather || {}).snow > 0.01;
    for (let i = 0; i < 6; i++) {
        const h = [20, 14, 26, 17, 23, 12][i];
        rect(i * 17 - 4, 134 - h, 15, h + 4, world.sky.dark ? "#1a1f4a" : world.sky.day ? "#9cc0c9" : "#6d5688");
        if (!world.sky.day)
            for (let k = 0; k < 6; k++)
                if ((i * 5 + k * 3 + ((t / 40) | 0)) % 4) rect(i * 17 - 1 + (k % 3) * 4, 137 - h + ((k / 3) | 0) * 5, 2, 2, "#e8b96a");
    }
    rect(16, 40, 2, 97, P.ink);
    rect(70, 40, 2, 97, P.ink);
    rect(0, 137, 94, 3, P.steel);
    rect(0, 137, 94, 1, snow ? P.white : P.silver);
    rect(0, 140, 94, 20, P.brown);
    dither(0, 141, 94, 19, P.bark, 0.35);
    for (let i = 0; i < 9; i++) rect((i * 37) % 90, 143 + ((i * 13) % 15), 2, 1, P.tan);
    sprite(70, 147, SPRITES.floppy, { b: P.blue, s: P.silver, S: P.ink, w: P.white });
    rect(52, 151, 5, 4, P.butter);
    rect(53, 150, 3, 1, P.orange);
    rect(76, 113, 1, 24, P.ink);
    rect(74, 112, 5, 1, P.ink);
    rect(75, 109, 3, 3, night ? P.butter : P.silver);
    if (night) {
        rect(70, 137, 13, 1, P.butter);
        dither(68, 138, 17, 2, P.butter, 0.4);
    }
    if (d.getMonth() === 11 || d.getMonth() < 2) {
        if (snow || d.getMonth() === 11) sprite(82, 126, SPRITES.snowman, COLORS);
    } else {
        rect(86, 128, 2, 9, P.brown);
        disc(87, 122, 6, P.leaf);
        dither(81, 118, 13, 10, P.moss, 0.3);
    }
}
