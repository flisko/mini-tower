// The engine: loads the tenants of layout.json, asks the server once a second and draws the picture 12 times a second.
import {
    COLORS,
    P,
    SPRITES,
    asleep,
    canvas,
    clamp,
    closed,
    crowd,
    currency,
    digit,
    dither,
    frame,
    g,
    hm,
    person,
    plain,
    rect,
    small,
    smallWidth,
    span,
    sprite,
    text,
    textWidth,
    vacant,
    wrap,
} from "./kit.js";
import { after, before, begin, takeNews } from "./shows.js";
import { sound, soundState } from "./sound.js";
import { fireworks, heavens, roof, street } from "./town.js";
import { PLACE, failed, now, query, world } from "./world.js";

const { stage } = world;

// ---- moving in
export async function open() {
    const layout = (world.layout = await (await fetch("layout.json", { cache: "no-store" })).json());
    currency(layout.money);
    if (query.has("demo")) layout.demo = true;
    world.mood = query.get("mood") || "busy";
    const places = layout.floors.slice(0, 4).flatMap((sides, i) =>
        sides.slice(0, 2).flatMap((side, right) => {
            const ids = [side].flat(),
                half = ids.length > 1,
                x = right ? PLACE.right : PLACE.left,
                w = right ? 101 : 102;
            return ids.slice(0, 2).map((id, k) => ({ id, y: PLACE.floors[i], h: 21, x: x + k * 51, w: half ? (k ? w - 51 : 50) : w }));
        }),
    );
    const load = async (what, id, file) => {
        try {
            return (await import(file)).default;
        } catch (error) {
            failed(what + " " + id, error);
        }
    };
    await Promise.all([
        ...[...places, ...layout.outside.map(id => ({ id, outside: true }))].map(async place => {
            const room = (await load("tenant", place.id, `../tenants/${place.id}/room.js`)) || { name: place.id };
            const name = layout.names?.[place.id] || room.name;
            world.tenants[place.id] = {
                ...place,
                ...(place.outside ? room.outside : {}),
                room,
                name,
                label: layout.names?.[place.id]?.toUpperCase() || room.label || room.name.toUpperCase(),
            };
        }),
        ...layout.shows.map(async kind => {
            const show = await load("show", kind, `../shows/${kind}.js`);
            if (show) world.shows[kind] = show;
        }),
    ]);
    order = tour();
    pointer.i = Math.max(0, order.indexOf(query.get("card") || "todo"));
}

async function poll() {
    try {
        const s = world.layout.demo
            ? pretend()
            : await (await fetch("state", { signal: AbortSignal.timeout(4000), cache: "no-store" })).json();
        Object.assign(world, { data: s.data, seen: s.seen, events: s.events, volume: s.volume, gotAt: performance.now() });
        takeNews(s.events);
    } catch {
        // the clock says "no signal" after 15 seconds; after a minute nothing on the picture is known any more
        if (performance.now() - world.gotAt > 60000) world.data = {};
    }
    setTimeout(poll, 1000);
}

// Demo: every tenant makes up its own reading, and every now and then something happens
const demoShows = ["order", "star", "live", "done", "shipped"];
const madeUp = [];
export function happen(kind) {
    if (madeUp.length > 30) madeUp.shift();
    if (world.shows[kind]) madeUp.push({ ...world.shows[kind].demo(), kind, at: Math.max(now(), (madeUp.at(-1)?.at || 0) + 1) });
}
let turn = -1;
function pretend() {
    const every = +(query.get("every") || 45) * 1000,
        n = Math.floor((performance.now() + every * 0.8) / every);
    if (n !== turn) {
        if (turn >= 0 || query.has("show")) happen(query.get("show") || demoShows[turn < 0 ? 0 : turn % demoShows.length]);
        turn = n;
    }
    const data = {},
        view = { now: now(), t: performance.now() / 1000, mood: world.mood, query };
    for (const { id, room } of Object.values(world.tenants)) if (room.demo) data[id] = room.demo(view);
    return { data, seen: {}, events: madeUp.slice(-30), volume: 40 };
}

