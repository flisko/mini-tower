// Checks a reading against tenants/<id>/reading.json and keeps only the fields that are named there, so nothing else can reach the disk or the screen.
// Types: text, number, share (0 to 1), time (milliseconds since 1970), boolean. A name that ends in "?" may be missing. ["text"] is a list of texts.
export class Wrong extends Error {} // somebody sent something that does not work; the message goes back to them
export class Misfit extends Wrong {} // it does not look like reading.json

const TYPES = {
    text: v => (typeof v === "string" || Number.isFinite(v) ? String(v) : undefined),
    number: v => (Number.isFinite(v) && Math.abs(v) < 1e15 ? v : undefined),
    share: v => (Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : undefined),
    time: v => (Number.isFinite(v) && v > 1e12 && v < 1e13 ? v : undefined),
    boolean: v => (typeof v === "boolean" ? v : undefined),
};
const COMMON = { "closed?": "time", "alarms?": [{ name: "text", since: "time" }] };
const LONGEST = 500;

export function fit(value, shape, where = "the reading") {
    if (typeof shape === "string") {
        const v = TYPES[shape](value);
        if (shape === "text" && v?.length > 200) throw new Misfit(`${where} is too long, 200 letters is the most`); // cutting it could make two names the same
        if (v !== undefined) return v;
        const hint = shape === "time" && value > 1e9 && value < 1e11 ? ", this looks like seconds" : "";
        throw new Misfit(`${where} should be a ${shape}${shape === "time" ? " in milliseconds since 1970" : ""}${hint}`);
    }
    if (Array.isArray(shape)) {
        if (!Array.isArray(value)) throw new Misfit(`${where} should be a list`);
        if (value.length > LONGEST) throw new Misfit(`${where} is too long, ${LONGEST} is the most`);
        return value.map((v, i) => fit(v, shape[0], `${where}[${i}]`));
    }
    if (!value || typeof value !== "object" || Array.isArray(value)) throw new Misfit(`${where} should be an object`);
    const out = {};
    for (const [key, type] of Object.entries(where === "the reading" ? { ...shape, ...COMMON } : shape)) {
        const name = key.replace("?", ""),
            v = value[name];
        if (v !== undefined && v !== null) out[name] = fit(v, type, where === "the reading" ? `"${name}"` : `${where}.${name}`);
        else if (name === key) throw new Misfit(`${where}: "${name}" is missing`);
    }
    return out;
}

// An event is flat: short texts, numbers, yes or no, and lists of up to four short texts
export function tidy(event) {
    const out = {};
    for (const [k, v] of Object.entries(event).slice(0, 20)) {
        if (!/^[a-z]\w{0,20}$/i.test(k)) continue;
        const simple = x => (typeof x === "string" ? x.slice(0, 100) : typeof x === "boolean" || Number.isFinite(x) ? x : undefined);
        const clean = Array.isArray(v)
            ? v
                  .slice(0, 4)
                  .map(simple)
                  .filter(x => x !== undefined)
            : simple(v);
        if (clean !== undefined) out[k] = clean;
    }
    return out;
}
