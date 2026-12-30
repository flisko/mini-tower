// Something went wrong and needs a look: a failed print, a broken job. For a service that is down use alarms instead, they stay until it is back.
// Event: { kind: "failed", what: "MK4", text: "stopped at 43%", room: "printers" }
import { P, dither, frame } from "../engine/kit.js";
import { burst } from "../engine/effects.js";
import { place } from "./done.js";

export default {
    length: 8.8,
    keep: 6 * 3600,
    rank: 1,
    window: e => ({ at: e.room || "printers", title: "Failed", text: [(e.what || "A job") + " failed", e.text || "Have a look at it"] }),
    after({ e, T }) {
        const [x, y] = place(e);
        for (let i = 0; i < 9; i++) {
            const k = (T * 0.5 + i / 9) % 1;
            dither(x - 4 + Math.sin(i * 5) * 5 * k + k * 6, y + 2 - k * 34, 5 + k * 5, 5 + k * 4, P.dusk, 0.85 - k * 0.7);
        }
        if (T < 2.6) burst(x, y - 18, "OH NO", T, P.red, P.ink);
        if ((T * 3) & 1) frame(0, 0, 320, 180, P.red);
    },
    demo: () => ({ what: "MK4", text: "stopped at 43%", room: "printers" }),
};