// ---- one tenant's turn. A tenant that throws gets a sign on the door, the others go on
function view(p, t, f, dt) {
    return {
        r: p,
        data: world.data[p.id] || null,
        t,
        f,
        dt,
        now: now(),
        night: !world.sky.day,
        sky: world.sky,
        stage,
        name: p.name,
        label: p.label,
        turn: turns,
    };
}
function guarded(p, fn) {
    g.save();
    try {
        fn();
        g.restore();
        return true;
    } catch (error) {
        failed("tenant " + p.id, error);
        p.broken = performance.now();
        g.restore();
        return false;
    }
}
const broken = p => p.broken && performance.now() - p.broken < 10000; // then it gets another chance
function inside(p, t, f, dt) {
    const data = world.data[p.id],
        { room } = p;
    g.save();
    g.beginPath();
    g.rect(p.x, p.y, p.w, 21);
    g.clip();
    crowd(!!stage.cheer?.(p));
    if (broken(p) || !room.draw) {
        rect(p.x, p.y, p.w, 21, P.dusk);
        small(p.id, p.x + 2, p.y + 2, P.lilac);
        small("OUT OF ORDER", p.x + 2, p.y + 10, P.red);
    } else if (!data) (world.seen[p.id] ? asleep : vacant)(p, p.label, t);
    else if (data.closed && !quiet(p.id)) closed(p, t);
    else guarded(p, () => room.draw(view(p, t, f, dt)));
    g.restore();
    crowd(false);
}
const outdoors = () => Object.values(world.tenants).filter(p => p.outside && !broken(p));

// ---- the building and its lift
const lift = { y: PLACE.floors[3], to: PLACE.floors[1], wait: 2, who: 0 };
function building(t, f, dt) {
    rect(94, 46, 223, 92, P.sand);
    rect(94, 46, 1, 92, P.beige);
    rect(316, 46, 1, 92, P.tan);
    for (const y of PLACE.floors) {
        rect(94, y + 21, 223, 1, P.beige);
        rect(94, y + 22, 223, 1, P.tan);
    }
    for (const p of Object.values(world.tenants)) if (!p.outside) inside(p, t, f, dt);
    const x = PLACE.shaft;
    rect(x, 46, 14, 92, "#241d33");
    for (const y of PLACE.floors) rect(x, y + 21, 14, 2, "#3a3050");
    if (Math.abs(lift.y - lift.to) > 0.6) lift.y += Math.sign(lift.to - lift.y) * dt * 14;
    else if ((lift.wait -= dt) < 0) {
        lift.to = PLACE.floors[(Math.random() * 4) | 0];
        lift.wait = 2 + Math.random() * 4;
        lift.who = (Math.random() * 5) | 0;
    }
    const y = lift.y | 0;
    rect(x + 6, 46, 1, y - 46, P.steel);
    rect(x + 3, y + 3, 8, 18, P.sand);
    rect(x + 4, y + 5, 6, 15, "#fff0c0");
    if (lift.who)
        person(x + 4, y + 20, {
            shirt: [0, P.red, P.blue, P.leaf, P.lilac][lift.who],
            hair: [0, P.bark, P.orange, P.ink, P.butter][lift.who],
        });
}

// ---- what is down
const quiet = id => (world.layout.quiet || []).includes(id);
function alarms() {
    const list = [];
    for (const p of Object.values(world.tenants)) {
        const d = world.data[p.id];
        if (!d || quiet(p.id)) continue;
        if (d.closed) list.push({ name: p.name, since: d.closed, at: p.id });
        for (const a of Array.isArray(d.alarms) ? d.alarms : []) list.push({ name: a.name, since: a.since, at: p.id });
    }
    return list;
}

// ---- the clock on the billboard
const fit = (s, w) => (textWidth(s) <= w ? [text, textWidth] : [small, smallWidth]); // big letters when they fit, else the small ones
const middle = (s, y, c, w = 74) => {
    const [draw, wide] = fit(s, w);
    while (wide(s) > w) s = s.slice(0, -1);
    draw(s, 44 - (wide(s) >> 1), y + (draw === small ? 1 : 0), c);
};
function clock(d, t, bad) {
    rect(3, 2, 82, 39, P.ink);
    rect(4, 3, 80, 37, P.brick);
    rect(6, 5, 76, 24, "#1a1020");
    const eve = d.getMonth() === 11 && d.getDate() === 31 && d.getHours() === 23,
        digits = (s, on) => [...s].forEach((n, i) => digit(n, 14 + i * 14 + (i > 1 ? 6 : 0), 7, on, "#2c1826")),
        dots = c => {
            rect(43, 12, 2, 2, c);
            rect(43, 20, 2, 2, c);
        };
    if (performance.now() - world.gotAt > 15000) middle("NO SIGNAL", 14, (t * 2) & 1 ? P.red : P.brick);
    else if (bad.length && (t / 3) & 1) {
        middle(plain(bad[0].name).toUpperCase(), 8, P.red);
        middle("IS DOWN", 18, P.white);
    } else if (stage.sign) {
        middle(stage.sign[0], 8, (t * 3) & 1 ? P.butter : P.orange);
        middle(stage.sign[1], 18, P.white);
    } else if (eve) {
        digits(String(59 - d.getMinutes()).padStart(2, "0") + String(59 - d.getSeconds()).padStart(2, "0"), P.pink);
        dots(P.pink);
    } else {
        digits(d.toTimeString().slice(0, 5).replace(":", ""), P.butter);
        if (d.getSeconds() & 1 || query.has("now")) dots(P.butter);
    }
    const w = world.data.weather,
        warm = w ? Math.round(w.temp) + "°" : "",
        date = eve
            ? "to " + (d.getFullYear() + 1) + "!"
            : d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }).replace(",", "");
    if (textWidth(date) + textWidth(warm) <= 70) text(date, 8, 31, P.cream);
    else small(date, 8, 32, P.cream);
    text(warm, 81 - textWidth(warm), 31, P.butter);
}

