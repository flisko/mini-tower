// Films the tower without a browser: node tools/film.js out/film.mp4 "mood=busy&show=order" 30 [start]. Needs ffmpeg. A name that ends in .gif makes a GIF.
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { openTower } from "./canvas.js";

const [out, query = "", seconds = "10", from = "0"] = process.argv.slice(2);
if (!out) {
    console.error('node tools/film.js out/film.mp4 "mood=busy&show=order" 30 [start]');
    process.exit(1);
}
fs.mkdirSync(path.dirname(out), { recursive: true });
const size = out.endsWith(".gif")
    ? [
          "-vf",
          "scale=960:540:flags=neighbor,split[a][b];[a]palettegen=max_colors=96:stats_mode=diff[p];[b][p]paletteuse=dither=none:diff_mode=rectangle",
      ]
    : ["-vf", "scale=1280:720:flags=neighbor", "-c:v", "libx264", "-crf", "16", "-pix_fmt", "yuv420p", "-movflags", "+faststart"];
const ff = spawn(
    "ffmpeg",
    ["-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", "320x180", "-r", "12.5", "-i", "-", ...size, out],
    { stdio: ["pipe", "inherit", "inherit"] },
);
const closed = new Promise(done => ff.on("close", done)),
    tower = await openTower({ query });
await tower.frames(+from);
await tower.frames(+seconds, async ({ rgb }) => {
    if (!ff.stdin.write(Buffer.from(rgb))) await new Promise(done => ff.stdin.once("drain", done));
});
ff.stdin.end();
process.exitCode = (await closed) || (tower.world.errors.length ? 1 : 0);
console.log(out);
