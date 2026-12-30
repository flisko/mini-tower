// Help desk: a support bot, or a person. It types while it answers; the shelf fills with a book for every five pages it knows.
// Reading: { busy: false, pages: 206, since }. pages = documents in its knowledge (optional), since = when it started (optional).
// Config: { "check": "process:bot.js" } draws it as present while the check passes
import { P, rect, sprite, small, person, SPRITES, COLORS, sign, shell, lamp, mac, desk, span } from "../../engine/kit.js";

export default {
    name: "Help desk",
    size: "full",
    draw({ r, data, f, label }) {
        shell(r, "#a7d3c6", "#5f9f97", P.teal);
        for (let i = 3; i < r.w; i += 6) for (let j = 2; j < 12; j += 5) rect(r.x + i + (j & 1) * 3, r.y + j, 1, 1, "#8fc4b6");
        rect(r.x + 71, r.y + 4, 28, 16, P.brown);
        const books = Math.min(48, Math.round((data.pages || 0) / 5)),
            bc = [P.brick, P.butter, P.blue, P.leaf, P.cream, P.lilac];
        for (let i = 0; i < 48; i++) {
            const cx = i % 13,
                cy = (i / 13) | 0;
            if (cy < 4) {
                if (i < books) rect(r.x + 72 + cx * 2, r.y + 5 + cy * 4 - 0, 2, 3, bc[(i * 5 + cy) % 6]);
            }
        }
        for (let k = 0; k < 4; k++) rect(r.x + 71, r.y + 8 + k * 4, 28, 1, P.bark);
        desk(r.x + 33, r.y + 13, 22);
        mac(r.x + 43, r.y + 13, data.busy ? ((f >> 1) & 1 ? P.lime : P.mint) : P.sky);
        rect(r.x + 38, r.y + 11, 2, 2, P.white);
        rect(r.x + 38, r.y + 9 - ((f >> 3) & 1), 1, 1, P.silver);
        const x = r.x + 27;
        rect(x - 2, r.y + 10, 1, 8, P.plum);
        rect(x - 2, r.y + 17, 7, 1, P.plum);
        person(x, r.y + 20, { shirt: P.clay, pants: P.navy, hair: P.pink, pose: data.busy ? "type" : "sit", f: f >> 1 });
        rect(x, r.y + 10, 1, 2, P.ink);
        rect(x + 3, r.y + 11, 2, 1, P.ink);
        sprite(r.x + 62, r.y + 15, SPRITES.fern, COLORS);
        lamp(r.x + 58, r.y);
        if (data.busy) {
            // the answer comes out of the computer
            rect(r.x + 53, r.y + 2, 11, 6, P.white);
            rect(r.x + 52, r.y + 6, 2, 2, P.white);
            for (let i = 0; i < 3; i++) rect(r.x + 55 + i * 3, r.y + 4 + ((f >> 1) % 3 === i ? 0 : 1), 1, 1, P.ink);
        }
        sign(r.x + 1, r.y + 1, label);
        small(data.pages ? data.pages + "" : "-", r.x + 4, r.y + 13, P.white);
        if (f % 90 < 2) rect(x + 4, r.y + 10, 1, 1, P.skin);
    },
    card({ data, now }) {
        return [
            ["STATE", data.busy ? "answering" : "listening"],
            ["KNOWS", (data.pages ?? "-") + " pages"],
            ["UP", data.since ? span((now - data.since) / 1000) : "-"],
        ];
    },
    demo({ now, mood }) {
        return { busy: mood === "busy", pages: 206, since: now - 8181e3 };
    },
};
