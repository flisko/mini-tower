// The metro under the tower: the network. More traffic = longer and faster trains, orange ones download, blue ones upload. Every fourth train wakes the fossil.
// Reading: { down, up } in bytes per second.
import { P, rect, clamp, sprite, small, text, SPRITES, short } from "../../engine/kit.js";

const train = { x: 330, dir: -1, wait: 1, cars: 3, v: 30 };

export default {
    name: "Metro",
    outside: { x: 0, y: 160, w: 94, h: 20 },
    draw({ data, dt, f }) {
        {
            const alive = train.out === false && train.n % 4 === 3;
            sprite(
                8,
                146,
                alive
                    ? SPRITES.dino.map((l, i) =>
                          i === 1 ? ((f >> 2) & 1 ? "w" : ".") + l.slice(1) : i === 3 ? ((f >> 2) & 1 ? "." : "w") + l.slice(1) : l,
                      )
                    : SPRITES.dino,
                { w: P.cream, k: alive ? P.lime : P.bark },
            );
            if (alive) {
                rect(23, 149 + ((f >> 2) & 1), 3, 1, P.cream);
                if ((f >> 3) & 1) small("ROAR", 28, 143, P.lime);
            }
        }
        const n = data || { down: 0, up: 0 },
            k = b => clamp(Math.log10(Math.max(b, 1000) / 1000) / 4.3),
            big = Math.max(n.down, n.up),
            v = k(big);
        rect(0, 160, 320, 20, "#171226");
        for (let i = 0; i < 12; i++) {
            rect(101 + i * 20, 162, 6, 1, "#ffe9a8");
            rect(100 + i * 20, 163, 8, 1, "#4a3f4a");
            rect(99 + i * 20, 164, 10, 1, "#2c2436");
        }
        rect(94, 177, 226, 1, P.steel);
        for (let i = 94; i < 320; i += 4) rect(i, 178, 2, 1, P.brown);
        if ((train.wait -= dt) < 0 && train.out !== false) {
            train.out = false;
            train.n = (train.n || 0) + 1;
            train.dir = n.down >= n.up ? -1 : 1;
            train.cars = 1 + Math.round(v * 5);
            train.v = 28 + v * 130;
            train.x = train.dir < 0 ? 322 : 90 - train.cars * 34;
        }
        if (train.out === false) {
            train.x += train.dir * train.v * dt;
            for (let i = 0; i < train.cars; i++) {
                const x = train.x + i * 34;
                if (x > 320 || x < 60) continue;
                const c = train.dir < 0 ? P.orange : P.aqua;
                rect(x, 166, 32, 10, P.silver);
                rect(x, 166, 32, 1, P.white);
                rect(x, 173, 32, 2, c);
                for (let w = 0; w < 4; w++) {
                    rect(x + 3 + w * 7, 168, 5, 4, "#ffe9a8");
                    if ((i * 3 + w * 5) % 3) rect(x + 4 + w * 7, 169, 2, 3, [P.plum, P.navy, P.bark][(i + w) % 3]);
                }
                rect(x + 4, 176, 4, 1, P.ink);
                rect(x + 24, 176, 4, 1, P.ink);
                rect(x + 32, 171, 2, 2, P.ink);
            }
            if (train.dir < 0 ? train.x < 90 - train.cars * 34 : train.x > 322) {
                train.out = true;
                train.wait = 0.5 + (1 - v) * 7;
            }
        }
        rect(0, 160, 94, 20, P.cream);
        for (let y = 160; y < 180; y += 5) rect(0, y, 94, 1, "#e2d3ae");
        for (let y = 0; y < 4; y++) for (let x = (y & 1) * 5; x < 94; x += 10) rect(x, 160 + y * 5, 1, 5, "#e2d3ae");
        rect(3, 163, 88, 13, P.navy);
        rect(4, 164, 86, 11, P.blue);
        text("↓" + (data ? short(n.down) : "-"), 8, 166, P.white);
        text("↑" + (data ? short(n.up) : "-"), 50, 166, P.butter);
        rect(93, 160, 1, 20, P.ink);
    },
    card({ data }) {
        return [
            ["DOWN", short(data.down) + "B/s"],
            ["UP", short(data.up) + "B/s"],
        ];
    },
    demo({ mood }) {
        return mood === "busy" ? { down: 8.4e6, up: 1.2e6 } : { down: 63630, up: 5120 };
    },
};
