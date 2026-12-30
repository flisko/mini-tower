// A small canvas in plain JavaScript and a way to run the whole tower on it without a browser. The picture tool, the film tool and the tests use it.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import zlib from "node:zlib";

export const ROOT = path.join(import.meta.dirname, "..");
const COLORS = {};

class Context {
    constructor(w, h) {
        this.w = w;
        this.h = h;
        this.rgb = new Uint8Array(w * h * 3);
        this.on = new Uint8Array(w * h);
        this.box = [0, 0, 0, w, h, 0];
        this.stack = [];
        this.color = [0, 0, 0];
        this.spill = null;
    }
    set fillStyle(c) {
        if (typeof c !== "string" || !/^#[0-9a-f]{6}$/i.test(c)) throw new Error(`not a colour like "#d8343f": ${c}`);
        this.color = COLORS[c] ||= [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
    }
    save() {
        this.stack.push([...this.box]);
    }
    restore() {
        this.box = this.stack.pop() || this.box;
    }
    beginPath() {}
    translate(x, y) {
        this.box[0] += x;
        this.box[5] += y;
    }
    rect(...r) {
        this.r = r;
    }
    clip() {
        const [x, y, w, h] = this.r,
            b = this.box;
        b[1] = Math.max(b[1], x + b[0]);
        b[2] = Math.max(b[2], y + b[5]);
        b[3] = Math.min(b[3], x + b[0] + w);
        b[4] = Math.min(b[4], y + b[5] + h);
    }
    fillRect(x, y, w, h) {
        if (![x, y, w, h].every(Number.isFinite)) throw new Error(`not a number: x ${x}, y ${y}, w ${w}, h ${h}`);
        const b = this.box,
            X = Math.round(x + b[0]),
            Y = Math.round(y + b[5]),
            [r, g, bl] = this.color;
        if (this.spill && w > 0 && h > 0) {
            const [sx, sy, sw, sh] = this.spill.box;
            if (X < sx || Y < sy || X + w > sx + sw || Y + h > sy + sh) this.spill.hits.push([X - sx, Y - sy, w, h]);
        }
        for (let j = Math.max(Y, b[2]); j < Math.min(Y + h, b[4]); j++)
            for (let i = Math.max(X, b[1]); i < Math.min(X + w, b[3]); i++) {
                const p = j * this.w + i;
                this.rgb[p * 3] = r;
                this.rgb[p * 3 + 1] = g;
                this.rgb[p * 3 + 2] = bl;
                this.on[p] = 1;
            }
    }
    clearRect() {
        this.rgb.fill(0);
        this.on.fill(0);
    }
    drawImage(v, x, y) {
        const s = v.getContext();
        for (let j = 0; j < s.h; j++)
            for (let i = 0; i < s.w; i++) {
                const q = j * s.w + i,
                    X = x + i,
                    Y = y + j;
                if (!s.on[q] || X < 0 || Y < 0 || X >= this.w || Y >= this.h) continue;
                const p = Y * this.w + X;
                this.rgb.set(s.rgb.subarray(q * 3, q * 3 + 3), p * 3);
                this.on[p] = 1;
            }
    }
}
class Canvas {
    #w = 320;
    get width() {
        return this.#w;
    }
    set width(v) {
        this.#w = v; // like in a browser: everything starts afresh
        if (this.c) Object.assign(this.c, new Context(v, this.height));
    }
    height = 180;
    dataset = {};
    getContext() {
        return (this.c ||= new Context(this.width, this.height));
    }
}

// ---- a PNG without any package
const crc = b => {
    let c = ~0;
    for (const x of b) {
        c ^= x;
        for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1;
    }
    return ~c >>> 0;
};
export function png(rgb, w, h) {
    const chunk = (type, data) => {
            const n = Buffer.alloc(4),
                t = Buffer.concat([Buffer.from(type), data]),
                e = Buffer.alloc(4);
            n.writeUInt32BE(data.length);
            e.writeUInt32BE(crc(t));
            return Buffer.concat([n, t, e]);
        },
        head = Buffer.alloc(13),
        raw = Buffer.alloc((w * 3 + 1) * h);
    head.writeUInt32BE(w, 0);
    head.writeUInt32BE(h, 4);
    head.set([8, 2, 0, 0, 0], 8);
    for (let y = 0; y < h; y++) Buffer.from(rgb.buffer, rgb.byteOffset + y * w * 3, w * 3).copy(raw, y * (w * 3 + 1) + 1);
    return Buffer.concat([
        Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
        chunk("IHDR", head),
        chunk("IDAT", zlib.deflateSync(raw)),
        chunk("IEND", Buffer.alloc(0)),
    ]);
}
// Cuts a part out of a picture and makes every pixel k times as big
export function crop({ rgb, w }, x, y, cw, ch, k) {
    const out = new Uint8Array(cw * k * ch * k * 3);
    for (let j = 0; j < ch * k; j++)
        for (let i = 0; i < cw * k; i++) {
            const p = ((y + ((j / k) | 0)) * w + x + ((i / k) | 0)) * 3;
            out.set(rgb.subarray(p, p + 3), (j * cw * k + i) * 3);
        }
    return { rgb: out, w: cw * k, h: ch * k };
}
export function stack(list, gap = 8) {
    const w = Math.max(...list.map(p => p.w)),
        h = list.reduce((a, p) => a + p.h + gap, -gap),
        rgb = new Uint8Array(w * h * 3).fill(40);
    let y = 0;
    for (const p of list) {
        for (let j = 0; j < p.h; j++) rgb.set(p.rgb.subarray(j * p.w * 3, (j + 1) * p.w * 3), (y + j) * w * 3);
        y += p.h + gap;
    }
    return { rgb, w, h };
}

// ---- the tower on it. One tower for each process, because modules load only once
export async function openTower({ layout, query = "", state } = {}) {
    let clock = 0,
        timers = [];
    const screen = new Canvas(),
        set = (k, v) => Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true });
    set("location", { search: "?" + query });
    set("localStorage", {});
    set("performance", { now: () => clock });
    set("document", { hidden: false, visibilityState: "visible", getElementById: () => screen, createElement: () => new Canvas() });
    set("requestAnimationFrame", () => {});
    set("setTimeout", (fn, ms = 0) => {
        timers.push([clock + ms, fn]);
        return timers.length;
    });
    layout ||= JSON.parse(fs.readFileSync(path.join(ROOT, "layout.json"), "utf8"));
    set("fetch", async url => ({
        json: async () => structuredClone(String(url).startsWith("layout") ? layout : typeof state === "function" ? state() : state),
    }));
    const load = f => import(pathToFileURL(path.join(ROOT, "engine", f)).href),
        { world } = await load("world.js"),
        engine = await load("tower.js");
    await engine.start();
    const context = screen.getContext();
    return {
        world,
        engine,
        context,
        async frames(seconds, each) {
            for (const end = clock + seconds * 1000; clock < end; clock += 80) {
                const due = timers.filter(x => x[0] <= clock);
                timers = timers.filter(x => x[0] > clock);
                for (const [, fn] of due) await fn();
                await null;
                await null;
                await null;
                engine.draw(clock);
                await each?.(context, clock);
            }
        },
        async skip(seconds) {
            clock += seconds * 1000; // time passes, nobody looks
        },
        picture: () => ({ rgb: context.rgb, w: 320, h: 180 }),
    };
}
