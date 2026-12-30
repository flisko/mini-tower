# Instructions for coding agents

Mini Tower is a pixel-art tower for a small screen. Every room has a **tenant** that shows one thing: sales, websites, AI agents, a 3D printer. Your owner will ask you to move a tenant in, connect one to real data, or invent a new one. This file tells you how.

Plain JavaScript, Node 20.12 or newer, no packages, no build step. Keep it that way.

## Find the recipe

| Your owner says | Read |
|---|---|
| "show my sales / orders / inbox / visitors / printers" | [guides/connect-data.md](guides/connect-data.md) |
| "watch my sites / Docker / database / builds / GitHub stars" | nothing to write: [the config](#the-config) |
| "show my AI agents", "show my Claude limit" | [guides/ai-agents.md](guides/ai-agents.md) |
| "add a room for ..." | [guides/new-tenant.md](guides/new-tenant.md), then [guides/draw.md](guides/draw.md) |
| "play something when ... happens" | [guides/new-show.md](guides/new-show.md) |
| "put it on my screen" | [guides/screens.md](guides/screens.md) |

## The map

```
config.json          what the owner chose (made from config.example.json at the first start, not in git)
.env                 secrets (not in git)
server.js            runs the collectors, takes pushed readings, serves the page on 127.0.0.1:8484
lib/                 checks.js: sh(), get(), check(), alive() for collectors; reading.js: checks the shape
tenants/<id>/        one folder for each tenant
    reading.json     the shape of its reading; the server checks every reading against it
    room.js          draws the room and its window; runs in the browser
    collect.js       gets the reading; runs in Node. Missing when somebody pushes the reading
shows/<kind>.js      what plays when an event of that kind happens
engine/              kit.js (drawing), tower.js (the picture), town.js, shows.js, sound.js, effects.js, world.js
tools/               picture, film, new-tenant, test
```

`tenants/stars` with `shows/star.js` is the example to copy: small, complete, with a collector, a room, a window and a show.

## The contract

**A reading** is one JSON object for one tenant. Its `reading.json` says what is in it: `{ "now": "number", "today?": "number" }`. The types are text, number, share (0 to 1), time (milliseconds since 1970) and boolean; `?` = may be missing; `["text"]` = a list. A text has at most 200 letters, a list at most 500 entries. A reading that does not fit is refused with a sentence that says why, and fields that are not named there are dropped. The check runs before and after `receive()`, so a field that `receive()` adds is listed with a `?`. Three ways to deliver one:

1. `collect.js` returns it every few seconds or minutes.
2. Anything pushes it: `curl --json '{"now":7,"today":312}' http://127.0.0.1:8484/push/visitors`
3. Both. `receive()` in `collect.js` sees every reading, however it came, and can start shows.

```js
// tenants/<id>/collect.js
export const every = 60;                       // seconds between two rounds
export const fresh = 210;                      // so many seconds a reading counts. Left out: 3 x every + 30, or 15 minutes for a tenant without collect()
export async function collect({ options, get, sh, check, memory, previous, event, now }) { return { value: 7 }; } // null = nothing to say, throw = it did not work
export function receive(reading, { memory, previous, event, now, pushed }) { return reading; }                    // optional
```

```js
// tenants/<id>/room.js
export default {
    name: "Star watch", label: "STARS",        // the window title, the sign on the wall
    size: "half",                              // 50 or 51 x 21 pixels; "full" = 101 or 102 x 21; or outside: { x, y, w, h } for things on the roof and the street
    draw({ r, data, t, f, now, night, label }) {},
    card({ data, now }) { return [["STARS", 42]]; },      // up to four rows. Or { text: ["Big", "small"] }, or { title, bars: [1, 5, 3], rows } with up to 30 numbers and two rows
    news({ data }) { return ["a sentence for the plane"]; }, // optional
    demo({ now, mood }) { return { stars: 42 }; },        // made-up reading for mood calm, busy, down
};
```

`draw()` of a room only runs when there is a reading. Things outside have no walls to go dark: their `draw()` also runs without one, `data` is `null` then.

Two fields work for every tenant: `closed: <ms>` boards up the room and raises the alarm, `alarms: [{ name, since }]` raises it for something the tenant looks after.

`memory` is an object the server keeps over a restart; put only plain JSON into it. The reading, the memory and the events of one round are saved together, and only when nothing threw.

**An event** starts a show: `event("star", { stars: 43, added: 1 })` in a collector, or `curl --json '{"kind":"star","stars":43}' http://127.0.0.1:8484/event`.

The title of a window has space for about 11 letters, 17 when they are small.

Times are milliseconds since 1970. Money is in hundredths (4990 = 49.90). Shares are 0 to 1.

## The config

This is a complete, working example:

```json
{
  "name": "Mini Tower",
  "floors": [
    ["sales", "disco"],
    [["stars", "visitors"], "agents"],
    [["inbox", "orders"], ["watch", "deploy"]],
    ["printers", ["fuel", "disk"]]
  ],
  "outside": ["todo", "engines", "tank", "metro", "weather", "cloud", "lighthouse", "van"],
  "quiet": [],
  "money": { "currency": "EUR", "locale": "de-DE" },
  "day": { "from": 8, "to": 22 },
  "volume": { "day": 40, "night": 10 },
  "tenants": {
    "stars": { "repo": "owner/name" },
    "watch": {
      "sites": { "Blog": "https://example.com/" },
      "services": { "Database": "port:5432", "Queue": "docker:redis", "Bot": "process:bot.js" },
      "minutes": 5
    },
    "deploy": { "repos": ["owner/name"] },
    "weather": { "lat": 52.52, "lon": 13.41, "units": "celsius" },
    "lighthouse": { "name": "Game server", "check": "port:25565" },
    "cloud": { "metrics": "http://127.0.0.1:20241/metrics" }
  }
}
```

- **`floors`**: four, top first. Each has a left and a right side; a side is one full tenant or a pair of half ones. A tenant that is not in `floors` or `outside` does not live here: nothing is collected and a push to it is refused.
- **`tenants`**: options by id. Every tenant takes `name` (its sign), `every` (seconds, or `{ "day": 120, "night": 600 }`) and `fresh` (seconds a reading counts).
- **`quiet`**: tenants that never raise an alarm and never get boarded up.
- **`volume`**: percent, by day and at night, for the sound of the shows. `day` says when the day is.
- **Checks** in `services` and `check`: `port:5432`, `port:host:5432`, `docker:name`, `process:text` (a part of the command line; on Windows only the name of the program, such as `node.exe`), `https://address`.
- For the Mac app: `"screen": "part of its name"` and `"comeBackAfter": 180` (seconds).

Restart the server after a change, and the Mac app too when it is about the app. `PORT=8500 npm start` (PowerShell: `$env:PORT=8500; npm start`) uses another port (tell `claude-statusline.js` with `TOWER_PORT`).

The demo (`npm run demo`, the pictures and the page on GitHub) does not read `config.json`. It uses `layout.json` and the `demo()` of every tenant, and it takes no pushes.

## Rules

- **Secrets go into `.env`** and are read with `process.env.NAME`. Never into `config.json`, `room.js`, a reading or a commit. Use read-only keys.
- **Unknown is never drawn as fine.** No reading: the engine shows FOR RENT. Old reading: NO NEWS. Do not fill gaps with zeros, return `null`.
- **Ask your owner before you send anything out of the computer** or use a paid service. A collector only reads.
- **The server stays on 127.0.0.1.** Do not open it to the network. For another computer see "From another computer" in guides/connect-data.md.
- **Real names, order details and mails stay out of the repository**, also in examples and `demo()`. Keep customer names out of readings: the screen stands where others can see it.
- **Do not guess an API.** Look up its current documentation, call it once, and look at the answer before you write the collector.
- Leave `engine/` alone unless the task is about the engine.

## Look at what you drew

You cannot judge pixels from code. This needs no browser:

```
node tools/picture.js <id>            the room in three moods and its window, 8 times as big -> out/<id>.png
node tools/picture.js --show <kind>   a show, one picture for every second -> out/show-<kind>.png
node tools/picture.js <id> --show <kind>   the same when the tenant does not live in the demo
node tools/picture.js                 the whole tower -> out/tower.png
```

Open the PNG, compare it with the rooms next to it, fix, repeat. Expect three or four rounds.

## Done means

1. `npm test` passes.
2. You looked at the picture of what you changed.
3. With real data: the server runs, `curl -s http://127.0.0.1:8484/state` has your tenant under `data` with true numbers, and its log is quiet.
4. You told your owner what is real, what is still made up, and what you could not check.
