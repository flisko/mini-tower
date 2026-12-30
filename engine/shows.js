// Plays the shows: what the tower does when something happens. Every event plays once and waits while the tower is hidden.
import { clamp } from "./kit.js";
import { play } from "./sound.js";
import { world, now, failed } from "./world.js";

const { stage } = world;
let waiting = [],
    startedAt = 0,
    cue = 0;

// Which events were played already, by their time. The browser keeps it over a reload; when it may not, only what happens from now on counts
const opened = now();
let played;
try {
    played = JSON.parse(localStorage.getItem("played") || "[]");
    if (!Array.isArray(played)) played = [];
} catch {
    played = null;
}
let done = []; // the same, for this page
const isNew = e => !done.includes(e.at) && (played ? !played.includes(e.at) : world.layout.demo || e.at > opened);
function tick(list) {
    done = [...done, ...list.map(e => e.at)].slice(-100);
    if (!played || world.layout.demo) return;
    played = [...played, ...list.map(e => e.at)].slice(-100);
    try {
        localStorage.setItem("played", JSON.stringify(played));
    } catch {
        /* full or not allowed: this page still knows */
    }
}
const tooOld = e => now() - e.at > (world.shows[e.kind].keep || 900) * 1000;

export function takeNews(events) {
    for (const e of events || []) if (world.shows[e.kind] && isNew(e) && !waiting.some(w => w.at === e.at)) waiting.push(e);
    waiting = waiting.filter(e => !tooOld(e)).slice(-30);
}

// t: the time on the clock of the picture, in seconds
export function begin(e, t) {
    const { prepare = x => x, window } = world.shows[e.kind];
    e = { ...prepare(e), kind: e.kind, at: e.at };
    Object.assign(stage, { e, window: window?.(e) || null });
    startedAt = t;
    cue = 0;
}

function next(t) {
    if (!waiting.length) return;
    // a show that can join several events into one (three orders at once) does it, the others take turns
    const first = waiting.reduce((a, b) => ((world.shows[b.kind].rank || 0) > (world.shows[a.kind].rank || 0) ? b : a)),
        { join } = world.shows[first.kind],
        same = join ? waiting.filter(e => e.kind === first.kind) : [first];
    waiting = waiting.filter(x => !same.includes(x));
    tick(same);
    try {
        begin(same.length > 1 ? { ...join(same), kind: first.kind, at: same.at(-1).at } : first, t);
    } catch (error) {
        failed("show " + first.kind, error);
        stage.e = stage.window = null;
    }
}

function run(part, t, f) {
    const show = world.shows[stage.e.kind];
    try {
        return show[part]?.({ e: stage.e, T: t - startedAt, t, f, stage, sky: world.sky, now: now() });
    } catch (error) {
        failed("show " + stage.e.kind, error);
        stage.e = stage.window = null;
    }
}

// Before the tower is drawn; true = the show covers the whole picture
export function before(t, f) {
    if (!stage.e) next(t);
    Object.assign(stage, { sign: null, van: 0, rockets: false, cheer: null });
    if (!stage.e) return false;
    const show = world.shows[stage.e.kind],
        T = t - startedAt;
    for (; show.sounds && cue < show.sounds.length && T >= show.sounds[cue][0]; cue++)
        if (T - show.sounds[cue][0] < 0.5) play(show.sounds[cue][1], stage.e, world.volume);
    if (T > show.length) {
        stage.e = stage.window = null;
        return false;
    }
    return !!run("before", t, f);
}
export function after(t, f) {
    if (stage.e) run("after", t, f);
}

// For prepare(): anybody can send an event, so a show makes sure that what it uses is what it expects
export const words = v => (Array.isArray(v) ? v : v == null ? [] : [v]).filter(x => x !== "").map(String);
export const amount = v => (Number.isFinite(v) && v > 0 ? Math.min(v, 1e12) : 0);

// How far T is between a and b, 0..1, and the same with a soft start and end
export const part = (T, a, b) => clamp((T - a) / (b - a));
export const ease = k => {
    k = clamp(k);
    return k * k * (3 - 2 * k);
};
