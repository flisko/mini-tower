// Takes a picture of the tower without a browser, so an agent (or you) can look at what it drew.
//   node tools/picture.js                       the whole tower            -> out/tower.png
//   node tools/picture.js stars                 one tenant, 8 times as big, in the moods calm, busy and down, and its window -> out/stars.png
//   node tools/picture.js --show star           a show, one picture every second -> out/show-star.png
//   node tools/picture.js coffee --show cup     the same with a tenant that does not live in the demo (one with the name of the show moves in by itself)
// Options: --mood calm|busy|down, --query "now=2026-12-24T17:05&snow"
import fs from "node:fs";
import path from "node:path";
import { ROOT, crop, openTower, png, stack } from "./canvas.js";

const args = process.argv.slice(2),
    option = name => {
        const i = args.indexOf("--" + name);
        return i < 0 ? "" : args.splice(i, 2)[1];
    };
const show = option("show"),
    mood = option("mood") || "busy",
    query = option("query"),
    has = name => fs.existsSync(path.join(ROOT, "tenants", name, "room.js")),
    id = args[0] || (show && has(show) ? show : "");
const log = console.error;
console.error = () => {};
const layout = JSON.parse(fs.readFileSync(path.join(ROOT, "layout.json"), "utf8"));
const own = path.join(ROOT, "tenants", id || "", "room.js");
if (id && !has(id)) {
    log(`there is no tenants/${id}/room.js`);
    process.exit(1);
}
layout.shows = fs
    .readdirSync(path.join(ROOT, "shows"))
    .filter(f => f.endsWith(".js"))
    .map(f => f.slice(0, -3));
if (id && ![...layout.floors.flat(2), ...layout.outside].includes(id)) {
    // it does not live in the demo: it moves in for the picture
    const text = fs.readFileSync(own, "utf8");
    if (/^\s*outside:/m.test(text)) layout.outside.push(id);
    else if (/size:\s*"half"/.test(text)) layout.floors[2][0][0] = id;
    else layout.floors[0][0] = id;
}
const tower = await openTower({ layout, query: `every=9999&mood=${mood}${id ? "&card=" + id : ""}${query ? "&" + query : ""}` });
const list = [];
if (show) {
    if (!tower.world.shows[show]) {
        log(`there is no shows/${show}.js`);
        process.exit(1);
    }
    await tower.frames(1);
    globalThis.tower.play(show);
    const n = Math.ceil(tower.world.shows[show].length) + 1;
    for (let i = 0; i < n; i++) {
        await tower.frames(1);
        list.push({ ...crop(tower.picture(), 0, 0, 320, 180, 2) });
    }
} else if (id) {
    const p = tower.world.tenants[id];
    tower.world.still = true; // the pointer would stand in the way
    for (const m of ["calm", "busy", "down"]) {
        tower.world.mood = m;
        await tower.frames(m === "calm" ? 3.2 : 2.4);
        list.push(
            crop(
                tower.picture(),
                Math.max(0, p.x - 2),
                Math.max(0, p.y - 2),
                Math.min(320 - p.x + 2, p.w + 4),
                Math.min(180 - p.y + 2, p.h + 4),
                8,
            ),
        );
    }
    if (p.room.card) {
        tower.world.still = false;
        tower.world.mood = mood;
        await tower.frames(3);
        list.push(crop(tower.picture(), 0, 44, 94, 66, 8));
    }
} else {
    await tower.frames(12);
    list.push(crop(tower.picture(), 0, 0, 320, 180, 4));
}
for (const e of tower.world.errors) log("PROBLEM " + e);
const file = path.join(ROOT, "out", (show ? "show-" + show : id || "tower") + ".png"),
    all = stack(list);
fs.mkdirSync(path.dirname(file), { recursive: true });
fs.writeFileSync(file, png(all.rgb, all.w, all.h));
console.log(
    `${path.relative(process.cwd(), file)}  ${all.w} x ${all.h}` +
        (show ? "  (one picture for every second)" : id ? "  (calm, busy, down, window)" : ""),
);
process.exit(tower.world.errors.length ? 1 : 0);
