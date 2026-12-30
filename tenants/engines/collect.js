// The processor, every second. The heat comes from mac/sensors (built by mac/install.sh) or from Linux itself; Windows has none.
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export const every = 1;
let last = os.cpus(),
    temp = null;

const helper = path.join(import.meta.dirname, "../../mac/sensors");
let child = null;
function watchHeat() {
    child = spawn(helper, [], { env: {} });
    child.stdout.on("data", d => {
        const n = parseFloat(String(d).trim().split("\n").pop());
        temp = n > 0 && n < 130 ? n : null;
    });
    child.on("error", () => {});
    child.on("close", () => {
        temp = null;
        setTimeout(watchHeat, 15000).unref();
    });
}
if (process.platform === "darwin" && fs.existsSync(helper)) {
    watchHeat();
    process.on("exit", () => child.kill());
}
const linuxHeat = () => {
    try {
        return (
            fs
                .readdirSync("/sys/class/thermal")
                .filter(z => z.startsWith("thermal_zone"))
                .map(z => +fs.readFileSync(`/sys/class/thermal/${z}/temp`, "utf8") / 1000)
                .filter(v => v > 5 && v < 130)
                .sort((a, b) => b - a)[0] ?? null
        );
    } catch {
        return null;
    }
};

export function collect() {
    const now = os.cpus();
    const cores = now.map(({ times: a }, i) => {
        const b = last[i]?.times || a,
            all = Object.keys(a).reduce((s, k) => s + a[k] - b[k], 0);
        return all > 0 ? +(1 - (a.idle - b.idle) / all).toFixed(3) : 0;
    });
    last = now;
    return {
        cores,
        total: cores.reduce((a, b) => a + b, 0) / cores.length,
        load: process.platform === "win32" ? null : os.loadavg()[0], // Windows has no such number

        uptime: os.uptime(),
        temp: process.platform === "linux" ? linuxHeat() : temp,
    };
}
