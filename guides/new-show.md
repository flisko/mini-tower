# Add a show

A show plays once when something happens. Small ones run on top of the tower (`shows/star.js`, 8 seconds), a big one can cover the whole picture (`shows/order.js`, 31 seconds). Keep the big ones for what your owner really wants to celebrate.

```js
// shows/signup.js
// Somebody signed up. Event: { kind: "signup", plan: "Pro" }
import { P } from "../engine/kit.js";
import { burst, confetti } from "../engine/effects.js";
import { bell } from "../engine/sound.js";

export default {
    length: 6,                 // seconds
    keep: 3600,                // how long it may wait while the tower is hidden, in seconds (900 if you leave it out)
    rank: 1,                   // goes before shows with a lower rank (0)
    join: list => ({ ...list.at(-1), more: list.length - 1 }), // optional: several at once become one
    sounds: [[0.2, at => bell(at, 1047, 0.2, 1)]],             // [second, (at, event) => ...]
    window: e => ({ at: "visitors", title: "New user", text: ["Somebody signed up", e.plan] }), // at = the tenant the pointer shows; about 12 large letters fit in a line, two lines
    before({ T, e, stage }) {  // before the tower is drawn; T = seconds since the start
        stage.sign = ["NEW USER", e.plan];                     // two lines on the clock
        stage.cheer = r => r.id === "visitors";                // everybody in these rooms jumps
        // stage.rockets = true;  fireworks      stage.van = -20;  moves the van
        // return true;           the show covers the picture, the tower is not drawn
    },
    after({ T, e }) {          // on top of the finished picture
        confetti(T, 96, 316);
        if (T < 2) burst(206, 80, "HELLO!", T, P.butter, P.red);
    },
    prepare: e => ({ ...e, plan: String(e.plan || "Free").slice(0, 8) }), // tidy the event up before it plays: any script can send one, with anything in it
    demo: () => ({ plan: "Pro" }),
};
```

Look at it with `node tools/picture.js --show signup` (put the name of a tenant in front when it does not live in the demo: `node tools/picture.js coffee --show signup`), and with sound in the browser: open the demo (`npm run demo`), click the picture, then type `tower.play("signup")` into the console.

**Start it** (in the real tower, the demo takes nothing) from a collector with `event("signup", { plan })`, or from anywhere on the computer:

```
curl --json '{"kind":"signup","plan":"Pro"}' http://127.0.0.1:8484/event
```

`npm test` plays every show with random nonsense in its event. When yours fails there, `prepare()` is the place to fix it.

`receive()` in `collect.js` is the place to notice that something is new. Two traps:

- **The first look is no news.** After a restart everything seems new. Keep the last known value in `memory` and stay quiet when there was none.
- **Things come back.** An order leaves the list and returns, a star is taken back and given again. Compare with the highest value or the newest date ever seen, not with the last reading.

If the page on GitHub should know the show, add its name to `shows` in `layout.json`. The server and the pictures find it by themselves.

## What you can use

`before()` and `after()` get `{ e, T, t, f, stage, sky, now }`: the event, seconds since the start, seconds and frame number of the picture, what the show asks for, the sky (`sky.day`, `sky.dark`), the time.

| From | |
|---|---|
| `engine/shows.js` | `part(T, a, b)` goes from 0 to 1 while T goes from a to b; `ease(k)` makes that start and end softly; for `prepare`: `words(v)` always gives a list of texts, `amount(v)` a number from 0 up |
| `engine/world.js` | `world.tenants.stars` is `{ x, y, w, h }` of a room, or undefined when it does not live here |
| `engine/effects.js` | `burst(x, y, word, T, fill, edge)` comic star; `confetti(T, x0, x1, top)` 96 and 316 are the edges of the tower, top is 0 if you leave it out; `fountain(T, x, y)` of confetti; `iris(x, y, r)` everything outside the circle is dark; `ring(x, y, r, inner, color)`; `bigSprite(x, y, rows, colors, k)` a sprite k times as big |
| `engine/sound.js` | `tone(at, hertz, seconds, volume, wave, toHertz)` wave = square, triangle, sine; `hiss(at, seconds, volume, hertz, q, toHertz)` noise, a higher q sounds more like a note; `bell(at, hertz, volume, seconds)`; `hz(note)` hertz of a piano note, 60 = middle C, 72 = one octave up. Keep one sound below volume 0.3 |
