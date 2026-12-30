// The van on the street: parcels that are ready to go. When the number falls, they were handed over and the van drives off.
// Reading: { ready: 3, packing: 1 } (packing is optional).
import { g, P, rect, disc, small, text, box } from "../../engine/kit.js";

export default {
    name: "Parcels",
    outside: { x: 3, y: 118, w: 40, h: 19 },
    draw({ data, night, sky, stage }) {
        g.save();
        g.translate(Math.round(stage.van || 0), 0);
        rect(4, 122, 27, 12, P.cream);
        rect(4, 122, 27, 1, P.white);
        rect(4, 131, 27, 2, P.red);
        rect(31, 126, 8, 8, P.cream);
        rect(32, 127, 5, 4, sky.dark ? P.navy : P.sky);
        rect(38, 131, 2, 2, night ? P.butter : P.orange);
        for (const x of [9, 30]) {
            disc(x, 135, 2, P.ink);
            rect(x, 135, 1, 1, P.silver);
        }
        const n = data ? data.ready : "-";
        text(String(n), 7, 123, P.brick);
        small("SHIP", 14 + (n > 9 ? 5 : 0), 125, P.bark);
        g.restore();
        for (let i = 0; i < Math.min((data && data.ready) || 0, 6); i++) box(46 + (i % 3) * 7, 137 - ((i / 3) | 0) * 5, 6, 5);
    },
    card({ data }) {
        return [["READY", data.ready], ...(data.packing != null ? [["TO PACK", data.packing]] : [])];
    },
    demo() {
        return { ready: 3, packing: 2 };
    },
};
