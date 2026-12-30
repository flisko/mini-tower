// What everything in the browser shares: the clock, the readings and what is going on right now. The engine writes it.
// Tenants get all they need handed to draw() and card(); only the engine and the shows import this file.
export const query = new URLSearchParams(location.search);
const opened = performance.now();
const start = query.get("now") ? Date.parse(query.get("now")) : 0; // ?now=2026-12-24T17:05 pretends it is another day
export const now = () => (start ? start + performance.now() - opened : Date.now());

export const PLACE = { floors: [46, 69, 92, 115], left: 96, right: 214, shaft: 199 };

export const world = {
    layout: { floors: [], outside: [], shows: [], names: {} }, // layout.json: who lives where
    tenants: Object.create(null), // id -> { id, x, y, w, h, outside, name, label, room }
    shows: Object.create(null), // kind -> the show, from shows/<kind>.js
    data: {}, // id -> the newest reading; missing = not known
    seen: {}, // id -> when it last sent one
    events: [], // the last events, oldest first
    volume: 40,
    gotAt: -1e9, // when the server answered last
    mood: "busy", // demo only: calm, busy or down
    still: false, // true = no pointer, for the pictures of a single room
    sky: { day: true, dark: false, phase: "day" },
    stage: { e: null, sign: null, van: 0, rockets: false, cheer: null, window: null }, // what the running show asks for
    dirty: false, // something broke in the middle of drawing: the canvas starts afresh with the next frame
    errors: [], // what tenants and shows threw, each one once
};

export function failed(who, error) {
    world.dirty = true;
    const text = who + ": " + (error?.message || error);
    if (!world.errors.includes(text) && world.errors.length < 20) {
        world.errors.push(text);
        console.error(text, error);
    }
}

// Seconds into a moment that comes every "every" seconds and lasts "len", or -1. ?rare plays them all at once
export function rare(t, every, len, from) {
    if (query.has("rare")) {
        every = len + 1;
        from = 0;
    }
    const k = (((t - from) % every) + every) % every;
    return t > from && k < len ? k : -1;
}
