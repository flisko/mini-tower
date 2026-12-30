// Orders: the paid order that waits longest. The number is its age, the box fills as its items get ready, the sand runs for the time you promise (48 h) and then the glass falls over.
// Reading: { open: [{ no: "#1024", paid, done: 1, total: 3 }], hours: 48 }. paid = when it was paid. A new order in the list starts the big show, see collect.js.
import { P, rect, clamp, small, text, person, sign, shell, box, waited } from "../../engine/kit.js";

export default {
    name: "Orders",
    size: "half",
    draw({ r, data, f, now, label }) {
        // the paid order that waits longest: its box fills with finished pieces, the sand runs for 48 hours
        const o = [...data.open].sort((a, b) => a.paid - b.paid)[0],
            limit = data.hours || 48;
        shell(r, "#3b5a8f", "#2a4270", P.navy);
        sign(r.x + 1, r.y + 1, label, P.ink, P.sky);
        if (!o) {
            person(r.x + 24, r.y + 20, { shirt: P.orange, pants: P.navy, hat: P.butter, pose: "sit", f });
            small("ALL SENT", r.x + 11, r.y + 9, P.lime);
            return;
        }
        const age = (now - o.paid) / 36e5,
            late = age > limit,
            a = age < 100 ? Math.round(age) + "h" : Math.round(age / 24) + "d",
            part = clamp(age / limit);
        text(a, r.x + 2, r.y + 10, late ? P.orange : P.white);
        if (late) {
            const x = r.x + 21,
                y = r.y + 14;
            rect(x, y, 1, 6, P.tan);
            rect(x + 9, y, 1, 6, P.tan);
            for (let i = 0; i < 4; i++) {
                rect(x + 1 + i, y + 1 + (i >> 1), 1, 4 - (i >> 1) * 2, "#cfe8ef");
                rect(x + 8 - i, y + 1 + (i >> 1), 1, 4 - (i >> 1) * 2, "#cfe8ef");
            }
            rect(x + 1, y + 4, 2, 1, P.butter);
            rect(x + 6, y + 4, 3, 1, P.butter);
        } // it fell over
        else {
            const x = r.x + 20,
                y = r.y + 9;
            rect(x, y, 7, 1, P.tan);
            rect(x, y + 10, 7, 1, P.tan);
            for (let i = 0; i < 9; i++) {
                const w = [5, 5, 5, 3, 1, 3, 5, 5, 5][i];
                rect(x + 3 - (w >> 1), y + 1 + i, w, 1, "#cfe8ef");
            }
            const up = Math.round(4 * (1 - part));
            for (let i = 0; i < 4; i++) {
                const w = [5, 5, 5, 3][i];
                if (i >= 4 - up) rect(x + 3 - (w >> 1), y + 1 + i, w, 1, P.butter);
                const q = [5, 5, 5, 3][i];
                if (i < Math.round(4 * part)) rect(x + 3 - (q >> 1), y + 9 - i, q, 1, P.butter);
            }
            if (part < 1) rect(x + 3, y + 5 + (f & 3), 1, 1, P.butter);
        }
        const x = r.x + 33,
            y = r.y + 10,
            n = Math.min(12, Math.max(1, o.total || 1)),
            done = Math.floor((n * (o.done || 0)) / Math.max(1, o.total)),
            cols = n > 8 ? 4 : n > 3 ? 3 : n,
            rows = Math.ceil(n / cols),
            cw = Math.floor(14 / cols),
            ch = Math.floor(8 / rows);
        person(x + 5, r.y + 19, { shirt: P.orange, pants: P.ink, hat: P.butter, pose: "stand", flip: f % 80 < 40 });
        rect(x, y, 16, 10, P.tan);
        rect(x, y, 16, 1, P.sand);
        rect(x + 1, y + 1, 14, 8, P.bark); // the packer stands behind the open box
        for (let i = 0; i < n; i++) {
            const X = x + 1 + (i % cols) * cw,
                Y = y + 9 - ch - ((i / cols) | 0) * ch;
            rect(
                X,
                Y,
                cw - 1,
                ch - (ch > 2 ? 1 : 0),
                i < done ? [P.clay, P.leaf, P.butter, P.sky][(i * 3 + ((i / cols) | 0)) % 4] : "#5d3d35",
            );
        }
    },
    card({ data, now }) {
        const l = [...data.open].sort((a, b) => a.paid - b.paid),
            o = l[0];
        return o
            ? {
                  title: "Oldest order",
                  rows: [
                      [String(o.no).replace("#", "NO "), waited(now - o.paid)],
                      ["READY", (o.done || 0) + " of " + (o.total || 1)],
                      ["PROMISED", (data.hours || 48) + " h"],
                      ["OPEN", l.length + (l.length > 1 ? " orders" : " order")],
                  ],
              }
            : { text: ["All shipped", "No paid order waits"] };
    },
    demo({ now, mood }) {
        return {
            hours: 48,
            open: [
                { no: "#1021", paid: now - (mood === "down" ? 54 : 19) * 36e5, done: 4, total: 6 },
                { no: "#1023", paid: now - 9 * 36e5, done: 0, total: 2 },
            ],
        };
    },
};