// ---- the pointer visits one tenant after the other, clicks, and a window opens
const BOX = { x: 3, y: 47, w: 86, h: 59 },
    GREY = "#6d6480";
const pointer = { i: 0, at: -0.1, x: 60, y: 90, fx: 60, fy: 90, alarm: 0, window: null };
let order = [],
    turns = 0;
// rooms and the things outside take turns
function tour() {
    const all = Object.values(world.tenants),
        a = all.filter(p => !p.outside),
        b = all.filter(p => p.outside),
        list = [];
    for (let i = 0; i < Math.max(a.length, b.length); i++) list.push(a[i], b[i]);
    return list.filter(Boolean).map(p => p.id);
}
const visitable = p => p && !broken(p) && p.room.card && world.data[p.id] && !(world.data[p.id].closed && !quiet(p.id));
function point(t, f, dt, bad) {
    if (world.still) return;
    const only = query.get("card"),
        special = stage.window;
    if (special !== pointer.window) {
        pointer.window = special;
        pointer.at = -99;
    }
    let age = t - pointer.at;
    if (age > 8.5) {
        Object.assign(pointer, { fx: pointer.x, fy: pointer.y, at: t });
        age = 0;
        if (only) pointer.i = Math.max(0, order.indexOf(only));
        else if (bad.length) pointer.alarm++;
        else if (!special)
            for (let k = 0; k < order.length; k++) {
                pointer.i = (pointer.i + 1) % order.length;
                if (!pointer.i) turns++;
                if (visitable(world.tenants[order[pointer.i]])) break;
            }
    }
    const alarm = !special && !only && bad.length ? bad[pointer.alarm % bad.length] : null,
        p = world.tenants[special ? special.at : alarm ? alarm.at : order[pointer.i]] || (special ? { x: 96, y: 115, w: 40, h: 21 } : null);
    if (!p || (!special && !alarm && !visitable(p))) return;
    const k = clamp(age / 0.9),
        e = k * k * (3 - 2 * k);
    pointer.x = pointer.fx + (p.x + Math.min(p.w - 8, p.w * 0.7) - pointer.fx) * e;
    pointer.y = pointer.fy + (p.y + p.h * 0.55 - pointer.fy) * e;
    if (age > 1)
        for (let i = 0; i < p.w * 2 + p.h * 2; i++) {
            // marching ants
            if ((i + f) % 6 < 3) continue;
            const [a, b] =
                i < p.w
                    ? [i, 0]
                    : i < p.w + p.h
                      ? [p.w - 1, i - p.w]
                      : i < p.w * 2 + p.h
                        ? [p.w * 2 + p.h - 1 - i, p.h - 1]
                        : [0, p.w * 2 + p.h * 2 - 1 - i];
            rect(p.x + a, p.y + b, 1, 1, alarm ? P.red : P.white);
        }
    if (age > 1 && age < 1.35)
        for (let n = 0; n < 4; n++) {
            const q = clamp((age - 1) / 0.35 + n * 0.12 - 0.3),
                z = key => p[key] + (BOX[key] - p[key]) * q;
            frame(z("x"), z("y"), z("w"), z("h"), n & 1 ? P.ink : P.white);
        }
    if (age > 1.3 && age < 8.3) {
        if (alarm) bomb(alarm);
        else if (special) card(special, special.title);
        else
            guarded(p, () => {
                const c = p.room.card(view(p, t, f, dt));
                card(Array.isArray(c) ? { rows: c } : c, c.title || p.name);
            });
    }
    if (age > 0.95 && age < 1.15) frame(pointer.x - 2, pointer.y - 2, 5, 5, P.white);
    sprite(pointer.x, pointer.y, SPRITES.arrow, { k: P.ink, w: P.white });
}
function pane() {
    rect(BOX.x + 2, BOX.y + 2, BOX.w, BOX.h, P.ink);
    rect(BOX.x, BOX.y, BOX.w, BOX.h, P.ink);
    rect(BOX.x + 1, BOX.y + 1, BOX.w - 2, BOX.h - 2, P.white);
}
function rows(y, list) {
    // [label, value]; a value that is too long gets small letters, then it is cut
    for (const [a, b] of list) {
        let name = plain(a).toUpperCase();
        while (smallWidth(name) > 41) name = name.slice(0, -1); // at least 32 pixels stay for the value, enough for "working"
        const free = BOX.w - 13 - smallWidth(name);
        let v = plain(b);
        const [draw, wide] = fit(v, free);
        while (v && wide(v) > free) v = v.slice(0, -1);
        small(name, BOX.x + 5, y + 1, GREY);
        draw(v, BOX.x + BOX.w - 5 - wide(v), y + (draw === small ? 1 : 0), P.ink);
        y += 11;
    }
}
function card(c, title) {
    pane();
    for (let i = 0; i < 5; i++) rect(BOX.x + 3, BOX.y + 2 + i * 2, BOX.w - 6, 1, P.ink);
    title = plain(title);
    const [draw, wide] = fit(title, 70); // up to about 11 letters big, up to 17 small, then it is cut
    while (wide(title) > 70) title = title.slice(0, -1);
    const w = wide(title),
        x = BOX.x + ((BOX.w - w) >> 1);
    rect(BOX.x + 1, BOX.y + 12, BOX.w - 2, 1, P.ink);
    rect(x - 3, BOX.y + 1, w + 6, 11, P.white);
    draw(title, x, BOX.y + (draw === small ? 4 : 3), P.ink);
    if (c.text) {
        // one big sentence, one small one
        const a = wrap(c.text[0], 76, 2, textWidth),
            b = wrap(c.text[1] || "", 76, 4 - a.length, smallWidth);
        a.forEach((l, i) => text(l, BOX.x + 5, BOX.y + 16 + i * 9, P.ink));
        b.forEach((l, i) => small(l, BOX.x + 5, BOX.y + 19 + a.length * 9 + i * 7, GREY));
        if (c.of > 1)
            for (let i = 0; i < Math.min(c.of, 18); i++) rect(BOX.x + 5 + i * 4, BOX.y + BOX.h - 5, 2, 2, i === c.n ? P.red : P.silver);
    } else if (c.bars) {
        // up to 30 bars, the last one is now, and two rows
        const list = c.bars.slice(-30),
            step = Math.min(8.5, 76 / list.length),
            top = Math.max(...list, 1);
        list.forEach((v, i) => {
            const h = Math.round((v / top) * 17);
            rect(
                BOX.x + 5 + i * step,
                BOX.y + 33 - h,
                Math.max(1, Math.floor(step - 0.5)),
                Math.max(1, h),
                i === list.length - 1 ? P.red : P.blue,
            );
        });
        rect(BOX.x + 5, BOX.y + 33, 76, 1, P.ink);
        rows(BOX.y + 37, c.rows.slice(0, 2));
    } else {
        const list = c.rows.slice(0, 4);
        rows(BOX.y + 16 + (4 - list.length) * 4, list);
    }
}
function bomb({ name, since }) {
    pane();
    frame(BOX.x + 3, BOX.y + 3, BOX.w - 6, BOX.h - 6, P.ink);
    sprite(BOX.x + 7, BOX.y + 8, SPRITES.bomb, COLORS);
    small("SORRY, A TENANT", BOX.x + 18, BOX.y + 8, P.ink);
    small("IS NOT HOME.", BOX.x + 18, BOX.y + 15, P.ink);
    const n = wrap(name, 72, 1, smallWidth)[0],
        [draw] = fit(n, 72);
    draw(n, BOX.x + 7, BOX.y + 27, P.red);
    small("GONE SINCE " + hm(since), BOX.x + 7, BOX.y + 38, P.ink);
    small(span((now() - since) / 1000), BOX.x + 7, BOX.y + 46, P.ink);
}

