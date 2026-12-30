// Printers are pushed. One that was printing and is finished or failed now starts a show, also when the tower was restarted in between.
const DAY = 24 * 3600e3;
export function receive(reading, { memory, event, now }) {
    const was = memory.printers || {};
    memory.printers = {};
    for (const p of reading.printers) {
        const before = Object.hasOwn(was, p.id) ? was[p.id] : null;
        if (before && now - before.at < DAY && /^(printing|paused)$/.test(before.state)) {
            if (p.state === "finished") event("done", { what: p.id, text: p.job || before.job || "", room: "printers" });
            if (p.state === "failed")
                event("failed", {
                    what: p.id,
                    text: before.percent != null ? `stopped at ${Math.round(before.percent)}%` : "",
                    room: "printers",
                });
        }
        memory.printers[p.id] = p.state === "offline" && before ? before : { state: p.state, percent: p.percent, job: p.job, at: now }; // offline says nothing about the print
    }
    return reading;
}
