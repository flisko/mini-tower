// Config: { "check": "process:bot.js" }. The bot can push more: { busy, pages }. "busy" counts for two minutes, then the bot has to say it again.
export const every = 10;
export async function collect({ options, previous, memory, check, now }) {
    if (!options.check) return null;
    const { pages, busy, at = 0 } = memory.told || {},
        known = { pages, busy: !!busy && now - at < 120000 };
    if (await check(options.check)) return { ...known, since: (!previous?.gone && previous?.since) || now };
    const gone = previous?.gone || now;
    return { ...known, busy: false, gone, closed: now - gone > 20000 ? gone : undefined }; // closed = since when: the room is boarded up and the alarm goes off
}
export function receive(reading, { memory, previous, pushed, now }) {
    if (!pushed) return reading;
    memory.told = { pages: reading.pages, busy: reading.busy, at: now };
    return { ...previous, ...reading }; // whether it is there at all is up to the check
}
