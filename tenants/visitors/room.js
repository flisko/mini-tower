// Visitors: people on your website right now. Everybody who is there walks through the hall, up to five of them.
// Reading: { now: 7, today: 312 } (today is optional).
import { P, rect, smallWidth, person, sign, shell, short } from "../../engine/kit.js";

export default {
    name: "Visitors",
    label: "VISITS",
    size: "half",
    draw({ r, data, t, f, label }) {
        shell(r, "#d8c3a5", "#b98f6f", P.brown);
        for (let i = 0; i < 4; i++) rect(r.x + 7 + i * 12, r.y + 2, 1, 1, "#c4a987");
        // the door: it turns while people come
        rect(r.x + 38, r.y + 8, 11, 12, P.brown);
        rect(r.x + 39, r.y + 9, 9, 11, "#8fd0de");
        const wing = data.now ? [4, 3, 1, 3][(f >> 2) & 3] : 4;
        rect(r.x + 43 - wing, r.y + 10, 1, 10, P.white);
        rect(r.x + 43 + wing, r.y + 10, 1, 10, P.white);
        rect(r.x + 43, r.y + 9, 1, 11, P.steel);
        const shirts = [P.clay, P.blue, P.leaf, P.lilac, P.butter],
            hairs = [P.bark, P.orange, P.ink, P.pink, P.silver];
        for (let i = 0; i < Math.min(5, data.now); i++) {
            const k = (t * (3 + (i % 3)) + i * 17) % 76,
                back = k > 38,
                x = r.x + 1 + (back ? 76 - k : k);
            person(x, r.y + 20, {
                shirt: shirts[i],
                pants: i & 1 ? P.navy : P.ink,
                hair: hairs[i],
                skin: i % 3 === 1 ? P.skin2 : P.skin,
                pose: "walk",
                f: (f >> 1) + i,
                flip: back,
            });
        }
        sign(r.x + r.w - 5 - smallWidth(short(data.now)), r.y + 1, short(data.now), P.ink, P.lime);
        sign(r.x + 1, r.y + 1, label, P.ink, P.cream);
    },
    card({ data }) {
        return [["RIGHT NOW", data.now], ...(data.today != null ? [["TODAY", data.today]] : [])];
    },
    demo({ mood }) {
        return mood === "busy" ? { now: 23, today: 1840 } : { now: 3, today: 212 };
    },
};
