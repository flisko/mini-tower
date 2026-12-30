// Inbox: messages that wait for an answer. Every letter in the rack is one, the sealed ones on the desk are drafts ready to send. After 24 hours the postman holds one up.
// Reading: { waiting: 3, oldest, drafts: 2 }. oldest = when the oldest one came in.
import { P, rect, smallWidth, small, person, sign, shell, desk, waited } from "../../engine/kit.js";

export default {
    name: "Inbox",
    size: "half",
    draw({ r, data, f, now, label }) {
        // every letter in the rack is an inquiry without an answer, the sealed ones on the desk are finished drafts
        const n = data.waiting,
            drafts = data.drafts || 0,
            late = n > 0 && now - data.oldest > 864e5;
        shell(r, P.butter, P.orange, P.clay);
        rect(r.x + 30, r.y + 8, 18, 12, P.brown);
        for (let i = 0; i < 12; i++) {
            const x = r.x + 31 + (i % 4) * 4 + (i % 4 > 1 ? 1 : 0),
                y = r.y + 9 + (i >> 2) * 4;
            rect(x, y, 3, 3, P.bark);
            if (i < n) {
                rect(x, y, 3, 2, P.white);
                rect(x + 1, y + 1, 1, 1, P.red);
            }
        }
        desk(r.x + 18, r.y + 14, 11);
        for (let i = 0; i < Math.min(drafts, 2); i++) {
            rect(r.x + 20, r.y + 11 - i * 4, 7, 3, P.white);
            rect(r.x + 20, r.y + 13 - i * 4, 7, 1, P.sand);
            rect(r.x + 23, r.y + 11 - i * 4, 1, 2, P.red);
        }
        const x = r.x + 4;
        person(x, r.y + 20, {
            shirt: P.blue,
            pants: P.navy,
            hat: P.navy,
            pose: late ? "wave" : n ? "type" : "sit",
            f: late ? f >> 2 : f >> 3,
        });
        if (late) {
            const y = r.y + 9 - ((f >> 2) & 1);
            rect(x + 6, y, 7, 4, P.white);
            rect(x + 6, y + 3, 7, 1, P.sand);
            rect(x + 8, y + 1, 3, 1, P.steel);
            rect(x + 11, y, 1, 1, P.red);
        }
        sign(r.x + 1, r.y + 1, label, P.brick, P.white);
        if (n) {
            const a = (data.oldest ? waited(now - data.oldest) : "").replace(/ (\w).*/, "$1").toUpperCase();
            small(a, r.x + r.w - 2 - smallWidth(a), r.y + 2, late ? P.red : P.bark);
        }
    },
    card({ data, now }) {
        return !data.waiting && !data.drafts
            ? { text: ["All answered", "Nobody waits for you"] }
            : [
                  ["WAITING", data.waiting],
                  ["DRAFTS", data.drafts ?? "-"],
                  ["OLDEST", data.waiting && data.oldest ? waited(now - data.oldest) : "-"],
              ];
    },
    demo({ now, mood }) {
        return mood === "calm" ? { waiting: 0, drafts: 0 } : { waiting: 4, oldest: now - (mood === "down" ? 31 : 5) * 36e5, drafts: 2 };
    },
};
