// Mini Tower: collects readings from the tenants and serves the picture. No packages, only this computer can reach it.
//   GET  /state           the newest reading of every tenant, and the last events
//   GET  /layout.json     who lives where (the file of the same name is for the demo)
//   POST /push/<tenant>   a reading from outside:  curl --json '{"now":7}' http://127.0.0.1:8484/push/visitors
//   POST /event           something happened:      curl --json '{"kind":"order","no":"#1024","cents":4990}' http://127.0.0.1:8484/event
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { check, get, hide, readSecrets, sh } from "./lib/checks.js";
import { Misfit, Wrong, fit, tidy } from "./lib/reading.js";

const ROOT = import.meta.dirname,
    PORT = +process.env.PORT || 8484,
    DATA = process.env.TOWER_DATA || path.join(ROOT, "data"),
    CONFIG = process.env.TOWER_CONFIG || path.join(ROOT, "config.json"),
    DEMO = process.argv.includes("--demo"); // made-up numbers: nothing is collected, nothing is saved, nothing real is shown
const inside = (...p) => path.join(ROOT, ...p);
function readJson(file, other) {
    try {
        return JSON.parse(fs.readFileSync(file, "utf8"));
    } catch (e) {
        if (e.code === "ENOENT" && other !== undefined) return other;
        throw new Error(`${path.basename(file)}: ${e.message}`);
    }
}
const log = text => console.error(hide(text));

if (!DEMO && !fs.existsSync(CONFIG)) {
    fs.copyFileSync(inside("config.example.json"), CONFIG);
    console.log("Wrote " + CONFIG + ", change it to make the tower yours.");
}
const config = readJson(DEMO ? inside("layout.json") : CONFIG);
const outside = config.outside || [],
    tenants = [...new Set([...(config.floors || []).flat(2), ...outside])];
const shows = fs
    .readdirSync(inside("shows"))
    .filter(f => f.endsWith(".js"))
    .map(f => f.slice(0, -3));

// ---- what is kept over a restart
const FILE = path.join(DATA, "memory.json");
let saved = DEMO ? { events: [], memory: {} } : { events: [], memory: {}, ...readJson(FILE, {}) };
let written = "";
// Everything that is kept changes in one step: first the whole new state goes to the disk, then it counts. When that does not work, nothing has happened.
function commit(events, id, memory) {
    const next = { events: [...saved.events], memory: { ...saved.memory } };
    for (const { kind, ...more } of events) {
        if (!shows.includes(kind)) throw new Wrong(`no show "${String(kind).slice(0, 40)}", there are: ${shows.join(", ")}`);
        next.events.push({ ...tidy(more), kind, at: Math.max(Date.now(), (next.events.at(-1)?.at || 0) + 1) });
    }
    next.events = next.events.slice(-30);
    if (id) next.memory[id] = memory;
    const s = JSON.stringify(next);
    if (!DEMO && s !== written) {
        fs.mkdirSync(DATA, { recursive: true });
        fs.writeFileSync(FILE + ".new", s, { mode: 0o600 });
        fs.renameSync(FILE + ".new", FILE); // never half a file
        written = s;
    }
    saved = JSON.parse(s); // exactly what a restart would find
}

// ---- readings
const data = {}, // id -> the newest reading
    seen = {}, // id -> when it came
    until = {}, // id -> how long it counts
    homes = Object.create(null), // id -> { module, shape, options, queue }
    told = {};
const isDay = () => {
    const h = new Date().getHours(),
        { from = 8, to = 22 } = config.day || {};
    return h >= from && h < to;
};
const byDay = v => (v && typeof v === "object" ? v[isDay() ? "day" : "night"] : v); // 120 or { "day": 120, "night": 600 }
const every = ({ module, options }) => byDay(options.every) || module.every || 60;

// One round for one tenant: get the reading, check it, let receive() look at it. Only when all of that worked and is saved, the reading, the memory
// and the events count, all together. Rounds of the same tenant wait for each other.
function round(id, reading) {
    const home = homes[id];
    const work = async () => {
        const memory = structuredClone(Object.hasOwn(saved.memory, id) ? saved.memory[id] : {}),
            events = [],
            pushed = reading !== undefined,
            { module, shape, options } = home;
        const tools = { options, memory, previous: structuredClone(data[id]), pushed, now: Date.now(), get, sh, check };
        tools.event = (kind, more = {}) => events.push({ ...more, kind });
        let r = pushed ? reading : await module.collect(tools);
        if (r === null || r === undefined) return;
        if (!(pushed && module.raw)) r = fit(r, shape);
        if (module.receive) {
            r = await module.receive(r, tools);
            if (r === null || r === undefined) return;
            r = fit(r, shape);
        }
        const now = Date.now(),
            seconds = options.fresh || module.fresh || (module.collect ? every(home) * 3 + 30 : 900);
        commit(events, id, memory);
        data[id] = r;
        seen[id] = now;
        until[id] = now + seconds * 1000;
    };
    return (home.queue = (home.queue || Promise.resolve()).catch(() => {}).then(work));
}

async function moveIn(id) {
    if (!/^[a-z][a-z0-9-]*$/.test(id) || !fs.existsSync(inside("tenants", id, "room.js")))
        return log(`config.json: there is no tenant "${id}" in tenants/`);
    const file = inside("tenants", id, "collect.js"),
        home = { options: config.tenants?.[id] || {}, module: {}, shape: null };
    try {
        home.shape = readJson(inside("tenants", id, "reading.json"));
        if (fs.existsSync(file)) home.module = await import(`./tenants/${id}/collect.js`);
    } catch (e) {
        return log(`${id} cannot move in: ${e.message}`);
    }
    homes[id] = home;
    if (!home.module.collect) return;
    const again = async () => {
        let problem = "";
        try {
            await round(id);
        } catch (e) {
            problem = hide(e.message || e);
        }
        if (problem !== (told[id] || "")) log(`${id}: ${problem || "works again"}`);
        told[id] = problem;
        setTimeout(again, every(home) * 1000);
    };
    again();
}
if (!DEMO) {
    readSecrets(inside(".env"));
    for (const id of tenants) await moveIn(id);
}