// ---- a plane pulls a banner with whatever is worth knowing: news() of every tenant
function plane(t, f, dt, d) {
    const every = 38,
        n = (t / every) | 0,
        k = (t % every) / 24;
    if (k > 1) return;
    const list = Object.values(world.tenants).flatMap(p => {
        let l = [];
        if (world.data[p.id] && p.room.news && !broken(p))
            guarded(p, () => {
                l = p.room.news(view(p, t, f, dt));
            });
        return l;
    });
    const left = 32 - d.getDate();
    if (d.getMonth() === 11 && left < 7) list.push(left + (left === 1 ? " day" : " days") + " to New Year");
    if (!list.length) return;
    const s = plain(list[n % list.length]).slice(0, 60),
        w = textWidth(s) + 8,
        x = 330 - k * (360 + w),
        y = (5 + Math.sin(t * 1.4) * 1.5) | 0;
    rect(x + 4, y + 1, 9, 4, P.red);
    rect(x + 2, y + 2, 2, 2, P.steel);
    rect(x + 13, y, 3, 3, P.red);
    rect(x + 6, y - 1, 4, 2, P.sky);
    rect(x + 5, y + 4, 6, 1, P.brick);
    rect(x + 1, y + ((t * 12) & 1 ? 0 : 2), 1, 3, P.ink);
    rect(x + 16, y + 2, 5, 1, P.ink);
    rect(x + 21, y - 2, w, 11, P.ink);
    rect(x + 22, y - 1, w - 2, 9, P.cream);
    text(s, x + 25, y, P.brick);
}

