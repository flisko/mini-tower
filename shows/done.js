// Something is finished: a 3D print, a backup, a long job.
// Event: { kind: "done", what: "MK4", text: "Flower pot", room: "printers" }. room = the tenant it happened at (optional).
import { burst, fountain } from "../engine/effects.js";
import { world } from "../engine/world.js";

export const place = e => {
    const r = world.tenants[e.room] || world.tenants.printers || { x: 96, y: 115, w: 60 };
    return [r.x + 30, r.y + 7];
};

export default {
    length: 8.8,
    window: e => ({ at: e.room || "printers", title: "Done", text: [(e.what || "A job") + " is done", e.text || ""] }),
    before({ e, stage }) {
        stage.cheer = r => r.id === (e.room || "printers");
    },
    after({ e, T }) {
        const [x, y] = place(e);
        fountain(T - 0.3, x, y);
        if (T < 2.6) burst(x, y - 16, "DING!", T);
    },
    demo: () => ({ what: "MK4", text: "Flower pot", room: "printers" }),
};
