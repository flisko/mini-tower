// The disk. Config: { "path": "/mnt/big" } for another one than the system disk.
import { statfs } from "node:fs/promises";

export const every = 60;
export async function collect({ options }) {
    const s = await statfs(
        options.path || (process.platform === "darwin" ? "/System/Volumes/Data" : process.platform === "win32" ? "C:\\" : "/"),
    );
    return { total: s.blocks * s.bsize, used: (s.blocks - s.bfree) * s.bsize };
}