// ---- the picture
// One part that breaks must not take the others along
function safely(what, fn) {
    try {
        fn();
    } catch (error) {
        failed(what, error);
    }
}
let last = 0,
    f = 0;
export function draw(ms) {
    const dt = Math.min(0.2, (ms - last) / 1000),
        t = ms / 1000,
        d = new Date(now());
    last = ms;
    f++;
    if (world.dirty) {
        canvas.width = 320; // forgets clips and shifts a broken drawing left behind
        world.dirty = false;
    }
    g.clearRect(0, 0, 320, 180);
    safely("sky", () => heavens(d, t));
    if (world.gotAt < 0) {
        const s = "Mini Tower";
        text(s, 160 - (textWidth(s) >> 1), 80, P.white);
        text("waking up" + ".".repeat((f / 6) % 4), 132, 92, P.butter);
        return;
    }
    crowd(false, f);
    if (before(t, f)) return; // a full-screen show covers the tower
    const out = outdoors(),
        each = part => {
            for (const p of out) if (p.room[part]) guarded(p, () => p.room[part](view(p, t, f, dt)));
        };
    safely("fireworks", () => fireworks(d, t));
    safely("street", () => street(d, t, f));
    safely("roof", () => roof(d, t, f));
    rect(16, 40, 2, 97, P.ink); // the legs of the billboard, behind the van
    rect(70, 40, 2, 97, P.ink);
    each("draw");
    safely("building", () => building(t, f, dt));
    each("front");
    const bad = alarms(),
        calm = !stage.e;
    if (calm) safely("plane", () => plane(t, f, dt, d));
    safely("clock", () => clock(d, t, bad));
    if (calm || stage.window) safely("window", () => point(t, f, dt, bad));
    after(t, f);
    if (bad.length && calm && (t * 2) & 1) {
        frame(0, 0, 320, 180, P.red);
        rect(203, 33, 6, 3, P.red);
        dither(190, 26, 32, 12, P.red, 0.25);
    }
}
function loop(ms) {
    requestAnimationFrame(loop);
    if (ms - last >= 80) draw(ms);
}

// For the Mac app, the demo buttons and the console of the browser
globalThis.tower = {
    play(kind = "order") {
        const show = world.shows[kind];
        if (show) begin({ ...show.demo(), kind }, last / 1000); // always made up: somebody may be filming
    },
    happen,
    sound,
    mood(m) {
        world.mood = m;
    },
    status() {
        // the Mac app writes this into its log
        if (document.hidden && world.gotAt > 0) for (let i = 0; i < 60; i++) draw(last + 100); // behind the lock screen the page stands still
        return `frames ${f}, readings ${Object.keys(world.data).length}, ${document.visibilityState}, show ${stage.e ? stage.e.kind : "none"}, sound ${soundState()}, errors ${world.errors.length}`;
    },
};

export async function start() {
    await open();
    poll();
    requestAnimationFrame(loop);
}
if (canvas.dataset?.start != null) start();
