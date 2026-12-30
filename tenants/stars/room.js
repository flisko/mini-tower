// Star watch: the GitHub stars of a repository. Behind the dome shines one star for every star, up to sixty; the astronomer counts. A new one starts a shooting star.
// Reading: { stars: 1234, repo: "owner/name", today: 5 } (today is optional).
// Config: { "repo": "owner/name" }. This is the example to copy: collect.js, room.js and shows/star.js together are a complete tenant.
import { P, rect, dither, textOutlined, person, sign, short } from "../../engine/kit.js";

export default {
    name: "Star watch",
    label: "STARS",
    size: "half",
    draw({ r, data, t, f, label }) {
        // the open dome and the sky behind it; places come from a fixed formula, so a star never moves
        rect(r.x, r.y, r.w, 20, "#141a3c");
        dither(r.x, r.y + 8, r.w, 12, "#262a5e", 0.4);
        for (let i = 0; i < Math.min(60, data.stars); i++) {
            const x = r.x + ((i * 37 + 11) % r.w),
                y = r.y + ((i * 23 + 3) % 17);
            if (Math.sin(t * (0.7 + (i % 5) * 0.3) + i * 2) > -0.7)
                rect(x, y, 1, 1, i % 9 === 0 ? P.butter : i % 4 === 0 ? P.white : "#8f95c9");
        }
        for (let i = 0; i < 7; i++) {
            rect(r.x, r.y + i, 7 - i, 1, P.steel);
            rect(r.x + r.w - 7 + i, r.y + i, 7 - i, 1, P.steel);
        }
        rect(r.x, r.y + 18, r.w, 2, "#3a3568");
        rect(r.x, r.y + 20, r.w, 1, P.bark);
        // the telescope follows the sky slowly, the astronomer looks through it
        const x = r.x + 33,
            tilt = Math.round(Math.sin(t * 0.3));
        rect(x + 5, r.y + 14, 1, 4, P.tan);
        rect(x + 3, r.y + 17, 1, 1, P.tan);
        rect(x + 7, r.y + 17, 1, 1, P.tan);
        for (let k = 0; k < 11; k++)
            rect(x + k, r.y + 14 - Math.round((k * (5 + tilt)) / 10), 1, k > 7 ? 3 : 2, k > 9 ? P.sky : k % 4 === 3 ? P.butter : P.silver);
        person(x - 6, r.y + 18, { shirt: P.lilac, pants: P.navy, hair: P.silver, pose: "type", f: f >> 4 });
        const n = data.stars >= 10000 ? short(data.stars) : String(data.stars);
        textOutlined(n, r.x + 2, r.y + 10, P.butter, P.ink);
        sign(r.x + 1, r.y + 1, label, P.ink, P.butter);
    },
    card({ data }) {
        return {
            title: "GitHub",
            rows: [
                ["STARS", data.stars],
                ...(data.today != null ? [["TODAY", "+" + data.today]] : []),
                ["OF", (data.repo || "-").split("/").pop()],
            ],
        };
    },
    demo({ mood }) {
        return { repo: "you/your-repo", stars: mood === "busy" ? 1337 : 42, today: mood === "busy" ? 58 : 2 };
    },
};
