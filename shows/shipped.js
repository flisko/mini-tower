// Parcels were handed over: the van drives off and comes back empty.
// Event: { kind: "shipped", parcels: 3 }
import { P, dither, rect, small } from "../engine/kit.js";
import { amount, ease } from "../engine/shows.js";

export default {
    length: 11,
    prepare: e => ({ ...e, parcels: amount(e.parcels) || 1 }),
    window: e => ({
        at: "van",
        title: "Shipped",
        text: [e.parcels + (e.parcels === 1 ? " parcel is" : " parcels are") + " on the way", "Handed over a moment ago"],
    }),
    before({ T, stage }) {
        stage.van = Math.round(T < 0.8 ? 0 : T < 4 ? -52 * ease((T - 0.8) / 3.2) : T < 7 ? -52 : -52 * (1 - ease((T - 7) / 2.6)));
    },
    after({ T, stage, sky }) {
        // vans always reverse out
        const x = stage.van;
        if (T > 4) return;
        if ((T * 3) & 1) {
            rect(3 + x, 129, 1, 2, P.red);
            if (T > 0.6) small("BEEP", 42 + x, 112, sky.day ? P.ink : P.white);
        }
        for (let i = 0; i < 5; i++) {
            const k = (T * 1.4 + i / 5) % 1;
            dither(40 + x + k * 14, 131 - k * 7, 3 + k * 3, 3 + k * 2, P.silver, 0.8 - k * 0.7);
        }
    },
    demo: () => ({ parcels: 3 }),
};
