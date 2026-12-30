// Tools for collectors: run a program, ask an address, look whether something is alive.
import { execFile } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import { parseEnv } from "node:util";

const windows = process.platform === "win32";

// ---- secrets from .env stay in this process: programs do not get them, and the log never shows them
const secrets = new Map();
export function readSecrets(file) {
    let own;
    try {
        own = parseEnv(fs.readFileSync(file, "utf8"));
    } catch {
        return; // no .env, no secrets
    }
    for (const [k, v] of Object.entries(own)) {
        process.env[k] ??= v; // what is set outside goes first, and is a secret just the same
        secrets.set(k, [...new Set([v, process.env[k]])]);
    }
}
export function hide(s) {
    s = String(s);
    for (const v of [...secrets.values()].flat().sort((a, b) => b.length - a.length)) if (v.length > 2) s = s.replaceAll(v, "***");
    return s.slice(0, 300);
}

// Runs a program without a shell, so nothing in the arguments can become a command. Never throws: { ok, out, err }
// A program that needs a secret gets it by name: sh("psql", [...], { env: { PGPASSWORD: process.env.PGPASSWORD } })
export function sh(program, args = [], { ms = 8000, env = {} } = {}) {
    const own = Object.fromEntries(Object.entries(process.env).filter(([k]) => !secrets.has(k)));
    if (!windows) own.PATH += ":/opt/homebrew/bin:/usr/local/bin:/usr/sbin:/sbin";
    return new Promise(done =>
        execFile(program, args, { timeout: ms, maxBuffer: 8e6, windowsHide: true, env: { ...own, ...env } }, (e, out, err) =>
            done({ ok: !e, out: String(out || ""), err: String(err || e?.message || "") }),
        ),
    );
}

const LARGEST = 5e6;
// Asks an address. Throws when it does not answer with 2xx; gives JSON as an object, everything else as text
export async function get(url, { headers = {}, ms = 15000, ...more } = {}) {
    const r = await fetch(url, { headers: { "user-agent": "mini-tower", ...headers }, signal: AbortSignal.timeout(ms), ...more }),
        { host } = new URL(url);
    if (!r.ok) {
        await r.body?.cancel();
        throw new Error(`${host} answered ${r.status}`);
    }
    const parts = [];
    let size = 0;
    for await (const part of r.body || []) {
        if ((size += part.length) > LARGEST) throw new Error(`${host} sent more than 5 MB`);
        parts.push(part);
    }
    const text = Buffer.concat(parts).toString("utf8");
    if (!/json/.test(r.headers.get("content-type") || "")) return text;
    try {
        return JSON.parse(text);
    } catch {
        throw new Error(`${host} sent broken JSON`);
    }
}

// For one thing that is up or not: since when it is gone, and an alarm after twenty seconds, because a quick restart is none
export function alive(up, previous, now, name) {
    if (up) return { up, since: (previous?.up && previous.since) || now, alarms: [] };
    const gone = previous?.gone || now;
    return { up, gone, alarms: now - gone > 20000 ? [{ name, since: gone }] : [] };
}

const port = (p, host = "127.0.0.1") =>
    new Promise(done => {
        const s = net.connect({ port: p, host, timeout: 3000 }),
            end = ok => {
                s.destroy();
                done(ok);
            };
        s.on("connect", () => end(true))
            .on("timeout", () => end(false))
            .on("error", () => end(false));
    });

// The command line of everything that runs. Windows only tells the names of the programs, such as node.exe
export async function processes() {
    const { out } = windows ? await sh("tasklist", ["/fo", "csv", "/nh"]) : await sh("ps", ["-Ao", "command="]);
    return out
        .split("\n")
        .map(l => (windows ? l.split('","')[0].replace('"', "") : l).trim())
        .filter(Boolean);
}

// "port:5432", "port:db.local:5432", "docker:name", "process:part of the command line", "https://address": true when it is there
export async function check(what) {
    const [, kind, rest] = /^(port|docker|process|https?):(.+)$/.exec(what) || [];
    if (kind === "port") {
        const [p, host] = rest.split(":").reverse();
        if (!(+p > 0 && +p < 65536)) throw new Error("a port is a number up to 65535, like port:5432");
        return port(+p, host);
    }
    if (kind === "docker") {
        const format = "{{.State.Running}} {{if .State.Health}}{{.State.Health.Status}}{{else}}none{{end}}";
        return /^true (healthy|none|starting)/.test((await sh("docker", ["inspect", "-f", format, "--", rest])).out);
    }
    if (kind === "process") return (await processes()).some(l => l.includes(rest));
    if (kind)
        try {
            const r = await fetch(what, { signal: AbortSignal.timeout(15000), headers: { "user-agent": "mini-tower" } }); // follows redirects
            await r.body?.cancel();
            return r.ok;
        } catch {
            return false;
        }
    throw new Error("a check starts with port:, docker:, process:, http:// or https://");
}
