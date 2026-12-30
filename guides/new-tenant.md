# Add a tenant

A good room answers one question at a glance from two metres away, and something in it moves for a reason.

## 1. Decide with your owner

- **The question.** "Is somebody waiting for me?" is a room. "All metrics of the database" is not.
- **The one number**, if it needs one. The window has space for three more.
- **The scene.** A person or a machine doing the job: a postman with letters, an hourglass, a tank. The state of the thing changes the scene, not only the number.
- **Three moods.** What does it look like when all is calm, when it is busy, when something is wrong?

## 2. Start it

```
node tools/new-tenant.js coffee half
```

This writes `tenants/coffee/reading.json`, `room.js` and `collect.js` that already work.

## 3. Write the shape of the reading

Put it into `reading.json` (the types are in [AGENTS.md](../AGENTS.md#the-contract)) and say in the comment at the top of `room.js` what the fields mean. Then write `demo()` so it returns that shape for `calm`, `busy` and `down`. The pictures and the tests use it.

## 4. Draw

Read [draw.md](draw.md). Then, until it looks right:

```
node tools/picture.js coffee
```

Checklist:

- The sign is on the left at `r.x + 1, r.y + 1`, numbers are on the right or below the sign, nothing covers a number.
- The room is 21 high. People stand on `r.y + 20`. Line `r.y + 20` is the floor.
- Half rooms are 50 **or** 51 wide, full ones 101 or 102: use `r.w` for everything on the right side.
- Large numbers fit too (`short(12345)` gives `12K`).
- Something moves slowly when it is calm and faster when it is busy.
- Light walls or dark walls, but not the same colour as the room next to it.

## 5. Collect

Three cases:

- The tower asks: write `collect()` in `collect.js`.
- Something else pushes, and nothing is to be noticed: delete `collect.js`.
- Something else pushes, and a new value should start a show: keep `collect.js` with only `receive()` (and `fresh` if 15 minutes are not right), no `collect()`. `tenants/orders/collect.js` is an example.

 See [connect-data.md](connect-data.md).

## 6. Move in

Give it a place in `config.json` under `floors`, options under `tenants.coffee`, restart the server. If every place is taken, ask your owner who moves out. To show it in the demo too, put it into `layout.json`.

## Things outside

A tenant can live on the roof or the street instead of in a room: leave `size` out and set `outside: { x, y, w, h }`, the box the pointer frames. `draw()` runs behind the tower, `front()` in front of it. `data` can be `null` there, so draw something sensible without a reading. The picture is 320 x 180: the roof is y 0 to 45, the street x 0 to 93 and y 107 to 139, the ground below it.
