# Draw

Everything is made of rectangles on a canvas of 320 x 180 pixels. Import from `../../engine/kit.js`:

| Function | Draws |
|---|---|
| `rect(x, y, w, h, color)` | a rectangle; fractions are cut off |
| `dither(x, y, w, h, color, share)` | the colour on a share (0 to 1) of the pixels: shadows, smoke, light |
| `disc(x, y, r, color)`, `frame(x, y, w, h, color)` | a filled circle, an outline |
| `sprite(x, y, rows, colors, flip)` | rows of letters, each letter a colour: `[".rr.", "rwwr"]` with `{ r: P.red, w: P.white }` |
| `small(s, x, y, color)` | letters 5 high, for signs: capitals, digits and - + / = ? ! . , : ' # % ° € $ £ |
| `text(s, x, y, color, k)` | letters 7 high; `k` = 2 makes them twice as big |
| `smallOutlined`, `textOutlined(s, x, y, color, edge)` | the same with an outline, readable on anything |
| `smallWidth(s)`, `textWidth(s)` | how wide it will be; use it to align to the right |
| `person(x, feetY, { shirt, pants, hair, skin, hat, pose, f, flip })` | 5 x 12; pose = stand, walk, wave, carry, and seated: sit, type |
| `shell(r, wall, lower, line)` | the walls and the floor of a room, first call of almost every room |
| `sign(x, y, s, background, color)` | the sign with the name, 7 high; background and colour can be left out |
| `desk(x, y, w, color)` | 7 high, `y` is the top: `r.y + 13` stands on the floor |
| `mac(x, y, screenColor)` | a computer, 8 x 9, `y` is where it stands: the top of the desk |
| `box(x, y, w, h)` | a parcel, 6 x 5 if you say nothing, `y` is where it stands: `r.y + 20` is the floor |
| `lamp(x, y)` | 3 x 4, hangs from `y`: `r.y` is the ceiling |
| `flag(country, x, y, w, h, t)` | a waving flag by its two letters |

`clamp(v, min, max)` keeps a number between two others (0 and 1 if you leave them out). Numbers and words: `money(cents)`, `moneyExact(cents)`, `short(n)`, `gb(bytes)`, `hm(ms)`, `span(seconds)`, `waited(ms)`, `plain(s)`. The large font knows plain ASCII and € £ °; what a font does not know becomes `?`. Run foreign text through `plain()`, it takes the accents off.

Sprites that are ready: `SPRITES.robot`, `cat`, `duck`, `llama`, `rocket`, `heart`, `fern`, `snowman`, `dino`, `floppy`, `bomb`, with `COLORS` as their colour map (the rocket also needs `q`: `{ ...COLORS, q: P.sky }`).

## Colours

Use the palette `P`: ink dusk plum brick clay orange butter cream beige sand tan brown bark moss leaf mint teal aqua sky blue navy night lilac pink red white steel silver skin skin2 lime. A few extra shades for a wall are fine. Colours are always `#rrggbb`.

- Outlines and signs: `P.ink`, never pure black.
- Light comes from the upper left: the top edge of a thing is one step lighter, the right edge one step darker.
- `P.red` means trouble. `P.lime` means good. Use both sparingly.

## Movement

`t` is the time in seconds, `f` counts frames, about 12 a second.

- Smooth: `Math.sin(t * 0.7) * 5`
- Steps: `(f >> 2) & 1` changes three times a second, `f >> 1` drives walking and typing
- Things that belong to a number get their place from a formula, not from `Math.random()`, otherwise they jump around in every frame
- A rare surprise: `const k = rare(t, 600, 8, 60)` from `../../engine/world.js` counts 0 to 8 seconds every ten minutes and is -1 the rest of the time. `?rare` in the address plays them all

Read two or three rooms before you draw your own: `tenants/visitors` (people), `tenants/orders` (an object that tells a story), `tenants/disco` (light).
