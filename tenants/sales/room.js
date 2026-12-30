// Sales: this month against last month. The bar is this month, the white line is all of last month; on the right every day of the month, today in yellow.
// Reading: { months: [{ m: "2026-11", cents, n }, { m: "2026-12", cents, n }], days: [cents, ...] }. This month last, at least one; days = one number for each day so far.
import { P, rect, smallWidth, textWidth, small, text, person, sign, shell, money } from "../../engine/kit.js";

export default {
    name: "Sales",
    size: "full",
    draw({ r, data, f, now, label }) {
        // left: this month against last month (white line). Right: every day of the month, today in yellow
        shell(r, "#2f6b52", "#235042", "#29604a");
        const m = data.months,
            cur = m[m.length - 1],
            old = m[m.length - 2] || { cents: 0 };
        for (let i = 0; i < 8; i++) rect(r.x + 3 + i * 6, r.y + 10 - (i % 3) * 3, 2, 1, "#3a7c60");
        sign(r.x + 1, r.y + 1, label, P.ink, P.butter);
        const top = Math.max(cur.cents, old.cents, 1),
            won = cur.cents >= old.cents,
            sum = money(cur.cents),
            pc = old.cents ? Math.round((cur.cents / old.cents) * 100) + "%" : "",
            x = r.x + 2 + Math.round((42 * old.cents) / top);
        small(pc, r.x + 46 - smallWidth(pc), r.y + 2, won ? P.lime : P.butter);
        text(sum, r.x + 3, r.y + 10, P.ink);
        text(sum, r.x + 2, r.y + 9, P.butter);
        rect(r.x + 1, r.y + 17, 45, 3, P.ink);
        rect(r.x + 2, r.y + 18, (43 * cur.cents) / top, 1, won ? P.lime : P.butter);
        rect(x, r.y + 16, 1, 4, P.white);
        const days = data.days || [],
            high = Math.max(...days, 1),
            n = new Date(now),
            all = new Date(n.getFullYear(), n.getMonth() + 1, 0).getDate(),
            X = i => r.x + 53 + Math.round(i * 1.5);
        rect(r.x + 52, r.y + 19, 48, 1, "#173a30");
        for (let i = 0; i < all; i++) {
            const h = days[i] ? Math.max(1, Math.round((days[i] / high) * 10)) : 0,
                last = i === days.length - 1;
            if (h) rect(X(i), r.y + 19 - h, last ? 2 : 1, h, last ? P.butter : P.mint);
            else if (i < days.length) rect(X(i), r.y + 18, 1, 1, "#3a7c60");
        }
        const today = "TODAY " + money(days[days.length - 1] || 0);
        small(today, r.x + r.w - 2 - smallWidth(today), r.y + 2, P.cream);
        if (textWidth(sum) < 40)
            person(r.x + 46, r.y + 20, {
                shirt: P.white,
                pants: P.ink,
                hair: P.brown,
                pose: won ? "wave" : "stand",
                f: f >> 2,
                flip: true,
            });
    },
    card({ data }) {
        const m = data.months,
            a = m[m.length - 1],
            b = m[m.length - 2],
            month = x => new Date(x.m + "-15T12:00").toLocaleDateString("en-GB", { month: "long" });
        return {
            title: month(a),
            bars: m.map(x => x.cents),
            rows: [
                [(a.n ?? "-") + (a.n === 1 ? " ORDER" : " ORDERS"), money(a.cents)],
                ...(b ? [[month(b).slice(0, 3), money(b.cents)]] : []),
            ],
        };
    },
    demo({ now, mood }) {
        const d = new Date(now),
            key = i => {
                const x = new Date(d.getFullYear(), d.getMonth() - i, 15);
                return x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0");
            };
        const days = Array.from({ length: d.getDate() }, (_, i) => (i % 6 === 4 ? 0 : ((i * 3700) % 23000) + 900)),
            past = [1743, 1114, 902, 2315, 1890, 2140, 2460, 2210];
        return {
            months: [
                ...past.map((v, i) => ({ m: key(8 - i), cents: v * 100, n: Math.round(v / 41) })),
                { m: key(0), cents: mood === "busy" ? 293100 : 118000, n: mood === "busy" ? 63 : 21 },
            ],
            days,
        };
    },
};
