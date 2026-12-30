// The graphics processor: macOS tells it to everybody, NVIDIA cards over nvidia-smi. Without either the room stays for rent.
export const every = 3;
export async function collect({ sh }) {
    if (process.platform === "darwin") {
        const m = /"Device Utilization %"=(\d+)/.exec((await sh("ioreg", ["-r", "-c", "IOAccelerator", "-d1"])).out);
        return m && { busy: +m[1] / 100 };
    }
    const r = await sh("nvidia-smi", ["--query-gpu=utilization.gpu", "--format=csv,noheader,nounits"]),
        list = r.ok
            ? r.out
                  .trim()
                  .split("\n")
                  .filter(l => l.trim())
                  .map(Number)
                  .filter(Number.isFinite)
            : [];
    return list.length ? { busy: Math.max(...list) / 100 } : null;
}
