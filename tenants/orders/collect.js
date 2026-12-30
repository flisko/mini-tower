// Orders are pushed: { open: [{ no, paid, done, total, ... }] }. One that was paid later than any seen before starts the show "order", with what reading.json allows:
// cents, country, name, facts, hex, express, heavy. The number alone cannot tell that it is new: shops start again at 1, and shipped orders leave the list and may return.
const HOUR = 3600e3;
export function receive(reading, { memory, event, now }) {
    const first = memory.newest === undefined;
    memory.newest ??= 0;
    memory.known ??= []; // the last 300: two orders can be paid in the same second, and clocks of shops can be a little ahead
    for (const o of [...reading.open].sort((a, b) => a.paid - b.paid)) {
        const key = o.no + " " + o.paid;
        if (o.paid > now + HOUR || memory.known.includes(key)) continue; // further ahead than an hour is a mistake
        if (!first && o.paid >= memory.newest) event("order", o);
        memory.known.push(key);
        memory.newest = Math.max(memory.newest, Math.min(o.paid, now)); // a date in the future must not hide the next real order
    }
    memory.known = memory.known.slice(-300);
    return reading;
}