const layout = () => ({
    name: config.name,
    demo: DEMO,
    floors: config.floors,
    outside,
    shows,
    quiet: config.quiet || [],
    money: config.money,
    names: DEMO
        ? config.names
        : Object.fromEntries(
              Object.entries(config.tenants || {})
                  .filter(([, o]) => o.name)
                  .map(([id, o]) => [id, o.name]),
          ),
}); // nothing else of the config ever reaches the browser
function state() {
    const now = Date.now(),
        known = Object.keys(data).filter(id => now < until[id]); // what is too old is not known any more
    return {
        t: now,
        data: Object.fromEntries(known.map(id => [id, data[id]])),
        seen,
        events: saved.events,
        volume: byDay(config.volume) ?? 40,
    };
}

// ---- the web server
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".png": "image/png", ".gif": "image/gif" };
const PUBLIC = /^\/(index\.html|engine\/[\w-]+\.js|shows\/[\w-]+\.js|tenants\/[\w-]+\/room\.js|docs\/[\w-]+\.(png|gif))$/; // never config.json, .env, data/ or collect.js
const LONGEST = 262144;
const HEADERS = {
    "cache-control": "no-store",
    "x-content-type-options": "nosniff",
    "cross-origin-resource-policy": "same-origin",
    "content-security-policy": "default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'",
};
function body(req) {
    return new Promise((resolve, reject) => {
        const parts = [];
        let size = 0;
        req.on("data", d => {
            size += d.length;
            if (size <= LONGEST) parts.push(d); // the rest is read and dropped, so the answer still arrives
        });
        req.on("end", () => {
            if (size > LONGEST) return reject(Object.assign(new Wrong("too long, 256 KB is the most"), { status: 413 }));
            try {
                resolve(JSON.parse(Buffer.concat(parts).toString("utf8")));
            } catch {
                reject(new Wrong("the body is not JSON"));
            }
        });
        req.on("error", reject);
    });
}

const own = [`127.0.0.1:${PORT}`, `localhost:${PORT}`];
// Other websites in your browser must not read or feed the tower: only our own address counts, and a post has to be JSON
function stranger({ headers: h }) {
    return (
        !own.includes(h.host) ||
        (h.origin && !own.includes(h.origin.replace("http://", ""))) ||
        (h["sec-fetch-site"] === "cross-site" && h["sec-fetch-mode"] !== "navigate")
    );
}
async function post(req, url) {
    if (DEMO) throw Object.assign(new Wrong("this is the demo, it takes nothing. Start the tower with: npm start"), { status: 409 });
    if (!/^application\/json/.test(req.headers["content-type"] || ""))
        throw Object.assign(new Wrong("content-type must be application/json"), { status: 415 });
    const json = await body(req);
    if (!json || typeof json !== "object" || Array.isArray(json)) throw new Wrong("a JSON object, please");
    if (url === "/event") {
        return commit([json]);
    }
    const [, id] = /^\/push\/([a-z0-9-]+)$/.exec(url) || [];
    if (!id) throw Object.assign(new Wrong("post to /push/<tenant> or /event"), { status: 404 });
    if (!homes[id])
        throw Object.assign(new Wrong(`"${id}" does not live here. Living here: ${Object.keys(homes).join(", ")}`), { status: 404 });
    try {
        await round(id, json);
    } catch (e) {
        throw e instanceof Misfit ? new Wrong(`${e.message}. See tenants/${id}/reading.json`) : e;
    }
}

const server = http.createServer(async (req, res) => {
    const send = (code, text = "", type = "text/plain") => {
        res.writeHead(code, { ...HEADERS, "content-type": type + (/image/.test(type) ? "" : "; charset=utf-8") });
        res.end(text);
    };
    try {
        if (stranger(req)) return send(403, "only from this computer");
        const url = req.url.split("?")[0];
        if (req.method === "POST") {
            await post(req, url);
            return send(204);
        }
        if (req.method !== "GET") return send(405);
        if (url === "/state") return send(200, JSON.stringify(state()), "application/json");
        if (url === "/layout.json") return send(200, JSON.stringify(layout()), "application/json");
        const file = url === "/" ? "/index.html" : url;
        if (!PUBLIC.test(file) || !fs.existsSync(inside(file))) return send(404, "not here");
        send(200, await fs.promises.readFile(inside(file)), TYPES[path.extname(file)]);
    } catch (e) {
        if (!(e instanceof Wrong)) log(`${req.method}: ${e.stack || e}`);
        send(
            e instanceof Wrong ? e.status || 400 : 500,
            e instanceof Wrong ? e.message : "something went wrong, the log of the server says what",
        );
    }
});
server.on("error", e => {
    console.error(e.code === "EADDRINUSE" ? `Port ${PORT} is taken. Is a tower running already? Another port: PORT=8500` : e.message);
    process.exit(1);
});
server.listen(PORT, "127.0.0.1", () => console.log(`${config.name || "Mini Tower"}${DEMO ? " (demo)" : ""}: http://127.0.0.1:${PORT}`));
for (const s of ["SIGTERM", "SIGINT"]) process.on(s, () => process.exit(0));
