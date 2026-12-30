// Starts a new tenant: node tools/new-tenant.js <id> [half|full]
import fs from "node:fs";
import path from "node:path";
import { ROOT } from "./canvas.js";

const [id, size = "half"] = process.argv.slice(2),
    dir = path.join(ROOT, "tenants", id || "");
if (!/^[a-z][a-z0-9-]*$/.test(id || "") || !/^(half|full)$/.test(size)) {
    console.error("node tools/new-tenant.js <id> [half|full]   the id is small letters, digits and dashes");
    process.exit(1);
}
if (fs.existsSync(dir)) {
    console.error(`tenants/${id} is there already`);
    process.exit(1);
}
const name = id[0].toUpperCase() + id.slice(1).replace(/-/g, " ");
fs.mkdirSync(dir);
fs.writeFileSync(
    path.join(dir, "room.js"),
    `// ${name}: say in one sentence what this room shows and what makes it move.
// Reading: { value: 7 }
// Config: {}
import { P, desk, person, shell, sign, textOutlined, textWidth } from "../../engine/kit.js";

export default {
    name: "${name}",
    label: "${name.toUpperCase().slice(0, size === "half" ? 7 : 12)}",
    size: "${size}",
    // r = the room { x, y, w: ${size === "half" ? "50 or 51" : "101 or 102"}, h: 21 }, data = the reading, t = seconds, f = frame number (12 a second)
    draw({ r, data, t, f, label }) {
        shell(r, "#a7d3c6", "#5f9f97", P.teal); // wall, lower wall, the line between them
        desk(r.x + 16, r.y + 13, 14);
        person(r.x + 8 + Math.round(Math.sin(t) * 3), r.y + 20, { shirt: P.clay, pose: data.value ? "wave" : "stand", f: f >> 2 });
        const n = String(data.value);
        textOutlined(n, r.x + r.w - 2 - textWidth(n), r.y + 2, P.white, P.ink);
        sign(r.x + 1, r.y + 1, label);
    },
    // the window: up to four rows, or { text: ["big sentence", "small one"] }
    card({ data }) { return [["VALUE", data.value]]; },
    // made-up readings for the demo, the pictures and the tests; mood = calm, busy or down
    demo({ mood }) { return { value: mood === "busy" ? 7 : 0 }; },
};
`,
);
fs.writeFileSync(path.join(dir, "reading.json"), JSON.stringify({ value: "number" }, null, 4) + "\n");
fs.writeFileSync(
    path.join(dir, "collect.js"),
    `// Where the reading comes from. Something else pushes it to /push/${id}? Then delete this file,
// or keep it with only receive(reading, { memory, event }) when a new value should start a show.
export const every = 60; // seconds

// options = tenants.${id} in config.json, get = fetch with a time limit, sh = run a program, check = is it alive (lib/checks.js),
// memory = kept over a restart, event(kind, {...}) = start a show. Secrets come from process.env, see .env
export async function collect({ options, get, sh, check, memory, event }) {
    return { value: 7 };
}
`,
);
console.log(`tenants/${id} is there: reading.json, room.js and collect.js. Next:
  node tools/picture.js ${id}      look at it (out/${id}.png)
  config.json                      give it a place on a floor
  npm test                         check it`);
