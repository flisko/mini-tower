// Memory. "Used" is what programs hold; memory that only caches files counts as free, like the system tools show it.
import fs from "node:fs";
import os from "node:os";

export const every = 3;
export async function collect({ sh }) {
    const total = os.totalmem();
    if (process.platform === "darwin") {
        const [vm, swap] = await Promise.all([sh("vm_stat"), sh("sysctl", ["-n", "vm.swapusage"])]);
        if (!vm.ok) return null;
        const page = +(/page size of (\d+)/.exec(vm.out)?.[1] || 16384),
            pages = name => +(new RegExp(name + ":\\s+(\\d+)").exec(vm.out)?.[1] || 0),
            used = pages("Anonymous pages") - pages("Pages purgeable") + pages("Pages wired down") + pages("Pages occupied by compressor"),
            m = /used = ([\d.]+)M/.exec(swap.out);
        return { total, used: used * page, swap: m ? +m[1] * 1048576 : null };
    }
    if (process.platform === "linux") {
        const info = fs.readFileSync("/proc/meminfo", "utf8"),
            kb = name => +(new RegExp(`^${name}:\\s+(\\d+)`, "m").exec(info)?.[1] || 0) * 1024;
        return { total, used: total - kb("MemAvailable"), swap: kb("SwapTotal") - kb("SwapFree") };
    }
    return { total, used: total - os.freemem() }; // Windows does not tell about swap here
}
