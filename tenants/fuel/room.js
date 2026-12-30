// AI fuel: what is left of your weekly limit at an AI provider. The white line is what should be left if you spread 90 % of it evenly over the week; red = you use it faster.
// Reading: { used: 0..1, resets, days: 7 }. resets = when the limit starts again.
// Claude Code can send it, see guides/ai-agents.md
import { P, rect, clamp, smallWidth, person, sign, shell, hm } from "../../engine/kit.js";

const plan = ({ used, resets, days = 7 }, now) => {
    const gone = clamp(1 - (resets - now) / (Math.max(days, 1 / 24) * 864e5)),
        plan = 0.9 * gone,
        fresh = resets > now;
    return { plan, over: fresh && used > plan + 0.02, fresh };
};

export default {
    name: "AI fuel",
    label: "FUEL",
    size: "half",
    draw({ r, data, t, f, now, label }) {
        // what is left of the limit; the white line = what the plan would still have
        shell(r, "#9ec7c4", "#6fa09f", P.teal);
        const k = plan(data, now),
            left = k.fresh ? 1 - data.used : 1,
            x = r.x + 23,
            y = r.y + 3,
            H = 15,
            lv = Math.round(left * H),
            bad = k.over;
        rect(x - 1, y - 1, 27, H + 2, P.ink);
        rect(x, y, 25, H, "#dcecea");
        for (let i = 0; i < 25; i++) {
            const h = clamp(lv + Math.round(Math.sin(t * 1.6 + i * 0.5) * 0.7), 0, H);
            rect(x + i, y + H - h, 1, h, bad ? P.red : P.clay);
            rect(x + i, y + H - h, 1, 1, bad ? P.pink : P.orange);
        }
        const m = y + H - Math.round((1 - k.plan) * H);
        if (k.fresh) {
            rect(x, m, 25, 1, P.white);
            rect(x - 1, m - 1, 2, 3, P.white);
            rect(x + 24, m - 1, 2, 3, P.white);
        }
        const p = Math.round(left * 100) + "%";
        sign(x + 11 - (smallWidth(p) >> 1), y + 4, p, P.ink, bad ? P.red : P.white);
        rect(r.x + 14, r.y + 10, 6, 10, bad ? P.brick : P.red);
        rect(r.x + 15, r.y + 11, 4, 3, P.ink);
        rect(r.x + 16, r.y + 12, 2, 1, P.lime);
        rect(r.x + 20, r.y + 13, 2, 1, P.ink);
        rect(r.x + 21, r.y + 8, 1, 6, P.ink);
        person(r.x + 5, r.y + 20, { shirt: P.white, pants: P.navy, hat: P.clay, pose: bad ? "wave" : "stand", f: f >> 1 });
        sign(r.x + 1, r.y + 1, label, P.ink, bad ? P.red : P.butter);
    },
    card({ data, now }) {
        const k = plan(data, now);
        return {
            title: "AI limit",
            rows: [
                ["USED", Math.round(data.used * 100) + "%"],
                ["PLAN", Math.round(k.plan * 100) + "%"],
                [k.over ? "TOO FAST" : "SPARE", Math.abs(Math.round((k.plan - data.used) * 100)) + "%"],
                ["RESET", new Date(data.resets).toLocaleDateString("en-GB", { weekday: "short" }) + " " + hm(data.resets)],
            ],
        };
    },
    demo({ now, mood }) {
        return { used: { calm: 0.25, busy: 0.54, down: 0.81 }[mood], resets: now + 55 * 36e5, days: 7 };
    },
};
