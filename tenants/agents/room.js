// Agents: the AI coding agents at work on this computer. A robot types while its agent works and raises an arm when the agent waits for you. Nobody there? The screens play Pong.
// Reading: { agents: [{ name: "shop", state: "working" | "waiting" }] }.
// Claude Code sends its own state, see guides/ai-agents.md
import { COLORS, P, rect, sprite, textWidth, small, textOutlined, SPRITES, sign, shell, mac, desk } from "../../engine/kit.js";
import { rare } from "../../engine/world.js";

export default {
    name: "Agents",
    size: "full",
    draw({ r, data, t, f, label }) {
        shell(r, "#4b4a7d", "#35345f", "#6a69a5");
        for (let i = 0; i < 9; i++) rect(r.x + 4 + i * 12, r.y + 2 + ((i * 5) % 7), 2, 1, "#6362a0");
        const list = [...data.agents].sort((a, b) => (b.state === "waiting") - (a.state === "waiting")),
            n = Math.min(3, list.length);
        for (let i = 0; i < 3; i++) {
            const x = r.x + 23 + i * 25,
                who = list[i];
            desk(x + 6, r.y + 13, 14, P.dusk);
            mac(x + 10, r.y + 13, who ? P.ink : P.night);
            if (who && who.state === "waiting") {
                // it needs you: the arm is up, the screen asks
                const up = (f >> 2) & 1;
                sprite(x, r.y + 9, SPRITES.robot, { ...COLORS, r: up ? P.red : P.butter, k: P.butter });
                rect(x + 5, r.y + 9 - up, 1, 4, P.silver);
                rect(x + 12, r.y + 6, 4, 3, up ? P.butter : P.orange);
                rect(x - 3, r.y + 8, 2, 5, P.butter);
                rect(x - 3, r.y + 14, 2, 2, P.butter);
            } else if (who) {
                for (let k = 0; k < 3; k++) rect(x + 12, r.y + 6 + k, 1 + (((f >> 1) + k * 3 + i) % 4), 1, [P.lime, P.butter, P.aqua][k]);
                sprite(x, r.y + 9 - (((f >> 2) + i) & 1), SPRITES.robot, {
                    ...COLORS,
                    r: ((f >> 2) + i) & 1 ? P.red : P.butter,
                    k: P.aqua,
                });
                rect(x + 5, r.y + 14 + ((f + i) & 1), 2, 1, P.silver);
            } else {
                const k = (f >> 2) + i * 7;
                rect(x + 12 + (k % 4), r.y + 6 + (((k * 3) >> 2) % 3), 1, 1, P.white);
                rect(x + 1, r.y + 14, 5, 1, P.lilac);
                rect(x, r.y + 9, 1, 6, P.lilac);
                rect(x + 3, r.y + 15, 1, 5, P.dusk);
                rect(x + 1, r.y + 19, 5, 1, P.dusk);
            }
        }
        const k = n ? -1 : rare(t, 660, 11, 200);
        if (k >= 0) {
            // nobody works: the three screens play Pong with each other
            const a = r.x + 35,
                b = r.x + 88,
                out = k > 9,
                q = (k * 0.75) % 2,
                bx = out ? Math.min(r.x + 98, b + (k - 9) * 34) - Math.max(0, k - 9.4) * 22 : a + (b - a) * (q < 1 ? q : 2 - q),
                by = out ? r.y + 7 + Math.max(0, k - 9.4) ** 2 * 9 : r.y + 6 + Math.round(1 + Math.sin(k * 3)),
                hy = r.y + 6 + Math.round(1 + Math.sin(k * 3));
            for (let i = 0; i < 3; i++) rect(r.x + 35 + i * 25, r.y + 6, 4, 3, P.ink);
            rect(a, hy - (hy > r.y + 7 ? 1 : 0), 1, 2, P.lime);
            rect(b + 2, k > 8 ? r.y + 6 : hy - (hy > r.y + 7 ? 1 : 0), 1, 2, P.lime);
            if (by < r.y + 20) rect(bx, by, 2, 2, P.white);
            if (out && (f >> 1) & 1) small("1-0", r.x + 42, r.y + 2, P.lime);
        }
        sign(r.x + 1, r.y + 1, label, P.ink, P.lime);
        if (n) textOutlined(String(list.length), r.x + r.w - textWidth(list.length) - 2, r.y + 2, P.lime, P.ink);
    },
    card({ data }) {
        const l = data.agents,
            wait = l.filter(a => a.state === "waiting");
        if (!l.length) return { text: ["Nobody works", "The screens play Pong"] };
        return wait.length
            ? {
                  title: "Needs you",
                  text: [
                      wait[0].name || "An agent",
                      wait.length > 1 ? "and " + (wait.length - 1) + " more wait for your answer" : "waits for your answer",
                  ],
              }
            : [["AT WORK", l.length], ...l.slice(0, 3).map(a => [a.name || "agent", a.state])];
    },
    demo({ mood }) {
        return {
            agents:
                mood === "calm"
                    ? []
                    : [
                          { name: "webshop", state: "working" },
                          { name: "tower", state: "working" },
                          { name: "docs", state: mood === "down" ? "waiting" : "working" },
                      ],
        };
    },
};
