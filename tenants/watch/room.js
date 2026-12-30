// Night watch: windows = websites, small lamps = services on this computer. One that misses blinks; after three misses in a row it is down and the whole tower raises the alarm.
// Reading: { sites: [{ name, ok, misses }], services: [{ name, ok }], alarms: [{ name, since }] }. No ok = not known, the window stays dark.
// Config: { "sites": { "Blog": "https://example.com/" }, "services": { "Database": "port:5432", "Worker": "docker:my-worker", "Bot": "process:bot.js" } }
import { P, rect, disc, small, person, sign, shell } from "../../engine/kit.js";

export default {
    name: "Night watch",
    label: "WATCH",
    size: "half",
    draw({ r, data, t, f, label }) {
        // big windows = websites, small lamps = services
        shell(r, "#2c3260", "#1f2448", "#454d8a");
        const { sites = [], services = [] } = data,
            bad = sites.some(v => v.ok === false) || services.some(v => v.ok === false),
            first = l => [...l].sort((a, b) => (b.ok === false) - (a.ok === false)); // more than fit in? The bad ones are always there
        rect(r.x + 27, r.y + 1, 22, 9, P.ink);
        (sites.length > 10 ? first(sites) : sites).slice(0, 10).forEach((v, i) => {
            const x = r.x + 28 + (i % 5) * 4,
                y = r.y + 2 + ((i / 5) | 0) * 4;
            if (v.ok === undefined) rect(x, y, 3, 3, P.dusk);
            else if (!v.ok) rect(x, y, 3, 3, (f >> 2) & 1 ? P.red : P.plum);
            else {
                rect(x, y, 3, 3, P.butter);
                rect(x + (((f / 60 + i * 2) | 0) % 3), y + 1, 1, 2, P.orange);
            }
        });
        (services.length > 14 ? first(services) : services)
            .slice(0, 14)
            .forEach(({ ok }, i) =>
                rect(r.x + 27 + (i % 7) * 3, r.y + 12 + ((i / 7) | 0) * 3, 2, 2, ok ? P.lime : (f >> 2) & 1 ? P.red : P.plum),
            );
        const k = Math.sin(t * 0.35),
            x = r.x + 9 + (bad ? 0 : (k * 6) | 0),
            flip = !bad && Math.cos(t * 0.35) < 0,
            y = r.y + 20,
            lx = x + (flip ? -3 : 6),
            ly = y - (bad ? 11 : 7);
        disc(lx + 1, ly + 1, 4, "#4a4a7a");
        disc(lx + 1, ly + 1, 2, "#8a7a6a"); // the lantern
        person(x, y, {
            shirt: P.blue,
            pants: P.ink,
            hat: P.silver,
            pose: bad ? "wave" : Math.abs(Math.cos(t * 0.35)) > 0.3 ? "walk" : "stand",
            f: f >> 2,
            flip,
        });
        rect(lx, ly, 3, 3, P.butter);
        rect(lx, ly - 1, 3, 1, P.ink);
        if (bad) {
            rect(r.x + 21, r.y + 11, 2, 5, P.red);
            rect(r.x + 21, r.y + 17, 2, 2, P.red);
        }
        sign(r.x + 1, r.y + 1, label, P.ink, bad ? P.red : P.butter);
    },
    card({ data }) {
        const { sites = [], services = [] } = data,
            bad = [...sites, ...services].filter(v => v.ok === false),
            dark = sites.length > 0 && sites.every(v => v.ok === undefined),
            good = l => l.filter(v => v.ok).length + " of " + l.length;
        return [
            ["SITES", good(sites)],
            ["SERVICES", good(services)],
            bad.length
                ? [bad[0].name, "no answer"]
                : dark
                  ? ["SITES", "none answers"]
                  : [...sites, ...services].every(v => v.ok)
                    ? ["ALL", "fine"]
                    : ["SOME", "not known"],
        ];
    },
    demo({ now, mood }) {
        const bad = mood === "down",
            sites = ["Shop", "Blog", "Docs", "API", "Status", "Forum"].map((name, i) => ({
                name,
                ok: !(bad && i === 0),
                misses: bad && i === 0 ? 5 : 0,
            })),
            services = ["Database", "Worker", "Cache", "Queue", "Mail", "Backup", "Search", "Cron", "Proxy"].map(name => ({
                name,
                ok: true,
            }));
        return { sites, services, alarms: bad ? [{ name: "Shop", since: now - 9e5 }] : [] };
    },
};
