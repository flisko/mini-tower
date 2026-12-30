// Print shop: 3D printers with their progress, a box for every job that waits, and on the sign when the next printer is done.
// Reading: { printers: [{ id: "MK4", state: "printing", percent: 64, left: 42 }], waiting: 5 }. state = printing, paused, finished, failed, idle or offline; left in minutes; the first three are drawn.
// A printer that finishes or fails starts a small show, see collect.js.
import { P, rect, frame, disc, smallWidth, small, person, sign, shell, box, hm } from "../../engine/kit.js";

export default {
    name: "Print shop",
    label: "PRINTS",
    size: "full",
    draw({ r, data, t, f, now, label }) {
        shell(r, "#f3e4c4", "#e0a77f", P.clay);
        for (let i = 0; i < 3; i++) {
            const c = [P.orange, P.butter, P.leaf][i];
            disc(r.x + 42 + i * 6, r.y + 3, 2, c);
            rect(r.x + 42 + i * 6, r.y + 3, 1, 1, P.ink);
        }
        const pr = data.printers;
        for (let i = 0; i < 3; i++) {
            const p = pr[i] || { id: "", state: "none" },
                w = i ? 15 : 18,
                x = r.x + (i ? 24 + i * 18 : 21),
                h = i ? 12 : 13,
                y = r.y + 20 - h,
                busy = p.state === "printing" || p.state === "paused",
                done = p.state === "finished",
                pc = busy ? (p.percent ?? 10) / 100 : done ? 1 : 0;
            rect(x, y, w, h, P.dusk);
            rect(x, y, w, 1, P.steel);
            rect(x + 1, y + 2, w - 2, h - 4, busy ? "#ffe9a8" : done ? "#bfe6c0" : "#24304a");
            rect(x + 2, y + h - 3, w - 4, 1, P.steel);
            const ph = Math.round(pc * (h - 7));
            if (ph) {
                rect(x + (w >> 1) - 3, y + h - 3 - ph, 6, ph, [P.clay, P.blue, P.leaf][i]);
                rect(x + (w >> 1) - 2, y + h - 3 - ph, 4, 1, P.butter);
            }
            if (busy) {
                const hx = x + 3 + Math.abs(((p.state === "paused" ? i * 5 : f * 0.9 + i * 5) % ((w - 8) * 2)) - (w - 8));
                rect(x + 1, y + 3, w - 2, 1, P.steel);
                rect(hx, y + 2, 3, 3, P.ink);
                rect(hx + 1, y + 5, 1, 1, P.orange);
            }
            rect(x + w - 2, y + 1, 1, 1, busy ? P.lime : done ? P.mint : P.steel);
            const lab = busy && p.percent != null ? p.percent + "%" : String(p.id).slice(0, 3),
                lx = x + ((w - smallWidth(lab)) >> 1);
            const failed = p.fault || p.state === "failed";
            if (busy || done || failed) rect(lx - 1, y + 5, smallWidth(lab) + 2, 7, P.ink); // a plate, so it can be read on top of the print
            small(lab, lx, y + 6, failed ? P.red : busy ? P.white : done ? P.lime : "#7f91bd");
            if (failed && (f >> 2) & 1) frame(x, y, w, h, P.red);
        }
        const n = data.waiting || 0;
        rect(r.x + 77, r.y + 19, 24, 1, P.brown);
        for (let i = 0; i < Math.min(n, 9); i++) box(r.x + 78 + (i % 3) * 8, r.y + 19 - ((i / 3) | 0) * 5, 7, 5);
        const wx = r.x + 7 + ((Math.sin(t * 0.7) * 5) | 0);
        person(wx, r.y + 20, {
            shirt: P.red,
            pants: P.navy,
            hair: P.brown,
            pose: Math.abs(Math.cos(t * 0.7)) > 0.4 ? "carry" : "stand",
            f: f >> 1,
            flip: Math.cos(t * 0.7) < 0,
        });
        sign(r.x + 1, r.y + 1, label, P.red, P.white);
        {
            const ends = pr.filter(p => p.state === "printing" && p.left).map(p => p.left),
                c = ends.length && ((t / 5) | 0) & 1 ? "NEXT " + hm(now + Math.min(...ends) * 60000) : n + " TO DO";
            sign(r.x + r.w - smallWidth(c) - 5, r.y + 1, c, P.butter, P.bark);
        }
    },
    card({ data }) {
        return data.printers.length
            ? data.printers
                  .slice(0, 4)
                  .map(p => [
                      p.id,
                      p.state === "printing" && p.percent != null
                          ? p.percent +
                            "%" +
                            (p.left
                                ? " " + (p.left >= 60 ? ((p.left / 60) | 0) + "h" + String(p.left % 60).padStart(2, "0") : p.left + "min")
                                : "")
                          : p.state,
                  ])
            : { text: ["No printers", "Nobody told me about one"] };
    },
    news({ data, now }) {
        return data.printers.filter(p => p.state === "printing" && p.left).map(p => p.id + " is done at " + hm(now + p.left * 60000));
    },
    demo({ mood }) {
        return {
            waiting: mood === "busy" ? 7 : 2,
            printers: [
                { id: "XL", state: "printing", percent: 17, left: 196 },
                mood === "busy" ? { id: "MK4", state: "printing", percent: 64, left: 42 } : { id: "MK4", state: "finished", percent: 100 },
                { id: "A1", state: "idle" },
            ],
        };
    },
};
