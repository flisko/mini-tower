// npm test: every tenant and show draws without an error, the server answers only its own computer, new orders are noticed once. Takes about 20 seconds.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import test, { after } from "node:test";
import { pathToFileURL } from "node:url";
import { ROOT, openTower } from "./canvas.js";

const list = (dir, end = "") => fs.readdirSync(path.join(ROOT, dir)).filter(f => f.endsWith(end) && !f.startsWith(".")),
    read = f => fs.readFileSync(path.join(ROOT, f), "utf8"),
    load = f => import(pathToFileURL(path.join(ROOT, f)).href);
const wait = setTimeout,
    log = console.error,
    tenants = list("tenants"),
    shows = list("shows", ".js").map(f => f.slice(0, -3)),
    sleep = ms => new Promise(done => wait(done, ms));

// ---- the server first, before the made-up browser takes over fetch and the clock
const somebody = http.createServer().listen(0, "127.0.0.1");
await new Promise(done => somebody.on("listening", done));
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "mini-tower-")),
    port = 20000 + Math.floor(Math.random() * 20000),
    config = JSON.parse(read("config.example.json"));
config.tenants.stars.repo = "";
config.tenants.watch = { sites: {}, services: { Somebody: "port:" + somebody.address().port, Nobody: "port:1" } };
config.tenants.secret = { key: "do-not-show" };
fs.writeFileSync(path.join(dir, "config.json"), JSON.stringify(config));
const server = spawn(process.execPath, [path.join(ROOT, "server.js")], {
    env: { ...process.env, PORT: port, TOWER_CONFIG: path.join(dir, "config.json"), TOWER_DATA: path.join(dir, "data") },
    stdio: ["ignore", "pipe", "pipe"],
});
let said = "";
server.stdout.on("data", d => (said += d));
server.stderr.on("data", d => (said += d));
after(() => {
    server.kill();
    somebody.close();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
});
const ask = (url, { method = "GET", headers = {}, body } = {}) =>
    new Promise((done, bad) => {
        const q = http.request({ host: "127.0.0.1", port, path: url, method, headers }, r => {
            let s = "";
            r.on("data", d => (s += d)).on("end", () => done({ status: r.statusCode, text: s }));
        });
        q.on("error", bad);
        q.end(body);
    });
const post = (url, json, headers = {}) =>
    ask(url, {
        method: "POST",
        headers: { "content-type": "application/json", ...headers },
        body: typeof json === "string" ? json : JSON.stringify(json),
    });
const state = async () => JSON.parse((await ask("/state")).text);

test("the server", async t => {
    for (let i = 0; i < 100 && !said.includes("http://"); i++) await sleep(100);
    assert.match(said, /http:\/\//, said);
    await t.test("reads this computer", async () => {
        let s;
        for (let i = 0; i < 80; i++) {
            s = await state();
            if (s.data.engines && s.data.tank && s.data.disk && s.data.metro && s.data.watch) break;
            await sleep(150);
        }
        const { engines, tank, disk, metro, watch } = s.data;
        assert.ok(engines.cores.length > 0 && engines.total >= 0 && engines.total <= 1, "engines " + JSON.stringify(engines));
        assert.ok(tank.used > 1e8 && tank.used < tank.total, "tank " + JSON.stringify(tank));
        assert.ok(disk.used > 0 && disk.used <= disk.total, "disk " + JSON.stringify(disk));
        assert.ok(metro.down >= 0 && metro.up >= 0);
        assert.deepEqual(
            watch.services.map(x => x.ok),
            [true, false],
        );
        assert.equal(s.data.sales, undefined, "what nobody sent is not known");
    });
    await t.test("takes readings and starts shows for what is new, once", async () => {
        const now = Date.now(),
            order = (no, paid) => ({ no, paid, cents: 1000 });
        assert.equal((await post("/push/orders", { open: [order("#1", now - 9000)] })).status, 204);
        assert.equal((await state()).events.length, 0, "the first look is no news");
        await post("/push/orders", { open: [order("#1", now - 9000), order("#2", now)] });
        await post("/push/orders", { open: [order("#1", now - 9000)] });
        await post("/push/orders", { open: [order("#1", now - 9000), order("#2", now)] });
        await post("/push/printers", {
            printers: [
                { id: "A", state: "printing", percent: 40 },
                { id: "B", state: "printing" },
            ],
        });
        await post("/push/printers", {
            printers: [
                { id: "A", state: "failed" },
                { id: "B", state: "finished" },
            ],
        });
        await post("/push/van", { ready: 3 });
        await post("/push/van", { ready: 1 });
        await post("/event", { kind: "live", name: "Shop" });
        assert.deepEqual(
            (await state()).events.map(e => e.kind + (e.no || e.what || e.parcels || e.name)),
            ["order#2", "failedA", "doneB", "shipped2", "liveShop"],
        );
    });
    await t.test("follows Claude Code hooks and forgets what was said", async () => {
        const hook = (hook_event_name, session_id = "s1") =>
                post("/push/agents", { hook_event_name, session_id, cwd: "/home/me/webshop", prompt: "a secret plan" }),
            agents = async () => (await state()).data.agents.agents;
        await hook("UserPromptSubmit");
        await hook("UserPromptSubmit", "s2");
        await hook("Notification", "s2");
        assert.deepEqual(await agents(), [
            { name: "webshop", state: "working" },
            { name: "webshop", state: "waiting" },
        ]);
        await hook("Stop");
        await hook("SessionEnd", "s2");
        assert.deepEqual(await agents(), []);
        assert.ok(!fs.readFileSync(path.join(dir, "data", "memory.json"), "utf8").includes("secret plan"));
    });
    await t.test("keeps its secrets and answers nobody else", async () => {
        for (const url of [
            "/config.json",
            "/.env",
            "/data/memory.json",
            "/tenants/stars/collect.js",
            "/engine/../server.js",
            "/engine/%2e%2e/server.js",
            "/server.js",
            "/lib/checks.js",
        ])
            assert.equal((await ask(url)).status, 404, url);
        for (const url of ["/", "/layout.json", "/state", "/engine/tower.js", "/tenants/stars/room.js", "/shows/star.js"]) {
            const r = await ask(url);
            assert.equal(r.status, 200, url);
            assert.ok(!r.text.includes("do-not-show"), url);
        }
        assert.equal((await ask("/state", { headers: { host: "evil.example:" + port } })).status, 403);
        assert.equal((await post("/event", { kind: "live" }, { origin: "https://evil.example" })).status, 403);
        assert.equal(
            (await ask("/event", { method: "POST", headers: { "content-type": "text/plain" }, body: '{"kind":"live"}' })).status,
            415,
        );
        assert.equal((await post("/push/orders", "{oh")).status, 400);
        assert.match((await post("/push/orders", { a: 1 })).text, /orders\/reading\.json/);
        assert.match((await post("/push/nobody", {})).text, /Living here/);
        assert.match((await post("/event", { kind: "x" })).text, /there are/);
    });
});

test("the server survives nonsense", async t => {
    await t.test("addresses", async () => {
        for (const url of ["//", "//x", "/%", "/%zz", "/?a", "/state?x=1"]) assert.ok((await ask(url)).status < 500, url);
        assert.equal((await ask("/state")).status, 200, "still there");
        assert.equal((await ask("/state", { headers: { "sec-fetch-site": "cross-site", "sec-fetch-mode": "no-cors" } })).status, 403);
    });
    await t.test("readings", async () => {
        const bad = async (id, json, why) => {
            const a = await post("/push/" + id, json);
            assert.equal(a.status, 400, id + " " + JSON.stringify(json));
            assert.match(a.text, why);
        };
        await bad("visitors", { now: "7" }, /"now" should be a number/);
        await bad("visitors", { now: 7, alarms: {} }, /"alarms" should be a list/);
        await bad("visitors", [1], /object/);
        await bad("orders", { open: [{ no: "#9", paid: Math.floor(Date.now() / 1000) }] }, /looks like seconds/);
        await bad("orders", { open: Array.from({ length: 501 }, () => ({ no: "1", paid: Date.now() })) }, /too long/);
        await bad("sales", { months: [], days: [] }, /this month/);
        await bad("agents", { agents: [null, {}] }, /agents\[0\]/);
        await bad("todo", { list: [{ title: "x".repeat(201) }] }, /too long/);
        assert.equal((await post("/push/constructor", {})).status, 404);
        assert.equal((await post("/push/visitors", JSON.stringify({ now: 1, x: "y".repeat(300000) }))).status, 413);
        assert.equal((await post("/push/visitors", { now: 7, note: "private" })).status, 204);
        const { data } = await state();
        assert.deepEqual(data.visitors, { now: 7 }, "unknown fields are dropped");
    });
    await t.test("what cannot be saved has not happened", async () => {
        await post("/push/van", { ready: 9 });
        const block = path.join(dir, "data", "memory.json.new"),
            before = await state();
        fs.mkdirSync(block);
        assert.equal((await post("/push/van", { ready: 2 })).status, 500);
        assert.equal((await post("/event", { kind: "live" })).status, 500);
        const now = await state();
        assert.deepEqual([now.data.van, now.events], [before.data.van, before.events]);
        fs.rmdirSync(block);
        assert.equal((await post("/push/van", { ready: 2 })).status, 204);
        const { data, events } = await state();
        assert.deepEqual(
            [data.van.ready, events.at(-1).kind, events.at(-1).parcels, events.length],
            [2, "shipped", 7, before.events.length + 1],
        );
    });
    await t.test("events carry only short, flat things", async () => {
        await post("/event", { kind: "live", name: "x".repeat(500), deep: { a: 1 }, facts: ["a", { b: 1 }, "c"] });
        const e = (await state()).events.at(-1);
        assert.equal(e.name.length, 100);
        assert.equal(e.deep, undefined);
        assert.deepEqual(e.facts, ["a", "c"]);
    });
});

test("the demo shows nothing real and takes nothing", async () => {
    const p = port + 1,
        demo = spawn(process.execPath, [path.join(ROOT, "server.js"), "--demo"], {
            env: { ...process.env, PORT: p, TOWER_DATA: path.join(dir, "data") },
            stdio: ["ignore", "pipe", "inherit"],
        });
    try {
        await new Promise(done => demo.stdout.once("data", done));
        const s = await (await fetch(`http://127.0.0.1:${p}/state`)).json(),
            l = await (await fetch(`http://127.0.0.1:${p}/layout.json`)).json();
        assert.deepEqual([s.events, s.data], [[], {}], "the real orders of the test before are on this disk");
        assert.equal(l.demo, true);
        assert.equal(
            (
                await fetch(`http://127.0.0.1:${p}/event`, {
                    method: "POST",
                    headers: { "content-type": "application/json" },
                    body: '{"kind":"live"}',
                })
            ).status,
            409,
        );
    } finally {
        demo.kill();
    }
});

test("secrets stay in the process and out of the log", async () => {
    const { hide, readSecrets, sh } = await load("lib/checks.js"),
        file = path.join(dir, ".env");
    process.env.TOWER_TEST_OUTSIDE = "from-outside";
    fs.writeFileSync(file, "TOWER_TEST_SECRET=abc-very-secret\nTOWER_TEST_OUTSIDE=from-the-file\nTOWER_TEST_SHORT=x9z\n");
    readSecrets(file);
    assert.equal(hide("from-outside from-the-file x9z"), "*** *** ***");
    assert.equal((await sh(process.execPath, ["-e", "console.log(process.env.TOWER_TEST_OUTSIDE || 'nothing')"])).out.trim(), "nothing");
    assert.equal(process.env.TOWER_TEST_SECRET, "abc-very-secret");
    assert.equal(hide("answer: abc-very-secret!"), "answer: ***!");
    const print = ["-e", "console.log(process.env.TOWER_TEST_SECRET || 'nothing')"];
    assert.equal((await sh(process.execPath, print)).out.trim(), "nothing");
    assert.equal((await sh(process.execPath, print, { env: { TOWER_TEST_SECRET: "given" } })).out.trim(), "given");
});

// receive() of a tenant without a server: gives the events it starts
const receiver = async id => {
    const { receive } = await load(`tenants/${id}/collect.js`),
        memory = {};
    return (reading, now = Date.now(), more = {}) => {
        const events = [];
        const result = receive(reading, { memory, now, event: (kind, e) => events.push({ kind, ...e }), ...more });
        return { result, events };
    };
};

test("orders: two paid in the same second, one from the future", async () => {
    const look = await receiver("orders"),
        t = Date.now(),
        o = (no, paid) => ({ no, paid });
    assert.equal(look({ open: [] }).events.length, 0);
    assert.deepEqual(
        look({ open: [o("#1", t), o("#2", t)] }).events.map(e => e.no),
        ["#1", "#2"],
    );
    assert.equal(look({ open: [o("#1", t), o("#2", t), o("#9", t + 9e9)] }).events.length, 0);
    assert.deepEqual(
        look({ open: [o("#3", t + 1000)] }, t + 2000).events.map(e => e.no),
        ["#3"],
    );
    assert.deepEqual(
        look({ open: [o("#4", t + 1800e3)] }, t + 3000).events.map(e => e.no),
        ["#4"],
        "the clock of the shop is ahead",
    );
    assert.deepEqual(
        look({ open: [o("#4", t + 1800e3), o("#5", t + 4000)] }, t + 5000).events.map(e => e.no),
        ["#5"],
        "and does not hide the next one",
    );
    assert.equal(look({ open: [o("#1", t), o("#4", t + 1800e3), o("#5", t + 4000)] }, t + 9000e3).events.length, 0, "nobody plays twice");
});

test("printers: a restart in between, a day in between, offline in between", async () => {
    const look = await receiver("printers"),
        p = (state, more) => ({ printers: [{ id: "A", state, ...more }] }),
        t = Date.now();
    look(p("printing", { percent: 80, job: "Vase" }), t);
    look(p("offline"), t + 1000);
    assert.deepEqual(look(p("finished"), t + 2000).events, [{ kind: "done", what: "A", text: "Vase", room: "printers" }]);
    look(p("printing"), t + 3000);
    assert.equal(look(p("finished"), t + 3000 + 2 * 864e5).events.length, 0);
});

test("deploy: passed needs a success, and says so once", async () => {
    const { verdict } = await load("tenants/deploy/collect.js"),
        run = (conclusion, status = "completed") => ({ conclusion, status }),
        none = { state: "pending", statuses: [] };
    assert.equal(verdict([], none), "unknown");
    assert.equal(verdict([run("cancelled")], none), "unknown");
    assert.equal(verdict([run("action_required")], none), "unknown");
    assert.equal(verdict([run("success"), run("skipped")], none), "passed");
    assert.equal(verdict([run("success"), run(null, "in_progress")], none), "building");
    assert.equal(verdict([run("success"), run("failure")], none), "failed");
    assert.equal(verdict([], { state: "success", statuses: [1] }), "passed");
    const look = await receiver("deploy"),
        r = (id, sha, state) => ({ name: "site", id, sha, state }),
        kinds = (...repos) => look({ repos }).events.length;
    assert.equal(kinds(r("a/site", "1", "building"), r("b/site", "7", "passed")), 0);
    assert.equal(kinds(r("a/site", "1", "passed"), r("b/site", "7", "passed")), 1, "the first build it saw from the start");
    assert.equal(kinds(r("a/site", "1", "passed"), r("b/site", "7", "passed")), 0, "two repositories with the same name do not mix");
});

test("deploy: more checks than fit on one page", async () => {
    const { look } = await load("tenants/deploy/collect.js"),
        run = conclusion => ({ status: "completed", conclusion, completed_at: "2026-01-01T00:00:00Z" });
    const ask = async (total, last) =>
        (
            await look("a/b", async url => {
                if (url.includes("check-runs"))
                    return {
                        total_count: total,
                        check_runs: url.endsWith("&page=1") ? Array(100).fill(run("success")) : url.endsWith("page=2") ? [run(last)] : [],
                    };
                return url.endsWith("/status")
                    ? { state: "pending", statuses: [] }
                    : { sha: "1", commit: { committer: { date: "2026-01-01T00:00:00Z" } } };
            })
        ).state;
    assert.equal(await ask(101, "success"), "passed");
    assert.equal(await ask(101, "failure"), "failed");
    assert.equal(await ask(300, "success"), "unknown", "GitHub did not give all of them");
});

test("help desk: what the bot said gets old, whether it runs does not", async () => {
    const { collect, receive } = await load("tenants/helpdesk/collect.js"),
        memory = {},
        options = { check: "x" };
    let up = true,
        previous;
    const round = async now => (previous = await collect({ options, previous, memory, now, check: async () => up }));
    await round(1000);
    previous = receive({ busy: true, pages: 9 }, { memory, previous, pushed: true, now: 2000 });
    assert.deepEqual([(await round(3000)).busy, previous.pages, previous.since], [true, 9, 1000]);
    assert.deepEqual([(await round(200000)).busy, previous.pages], [false, 9]);
    up = false;
    await round(210000);
    assert.equal((await round(240000)).closed, 210000);
});

test("agents: a whole list replaces what the hooks told", async () => {
    const look = await receiver("agents"),
        push = r => look(r, Date.now(), { pushed: true }).result.agents;
    assert.equal(push({ agent: "docs", state: "working" }).length, 1);
    assert.deepEqual(push({ agents: [] }), []);
    assert.throws(() => push({ agent: 5, state: "working" }), /"agent"/);
    assert.throws(() => push({ agent: "docs", state: "sleeping" }), /working, waiting, gone/);
    assert.deepEqual(
        push({
            agents: [
                { name: "a", state: "working" },
                { name: "b", state: "gone" },
            ],
        }),
        [{ name: "a", state: "working" }],
    );
    assert.deepEqual(push({ agents: [] }), []);
    assert.deepEqual(push({ hook_event_name: "UserPromptSubmit" }), []);
});

test("a tunnel or a lighthouse that is gone raises the alarm after twenty seconds", async () => {
    const { alive } = await load("lib/checks.js");
    let a = alive(true, undefined, 1000, "Game");
    assert.deepEqual(a, { up: true, since: 1000, alarms: [] });
    a = alive(false, a, 5000, "Game");
    assert.deepEqual(a.alarms, []);
    a = alive(false, a, 26000, "Game");
    assert.deepEqual(a.alarms, [{ name: "Game", since: 5000 }]);
    assert.equal(alive(true, a, 30000, "Game").since, 30000);
});

test("notices a new star, and only a new one", async () => {
    const { receive } = await load("tenants/stars/collect.js"),
        memory = {},
        events = [],
        look = stars => receive({ stars, repo: "a/b" }, { memory, now: Date.now(), event: (k, e) => events.push(e.added) });
    look(10);
    look(12);
    look(11);
    look(12);
    assert.equal(look(15).today, 5);
    assert.deepEqual(events, [2, 3]);
    const again = await receiver("stars"),
        night = new Date(2026, 5, 1, 23, 59).getTime();
    again({ stars: 20 }, night);
    assert.equal(again({ stars: 21 }, night + 120000).result.today, 1, "a star right after midnight counts for the new day");
});

test("the night watch", async t => {
    const { collect } = await load("tenants/watch/collect.js");
    const watch = names => {
        const up = Object.fromEntries(names.map(n => [n, true])),
            memory = {};
        let previous,
            now = 1.8e12;
        return {
            up,
            last: () => previous,
            async round() {
                now += 60000;
                previous = await collect({
                    options: { sites: Object.fromEntries(names.map(n => [n, n])), minutes: 5 },
                    previous,
                    memory,
                    now,
                    check: async n => up[n],
                });
                return previous.alarms.map(a => a.name).join();
            },
        };
    };
    await t.test("three misses in a row, and quiet again when it is back", async () => {
        const w = watch(["a", "b", "c"]),
            seen = [];
        await w.round();
        w.up.a = false;
        for (let i = 0; i < 9; i++) seen.push(await w.round());
        assert.equal(seen.filter(Boolean).length, 3, seen.join("|"));
        assert.equal(seen.at(-1), "a");
        w.up.b = false; // now the second one goes too, c still answers
        for (let i = 0; i < 9; i++) seen.push(await w.round());
        assert.equal(seen.at(-1), "a,b");
        w.up.a = w.up.b = true;
        for (let i = 0; i < 2; i++) seen.push(await w.round());
        assert.equal(seen.at(-1), "");
    });
    await t.test("nobody answers: not known, then an alarm for all of them", async () => {
        const w = watch(["a", "b"]);
        await w.round();
        w.up.a = w.up.b = false;
        const seen = [];
        for (let i = 0; i < 9; i++) seen.push(await w.round());
        assert.deepEqual(
            w.last().sites.map(s => s.ok),
            [undefined, undefined],
        );
        assert.equal(seen.at(-1), "Every site");
        assert.ok(!seen.join().includes("a,"), "no single one gets the blame");
        w.up.a = w.up.b = true;
        assert.equal(await w.round(), "");
    });
    await t.test("a single website gets the blame itself", async () => {
        const w = watch(["a"]);
        await w.round();
        w.up.a = false;
        for (let i = 0; i < 8; i++) await w.round();
        assert.equal(await w.round(), "a");
    });
});

test("the layout names only tenants and shows that exist", () => {
    for (const file of ["layout.json", "config.example.json"]) {
        const l = JSON.parse(read(file)),
            all = [...l.floors.flat(2), ...l.outside];
        assert.equal(new Set(all).size, all.length, file + ": somebody lives here twice");
        assert.equal(l.floors.length, 4);
        for (const id of all) assert.ok(tenants.includes(id), `${file}: ${id}`);
    }
    for (const kind of JSON.parse(read("layout.json")).shows) assert.ok(shows.includes(kind), "layout.json: " + kind);
});

test("the picture", async t => {
    const layout = { ...JSON.parse(read("layout.json")), shows },
        tower = await openTower({ layout, query: "every=9999" }),
        { world } = tower;
    console.error = () => {};
    const clean = what => {
        assert.deepEqual(world.errors.splice(0), [], what);
    };
    await tower.frames(2);
    clean("start");
    for (const id of tenants)
        await t.test("tenant " + id, async () => {
            const text = read(`tenants/${id}/room.js`),
                room = (await load(`tenants/${id}/room.js`)).default;
            assert.ok(room.name && room.demo, "needs name and demo()");
            assert.ok(room.outside || /^(half|full)$/.test(room.size), 'needs size: "half" or "full", or outside');
            assert.match(text, /^\/\/ .+/, "starts with a comment that says what it shows");
            assert.match(text, /Reading:/, "the comment shows the reading");
            const { fit } = await load("lib/reading.js"),
                shape = JSON.parse(read(`tenants/${id}/reading.json`));
            const sky = world.sky,
                p = world.tenants[id] || {
                    id,
                    x: 96,
                    y: 46,
                    w: room.size === "half" ? 50 : 101,
                    h: 21,
                    ...room.outside,
                    room,
                    name: room.name,
                    label: room.label || room.name.toUpperCase(),
                }; // spare tenants get an empty floor
            for (const mood of ["calm", "busy", "down"])
                for (const night of [false, true])
                    for (let i = 0; i < 40; i++) {
                        const view = {
                            r: p,
                            data: room.demo({ now: Date.now(), t: i, mood, query: new URLSearchParams() }),
                            t: i * 0.7,
                            f: i * 9,
                            dt: 0.08,
                            now: Date.now(),
                            night,
                            sky,
                            stage: { ...world.stage },
                            name: p.name,
                            label: p.label,
                            turn: i,
                        };
                        room.draw?.(view);
                        room.front?.(view);
                        assert.deepEqual(
                            fit(view.data, shape),
                            JSON.parse(JSON.stringify(view.data)),
                            "demo() gives what reading.json says",
                        );
                        if (room.card) {
                            const c = room.card(view),
                                rows = Array.isArray(c) ? c : c.rows;
                            assert.ok(c.text?.length || rows?.length, "card() gives rows or text");
                            for (const r of rows || [])
                                assert.ok(r.length === 2 && r.every(v => v != null && !/undefined|NaN/.test(v)), JSON.stringify(rows));
                        }
                        for (const s of room.news?.(view) || []) assert.ok(typeof s === "string" && s, "news() gives sentences");
                    }
        });
    await t.test("nobody has moved in yet", async () => {
        world.layout.demo = false;
        await tower.frames(1);
        world.data = {};
        await tower.frames(9);
        clean("empty tower");
        world.layout.demo = true;
        await tower.frames(2);
    });
    for (const kind of shows)
        await t.test("show " + kind, async () => {
            globalThis.tower.play(kind);
            await tower.frames(0.2);
            assert.equal(world.stage.e?.kind, kind);
            await tower.frames(world.shows[kind].length + 1);
            assert.equal(world.stage.e, null, "it ends");
            clean(kind);
        });
    await t.test("long names and strange signs", async () => {
        const long = "documentation-project-with-a-very-long-name-\u732b-\u{1f600}";
        world.layout.demo = false;
        world.data = {
            agents: { agents: [{ name: long, state: "working" }] },
            deploy: { repos: [{ name: long, state: "failed", at: 1 }] },
            orders: { open: [{ no: long, paid: 1 }] },
            watch: { sites: [{ name: long, ok: false, misses: 9 }], services: [], alarms: [] },
            printers: { printers: [{ id: long, state: "failed" }] },
            weather: { temp: -12, code: 95 },
        };
        world.gotAt = 1e12; // the page thinks it just heard from the server
        await tower.frames(60); // long enough for the pointer to open every window
        clean("long names");
        world.data.watch.alarms = [{ name: long, since: 1 }];
        await tower.frames(12);
        clean("a long name in an alarm");
        world.gotAt = 0;
        world.layout.demo = true;
        await tower.frames(2);
        for (const no of [1024, long, "", undefined, "#\u732b"]) {
            const { demo } = world.shows.order;
            world.shows.order.demo = () => ({ ...demo(), no });
            globalThis.tower.play("order");
            await tower.frames(33);
            world.shows.order.demo = demo;
            clean("order " + no);
        }
    });
    await t.test("a server that went away leaves dashes, not zeros", async () => {
        const said = [],
            { room } = world.tenants.engines;
        world.data = {};
        const { text } = await load("engine/kit.js");
        assert.ok(text && room);
        const shot = () => Buffer.from(tower.context.rgb).toString("base64");
        world.layout.demo = false;
        world.data = {};
        await tower.frames(0.2);
        const none = shot();
        world.data = { engines: { cores: [0], total: 0, uptime: 1 }, tank: { used: 0, total: 1 }, metro: { down: 0, up: 0 } };
        await tower.frames(0.2);
        assert.notEqual(none, shot(), said.join());
        clean("no readings");
        world.layout.demo = true;
        await tower.frames(2);
    });
    // ---- nonsense: everything reading.json allows, in the strangest mix
    let seed = +process.env.SEED || 42;
    const dice = n => (seed = (seed * 48271) % 2147483647) % n,
        one = list => list[dice(list.length)],
        words = [
            "",
            " ",
            "constructor",
            "__proto__",
            "toString",
            "0",
            "x".repeat(200),
            "\u732b\u{1f600}",
            "a b c",
            "#1",
            "printing",
            "failed",
            "24:99",
        ],
        numbers = [0, 1, -1, 0.5, 7, 99, 1e14, -1e14, 1e-9];
    const random = shape => {
        if (Array.isArray(shape)) return Array.from({ length: one([0, 1, 2, 5, 60]) }, () => random(shape[0]));
        if (typeof shape === "object")
            return Object.fromEntries(
                Object.entries(shape)
                    .filter(([k]) => !k.endsWith("?") || dice(2))
                    .map(([k, v]) => [k.replace("?", ""), random(v)]),
            );
        return one(
            {
                text: words,
                number: numbers,
                share: [0, 0.03, 0.5, 1],
                time: [1e12 + 1, Date.now(), Date.now() - 5e8, Date.now() + 5e8, 9e12],
                boolean: [true, false],
            }[shape],
        );
    };
    await t.test("rooms survive nonsense", async () => {
        world.still = true;
        for (const id of tenants) {
            const room = (await load(`tenants/${id}/room.js`)).default,
                shape = JSON.parse(read(`tenants/${id}/reading.json`)),
                p = world.tenants[id] || { id, x: 96, y: 46, w: 101, h: 21, ...room.outside, room, name: room.name, label: "X" };
            for (let i = 0; i < 150; i++) {
                const data = random(shape);
                if (id === "sales" && !data.months.length) continue; // refused by its receive()
                const view = {
                        r: p,
                        data,
                        t: i * 1.3,
                        f: i * 7,
                        dt: 0.08,
                        now: Date.now(),
                        night: !!dice(2),
                        sky: world.sky,
                        stage: { ...world.stage },
                        name: p.name,
                        label: p.label,
                        turn: i,
                    },
                    start = Date.now();
                try {
                    room.draw?.(view);
                    room.front?.(view);
                    const c = room.card?.(view),
                        rows = Array.isArray(c) ? c : c?.rows;
                    for (const row of rows || [])
                        assert.ok(
                            row.every(v => v != null && !/undefined|NaN|Infinity|Invalid/.test(String(v).replace(/^undefined$/, ""))),
                            JSON.stringify(row),
                        );
                    for (const x of room.news?.(view) || []) assert.equal(typeof x, "string");
                } catch (error) {
                    throw new Error(`${id}: ${error.message} with ${JSON.stringify(data).slice(0, 400)}`, { cause: error });
                }
                assert.ok(Date.now() - start < 1500, `${id} takes too long with ${JSON.stringify(data).slice(0, 400)}`);
            }
        }
        world.still = false;
    });
    await t.test("the whole picture survives nonsense", async () => {
        const shapes = Object.fromEntries(
            Object.keys(world.tenants).map(id => [
                id,
                { ...JSON.parse(read(`tenants/${id}/reading.json`)), "closed?": "time", "alarms?": [{ name: "text", since: "time" }] },
            ]),
        );
        world.layout.demo = false;
        world.gotAt = 1e12;
        for (let i = 0; i < 25; i++) {
            world.data = Object.fromEntries(Object.entries(shapes).map(([id, shape]) => [id, random(shape)]));
            if (!world.data.sales.months.length) delete world.data.sales;
            world.events = [
                { kind: "order", at: Date.now(), country: one(words) },
                { kind: one(shows), at: Date.now(), country: one(words) },
            ];
            await tower.frames(9);
            clean("round " + i);
        }
        Object.assign(world, { events: [], gotAt: 0 });
        world.layout.demo = true;
        await tower.frames(2);
    });
    await t.test("shows survive nonsense", async () => {
        const { tidy } = await load("lib/reading.js"),
            any = () => one([...words, ...numbers, true, false, ["a", 5], [], ["constructor", "", 1e14, "x"], undefined]);
        for (const kind of shows)
            for (let i = 0; i < (kind === "order" ? 8 : 14); i++) {
                const { demo } = world.shows[kind],
                    e = tidy(
                        Object.fromEntries(
                            [
                                ...Object.keys(demo()),
                                "also",
                                "what",
                                "text",
                                "room",
                                "color",
                                "stars",
                                "added",
                                "parcels",
                                "express",
                                "heavy",
                            ].map(k => [k, any()]),
                        ),
                    );
                world.shows[kind].demo = () => e;
                globalThis.tower.play(kind);
                for (let at = 0; at < world.shows[kind].length + 1; at += 1.04) {
                    await tower.frames(0.16);
                    await tower.skip(0.88);
                }
                world.shows[kind].demo = demo;
                clean(`${kind} with ${JSON.stringify(e)}`);
            }
    });
    await t.test("a show that cannot join does not stop the others", async () => {
        const { join } = world.shows.star;
        world.shows.star.join = () => {
            throw new Error("oops");
        };
        globalThis.tower.happen("star");
        globalThis.tower.happen("star");
        globalThis.tower.happen("live");
        await tower.frames(3);
        assert.match(world.errors.splice(0).join(), /oops/);
        assert.equal(world.stage.e?.kind, "live");
        world.shows.star.join = join;
        await tower.frames(8);
    });
    await t.test("three orders at once share one show", async () => {
        for (const c of [1, 2, 3]) globalThis.tower.happen("order");
        await tower.frames(3);
        assert.equal(world.stage.e.also.length, 2);
        assert.equal(world.stage.e.cents, 3 * 4990);
        await tower.frames(40);
        clean("orders");
    });
    await t.test("a tenant that breaks does not take the tower along", async () => {
        const { draw } = world.tenants.disk.room;
        world.tenants.disk.room = {
            ...world.tenants.disk.room,
            draw() {
                throw new Error("oops");
            },
        };
        await tower.frames(1);
        assert.match(world.errors.splice(0).join(), /disk: oops/);
        world.tenants.disk.room.draw = draw;
    });
    console.error = log;
});
