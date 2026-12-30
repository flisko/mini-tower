// Drawing kit: 320 x 180 pixels, one palette, two bitmap fonts, small sprites. One art pixel is 4 x 4 pixels on a 1280 x 720 screen.
export const canvas = document.getElementById("c");
export const g = canvas.getContext("2d");
export const P = {
    ink: "#1b1626",
    dusk: "#3a2f4a",
    plum: "#5d3a5e",
    brick: "#a8483c",
    clay: "#d4694a",
    orange: "#f09a4a",
    butter: "#f7d27a",
    cream: "#fbf0d3",
    beige: "#e3d8c3",
    sand: "#c4b498",
    tan: "#a08a6c",
    brown: "#6e4a35",
    bark: "#4a3029",
    moss: "#4f7345",
    leaf: "#86a952",
    mint: "#a9d6a2",
    teal: "#2f7f7a",
    aqua: "#5fb8b0",
    sky: "#8fd0de",
    blue: "#3c6fb3",
    navy: "#22305e",
    night: "#131a38",
    lilac: "#a58bc9",
    pink: "#e98aa0",
    red: "#d8343f",
    white: "#fffaf0",
    steel: "#8a8791",
    silver: "#c3bfc2",
    skin: "#f2c094",
    skin2: "#c98a5e",
    lime: "#7ee081",
};
export const rect = (x, y, w, h, c) => {
    g.fillStyle = c;
    g.fillRect(x | 0, y | 0, w | 0, h | 0);
};
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const BAYER = [
    [0, 8, 2, 10],
    [12, 4, 14, 6],
    [3, 11, 1, 9],
    [15, 7, 13, 5],
];
// Fills with colour c on a share (0..1) of the pixels, in the ordered pattern old machines used
export function dither(x, y, w, h, c, share) {
    g.fillStyle = c;
    for (let j = 0; j < h; j++)
        for (let i = 0; i < w; i++) if (BAYER[(y + j) & 3][(x + i) & 3] < share * 16) g.fillRect(x + i, y + j, 1, 1);
}
export function sprite(x, y, rows, map, flip) {
    for (let j = 0; j < rows.length; j++) {
        const l = rows[j];
        for (let i = 0; i < l.length; i++) {
            const c = map[l[i]];
            if (c) {
                g.fillStyle = c;
                g.fillRect((x + (flip ? l.length - 1 - i : i)) | 0, (y + j) | 0, 1, 1);
            }
        }
    }
}
export function frame(x, y, w, h, c) {
    rect(x, y, w, 1, c);
    rect(x, y + h - 1, w, 1, c);
    rect(x, y, 1, h, c);
    rect(x + w - 1, y, 1, h, c);
}
export function disc(cx, cy, r, c) {
    g.fillStyle = c;
    for (let y = -r; y <= r; y++) {
        const w = Math.floor(Math.sqrt(r * r - y * y + r * 0.6));
        g.fillRect((cx - w) | 0, (cy + y) | 0, w * 2 + 1, 1);
    }
}

// ---- small font, 5 high, for signs
const F5 = {};
{
    const o = {
        A: "75755",
        B: "65656",
        C: "74447",
        D: "65556",
        E: "74647",
        F: "74644",
        G: "74557",
        H: "55755",
        I: "72227",
        J: "11157",
        K: "55655",
        L: "44447",
        O: "75557",
        P: "75744",
        R: "75655",
        S: "74717",
        T: "72222",
        U: "55557",
        V: "55552",
        X: "55255",
        Y: "55722",
        Z: "71247",
        0: "75557",
        1: "26227",
        2: "71747",
        3: "71717",
        4: "55711",
        5: "74717",
        6: "74757",
        7: "71122",
        8: "75757",
        9: "75717",
        "-": "00700",
        "/": "11244",
        "+": "02720",
        "?": "71202",
        "%": "51245",
        "=": "07070",
    };
    for (const k in o) F5[k] = [...o[k]].map(d => (+d).toString(2).padStart(3, "0"));
    Object.assign(F5, {
        M: ["10001", "11011", "10101", "10001", "10001"],
        N: ["1001", "1101", "1011", "1001", "1001"],
        W: ["10001", "10001", "10101", "10101", "01010"],
        Q: ["1110", "1010", "1010", "1110", "0011"],
        "#": ["01010", "11111", "01010", "11111", "01010"],
        ".": ["0", "0", "0", "0", "1"],
        ":": ["0", "1", "0", "1", "0"],
        "!": ["1", "1", "1", "0", "1"],
        "'": ["1", "1", "0", "0", "0"],
        ",": ["0", "0", "0", "1", "1"],
        " ": ["00", "00", "00", "00", "00"],
        "€": ["0111", "1000", "1110", "1000", "0111"],
        $: ["010", "111", "100", "111", "001", "111", "010"], // 7 high, it sticks out at the top and the bottom
        "£": ["0110", "0100", "1110", "0100", "1111"],
        "°": ["11", "11", "00", "00", "00"],
        "↓": ["010", "010", "111", "111", "010"],
        "↑": ["010", "111", "111", "010", "010"],
    });
}
// ---- body font, 7 high: the classic 5 x 7 character set, set proportionally
export const F7 = {};
{
    const hex =
        "0000000000 00005F0000 0007000700 147F147F14 242A7F2A12 2313086462 3649552250 0005030000 001C224100 0041221C00 14083E0814 08083E0808 0050300000 0808080808 0060600000 2010080402 3E5149453E 00427F4000 4261514946 2141454B31 1814127F10 2745454539 3C4A494930 0171090503 3649494936 064949291E 0036360000 0056360000 0814224100 1414141414 0041221408 0201510906 324979413E 7E1111117E 7F49494936 3E41414122 7F4141221C 7F49494941 7F09090901 3E4149497A 7F0808087F 00417F4100 2040413F01 7F08142241 7F40404040 7F020C027F 7F0408107F 3E4141413E 7F09090906 3E4151215E 7F09192946 4649494931 01017F0101 3F4040403F 1F2040201F 3F4038403F 6314081463 0708700807 6151494543 007F414100 0204081020 0041417F00 0402010204 4040404040 0001020400 2054545478 7F48444438 3844444420 384444487F 3854545418 087E090102 0C5252523E 7F08040478 00447D4000 2040443D00 7F10284400 00417F4000 7C04180478 7C08040478 3844444438 7C14141408 081414187C 7C08040408 4854545420 043F444020 3C4040207C 1C2040201C 3C4030403C 4428102844 0C5050503C 4464544C44".split(
            " ",
        );
    hex.forEach((h, i) => {
        let cols = h.match(/../g).map(b => parseInt(b, 16));
        while (cols.length > 1 && !cols[0]) cols.shift();
        while (cols.length > 1 && !cols[cols.length - 1]) cols.pop();
        F7[String.fromCharCode(32 + i)] = i ? cols : [0, 0, 0];
    });
    F7["°"] = [6, 9, 9, 6];
    F7["€"] = [20, 62, 85, 85, 65, 34];
    F7["£"] = [72, 126, 73, 65, 66];
    F7["↓"] = [16, 32, 126, 32, 16];
    F7["↑"] = [4, 2, 63, 2, 4];
}
// Money comes in hundredths (cents) and is written the way "money" in the config says
let whole, exact;
export function currency({ currency = "USD", locale = "en-US" } = {}) {
    const f = n => new Intl.NumberFormat(locale, { style: "currency", currency, minimumFractionDigits: n, maximumFractionDigits: n });
    whole = f(0);
    exact = f(2);
}
currency();
const spaced = s => s.replace(/[\u00a0\u202f]/g, " ");
export const money = cents => spaced(whole.format(Math.round(cents / 100))),
    moneyExact = cents => spaced(exact.format(cents / 100));
// Times are milliseconds since 1970, like Date.now()
export const hm = ms => (ms ? new Date(ms).toTimeString().slice(0, 5) : "--:--");
export const span = s => {
    const d = (s / 86400) | 0,
        h = (s / 3600) | 0,
        m = (s / 60) | 0;
    return d ? d + (d > 1 ? " days" : " day") : h ? h + " h " + (m % 60) + " m" : m + " min";
};
export const waited = ms => (ms > 2 * 864e5 ? Math.floor(ms / 864e5) + " days" : Math.max(0, Math.round(ms / 36e5)) + " h");
export const short = b =>
    b >= 1e9
        ? (b / 1e9).toFixed(1) + "G"
        : b >= 1e6
          ? (b / 1e6).toFixed(b >= 1e7 ? 0 : 1) + "M"
          : b >= 1000
            ? Math.round(b / 1000) + "K"
            : Math.round(b) + "";
export const gb = b => (b / 1e9).toFixed(b < 1e10 ? 1 : 0) + " GB";
// Fonts are plain ASCII with a few signs: accents go
export const plain = s =>
    String(s)
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/×/g, "x")
        .replace(/·/g, "-")
        .replace(/[đĐ]/g, "d");
export const smallWidth = s => [...String(s).toUpperCase()].reduce((t, c) => t + (F5[c] || F5["?"])[0].length + 1, -1);
export const textWidth = s => [...String(s)].reduce((t, c) => t + (F7[c] || F7["?"]).length + 1, -1);
export function small(s, x, y, c) {
    g.fillStyle = c;
    for (const ch of String(s).toUpperCase()) {
        const f = F5[ch] || F5["?"];
        const up = (f.length - 5) >> 1;
        for (let j = 0; j < f.length; j++) for (let i = 0; i < f[j].length; i++) if (f[j][i] === "1") g.fillRect(x + i, y + j - up, 1, 1);
        x += f[0].length + 1;
    }
    return x;
}
export function text(s, x, y, c, k = 1) {
    g.fillStyle = c;
    for (const ch of String(s)) {
        const f = F7[ch] || F7["?"];
        f.forEach((col, i) => {
            for (let j = 0; j < 8; j++) if ((col >> j) & 1) g.fillRect(x + i * k, y + j * k, k, k);
        });
        x += (f.length + 1) * k;
    }
    return x;
}
export function smallOutlined(s, x, y, c, edge) {
    for (const [a, b] of [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
    ])
        small(s, x + a, y + b, edge);
    small(s, x, y, c);
}
// Breaks text into lines no wider than w; what does not fit into n lines is cut
export function wrap(s, w, n, wide) {
    const out = [];
    let l = "";
    for (const word of plain(s).split(/\s+/)) {
        const k = l ? l + " " + word : word;
        if (wide(k) <= w) l = k;
        else {
            if (l) out.push(l);
            l = word;
            while (wide(l) > w) l = l.slice(0, -1);
        }
    }
    out.push(l);
    return out.slice(0, n);
}
export function textOutlined(s, x, y, c, edge) {
    for (const [a, b] of [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
    ])
        text(s, x + a, y + b, edge);
    text(s, x, y, c);
}

// ---- big clock digits, 12 x 20 with 3 pixel strokes and cut corners
const SEG = { 0: "abcdef", 1: "bc", 2: "abged", 3: "abgcd", 4: "fgbc", 5: "afgcd", 6: "afgedc", 7: "abc", 8: "abcdefg", 9: "abcdfg" };
const BARS = {
    a: [1, 0, 10, 3],
    b: [9, 1, 3, 9],
    c: [9, 10, 3, 9],
    d: [1, 17, 10, 3],
    e: [0, 10, 3, 9],
    f: [0, 1, 3, 9],
    g: [1, 8, 10, 3],
};
export function digit(n, x, y, on, off) {
    for (const k in BARS) if (!SEG[n].includes(k)) rect(x + BARS[k][0], y + BARS[k][1], BARS[k][2], BARS[k][3], off);
    for (const k of SEG[n]) rect(x + BARS[k][0], y + BARS[k][1], BARS[k][2], BARS[k][3], on);
}

// ---- flags: v = upright bands, h = lying bands, x = Nordic cross (field, cross, inner cross)
const FLAGS = {
    SI: "h white blue red",
    HR: "h red white blue",
    AT: "h red white red",
    DE: "h ink red butter",
    IT: "v moss white red",
    HU: "h red white moss",
    FR: "v blue white red",
    BE: "v ink butter red",
    IE: "v moss white orange",
    RO: "v blue butter red",
    BG: "h white moss red",
    CZ: "h white white red",
    SK: "h white blue red",
    PL: "h white white red red",
    NL: "h red white blue",
    LU: "h red white sky",
    ES: "h red butter butter red",
    PT: "v moss red red",
    EE: "h sky ink white",
    LV: "h brick white brick",
    LT: "h butter moss red",
    MT: "v white red",
    CY: "h white orange white",
    GR: "h blue white blue white blue",
    DK: "x red white white",
    SE: "x blue butter butter",
    FI: "x white blue blue",
    NO: "x red white blue",
    IS: "x blue white red",
    UA: "h blue butter",
    ID: "h red white",
    NG: "v moss white moss",
    AR: "h sky white sky",
    IN: "h orange white moss",
    MX: "v moss white red",
    CO: "h butter butter blue red",
    TH: "h red white blue white red",
    CA: "v red white white red",
    JP: "o white red",
    BD: "o moss red",
    CH: "+ red white",
    GE: "+ white red",
    GB: "# navy white red",
    AU: "* navy white red",
    NZ: "* navy white red",
    US: "= red white navy",
    BR: "o moss butter",
    KR: "o white red",
    TR: "o red white",
    CN: "h red red red",
};
export function flag(cc, x, y, w, h, t = 0, wave = 1) {
    const [kind, ...c] = (Object.hasOwn(FLAGS, cc) ? FLAGS[cc] : "h blue blue blue").split(" "),
        mid = [(w - 1) / 2, (h - 1) / 2]; // unknown country: plain blue
    // o = disc, + = cross, # = Union Jack, * = the same small in the corner, = is stripes with a blue corner
    const jack = (i, j, W, H) => {
        const a = Math.abs(i - (W - 1) / 2),
            b = Math.abs(j - (H - 1) / 2);
        return a < 1 || b < 1 ? c[2] : a < 2 || b < 2 || Math.abs(a * H - b * W) < W * 0.8 ? c[1] : c[0];
    };
    const special = {
        o: (i, j) => (Math.hypot(i - mid[0], j - mid[1]) < h * 0.33 ? c[1] : c[0]),
        "+": (i, j) =>
            (Math.abs(i - mid[0]) < h * 0.13 + 0.3 && Math.abs(j - mid[1]) < h * 0.36) ||
            (Math.abs(j - mid[1]) < h * 0.13 + 0.3 && Math.abs(i - mid[0]) < h * 0.36)
                ? c[1]
                : c[0],
        "#": (i, j) => jack(i, j, w, h),
        "*": (i, j) => (i < w / 2 && j < h / 2 ? jack(i, j, w / 2, h / 2) : (i * 5 + j * 3) % 11 === 0 ? c[1] : c[0]),
        "=": (i, j) => (i < w * 0.45 && j < h * 0.55 ? ((i + j) & 1 && w > 12 ? c[1] : c[2]) : j & 1 ? c[1] : c[0]),
    }[kind];
    for (let i = 0; i < w; i++) {
        const dy = Math.round((Math.sin(t * 5 - i * 0.7) * wave * i) / w);
        for (let j = 0; j < h; j++) {
            const k = special
                ? special(i, j)
                : kind === "v"
                  ? c[((i * c.length) / w) | 0]
                  : kind === "h"
                    ? c[((j * c.length) / h) | 0]
                    : Math.abs(j - (h - 1) / 2) < h / 8 + 0.4 || Math.abs(i - w * 0.36) < h / 8 + 0.4
                      ? c[1]
                      : c[0];
            rect(x + i, y + j + dy, 1, 1, P[k]);
        }
    }
    if (cc === "SI" && w > 12) {
        rect(x + 3, y + 1, 5, 5, P.navy);
        rect(x + 4, y + 6, 3, 1, P.navy);
        rect(x + 5, y + 3, 1, 1, P.white);
        rect(x + 4, y + 4, 3, 1, P.white);
    }
    if (cc === "HR" && w > 12)
        for (let i = 0; i < 25; i++) rect(x + (w >> 1) - 2 + (i % 5), y + (h >> 1) - 2 + ((i / 5) | 0), 1, 1, i & 1 ? P.white : P.red);
}
export const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)),
    light = h => {
        const [r, g, b] = rgb(h);
        return (r * 0.3 + g * 0.59 + b * 0.11) / 255;
    };
export const mix = (a, b, k) => {
    const p = rgb(a),
        q = rgb(b);
    return (
        "#" +
        p
            .map((v, i) =>
                Math.round(v + (q[i] - v) * k)
                    .toString(16)
                    .padStart(2, "0"),
            )
            .join("")
    );
};

// ---- people: 5 x 12, feet on y. pose: stand, walk, type, wave, sit, carry
let PARTY = false,
    BEAT = 0; // while a show runs, everybody in the cheering rooms jumps
export function crowd(jumps, beat) {
    PARTY = jumps;
    if (beat != null) BEAT = beat;
}
export function person(
    x,
    y,
    { shirt = P.blue, pants = P.navy, hair = P.bark, skin = P.skin, pose = "stand", f = 0, flip = false, hat = null } = {},
) {
    if (PARTY) {
        pose = "wave";
        f = BEAT >> 1;
        y -= [0, 2, 3, 2][(BEAT + (x | 0)) & 3];
    }
    x |= 0;
    y = (y | 0) - 12;
    const X = (dx, w) => (flip ? x + 5 - dx - w : x + dx);
    rect(X(1, 3), y, 3, 1, hair);
    rect(x, y + 1, 5, 1, hair);
    rect(X(0, 1), y + 2, 1, 1, hair);
    rect(X(1, 4), y + 2, 4, 1, skin);
    rect(X(1, 3), y + 3, 3, 1, skin);
    rect(X(3, 1), y + 2, 1, 1, P.ink);
    if (hat) {
        rect(x, y, 5, 1, hat);
        rect(X(1, 3), y - 1, 3, 1, hat);
    }
    rect(X(1, 3), y + 4, 3, 4, shirt);
    rect(x, y + 5, 5, 1, shirt);
    if (pose === "type") {
        rect(X(4, 3), y + 5, 3, 1, shirt);
        rect(X(6, 1), y + 5 + (f & 1), 1, 1, skin);
    } else if (pose === "wave") {
        rect(X(4, 1), y + 5 - (f & 1), 1, 1, shirt);
        rect(X(5, 1), y + 3 + (f & 1), 1, 1, skin);
        rect(X(0, 1), y + 6, 1, 1, skin);
    } else if (pose === "carry") {
        rect(X(4, 2), y + 5, 2, 1, skin);
    } else {
        rect(X(0, 1), y + 6, 1, 1, skin);
        rect(X(4, 1), y + 6, 1, 1, skin);
    }
    if (pose === "sit" || pose === "type") {
        rect(X(1, 4), y + 8, 4, 2, pants);
        rect(X(4, 1), y + 10, 1, 2, pants);
    } else if (pose === "walk" || pose === "carry") {
        const a = f & 3;
        rect(X(1, 3), y + 8, 3, 1, pants);
        if (a & 1) {
            rect(X(2, 1), y + 9, 1, 3, pants);
            rect(X(1, 2), y + 9, 2, 1, pants);
        } else {
            rect(X(0, 1), y + 10, 1, 2, pants);
            rect(X(1, 1), y + 9, 1, 1, pants);
            rect(X(3, 1), y + 9, 1, 1, pants);
            rect(X(4, 1), y + 10, 1, 2, pants);
        }
    } else {
        rect(X(1, 3), y + 8, 3, 1, pants);
        rect(X(1, 1), y + 9, 1, 3, pants);
        rect(X(3, 1), y + 9, 1, 3, pants);
    }
}
export const SPRITES = {
    llama: [
        "..w.w........",
        "..www........",
        ".wwkw........",
        "wwwww........",
        ".cww.........",
        "..ww.........",
        "..ww.........",
        "..wwwwwwwwwW.",
        "..wwwwwwwwwWW",
        "..wwwwwwwwww.",
        "...cwwwwwww..",
        "...ww...ww...",
        "...w.....w...",
        "...k.....k...",
    ],
    gallopA: ["..ww.....ww..", ".w.........w.", "k...........k"],
    gallopB: ["....ww.ww....", ".....w.w.....", "....k...k...."],
    deerA: [
        ".s.s.......",
        "..ssb......",
        ".bkbb......",
        "nbbb.......",
        "..brbbbbbw.",
        "..ybbbbbb..",
        "...btttbb..",
        "..b.d..d.b.",
        ".b..d...d.b",
        ".d.d....d.d",
    ],
    deerB: [
        ".s.s.......",
        "..ssb......",
        ".bkbb......",
        "nbbb.......",
        "..brbbbbbw.",
        "..ybbbbbb..",
        "...btttbb..",
        "...bd..db..",
        "...b..db...",
        "....d.d....",
    ],
    sleigh: [
        ".......rrr..........",
        "......wwwwr.........",
        "......fkff.w.lyl....",
        ".....wwwww..ssttb...",
        "..y.wrrwwr..stttb.y.",
        "..ry.rrrrrr.tttbbry.",
        "..ryyyyyyyyyyyyyyry.",
        "...rrrrrrrrrrrrrrrc.",
        "....rcccccccccccc...",
        "y....ccccccccccc....",
        "y....o.........o....",
        ".yyyyyyyyyyyyyyyyyy.",
    ],
    ufo: [
        ".............qqqqqqqq.............",
        "...........qqwwttttttqq...........",
        "..........qwtttgttgttttq..........",
        ".........qwtttmmggmmttttq.........",
        ".........qttttgkggkgtgttq.........",
        "........qqttttteeeeggtttqq........",
        "....sswwsSSSSSSSSSSSSSSSSsssss....",
        ".sswwssssssssssssssssssssssssssSS.",
        "ddyddddpddddgdddyydddgddddpddddydd",
        "..ssSSSSSSSSSSSSSSSSSSSSSSSSSSdd..",
        "......ddSSSSSSSSSSSSSSSSSSdd......",
        "..........ddaqqqqqqqqadd..........",
        ".............aqqwwqqa.............",
    ],
    rocket: [
        ".....r.....",
        "....rrr....",
        "...wwwww...",
        "...wkkkw...",
        "...wkqkw...",
        "...wkkks...",
        "..rwwwssr..",
        ".rrwwwssrr.",
        ".r.wwwss.r.",
        ".r.SSSSS.r.",
        "...kSSSk...",
    ],
    duck: [".yy...", "oky..y", ".yyyyy", "..yyy."],
    robot: ["..r..", "sssss", "skSks", "sssss", ".SSS.", "sssss", "ssysS", "sssss", ".S.S.", ".S.S.", "SS.SS"],
    cat: ["k...k....", "kk.kk...k", "kyky k..k".replace(" ", "k"), "kkkkkkkk.", ".kkkkkkk.", ".k.k.k.k."],
    heart: ["r.r", "rrr", ".r."],
    bomb: ["......y.", ".....w.r", "....w...", "..kkk...", ".kwkkk..", "kwkkkkk.", "kkkkkkk.", "kkkkkkk.", ".kkkkk..", "..kkk..."],
    arrow: [
        "k.......",
        "kk......",
        "kwk.....",
        "kwwk....",
        "kwwwk...",
        "kwwwwk..",
        "kwwwwwk.",
        "kwwkkkk.",
        "kwkwk...",
        "kk.kwk..",
        "....kk..",
    ],
    fern: ["l.l.l", ".lll.", "l.l.l", ".ppp.", ".ppp."],
    dino: [
        "..............www.",
        "..............wkww",
        "...............www",
        "w...w.w.w.w..ww...",
        ".wwwwwwwwwwwww....",
        "...w.w.w.w.w......",
        "...w......w.......",
        "..ww.....ww.......",
    ],
    floppy: ["bbbbbbb", "bbsssbb", "bbssSbb", "bbbbbbb", "bwwwwwb", "bwwwwwb", "bwwwwwb"],
    snowman: [
        "..kkk...",
        "..kkk...",
        ".kkkkk..",
        "..www...",
        "..wkwo..",
        ".rrrrr..",
        ".wwwww..",
        "wwwkwww.",
        "wwwwwww.",
        "wwwkwww.",
        ".wwwww..",
    ],
};
export const COLORS = {
    w: P.white,
    W: P.silver,
    k: P.ink,
    c: P.sand,
    s: P.silver,
    S: P.steel,
    r: P.red,
    y: P.butter,
    l: P.leaf,
    p: P.clay,
    b: P.tan,
    o: P.orange,
};
export const DEER = { b: P.tan, t: P.sand, d: P.brown, s: P.beige, k: P.ink, n: P.ink, r: P.red, y: P.butter, w: P.white },
    SLEIGH = {
        r: P.red,
        c: P.brick,
        w: P.white,
        f: P.skin,
        k: P.ink,
        y: P.butter,
        o: P.orange,
        l: P.leaf,
        s: P.sand,
        t: P.tan,
        b: P.brown,
    };
export const UFO = {
    q: P.sky,
    a: P.aqua,
    t: P.teal,
    w: P.white,
    k: P.ink,
    m: P.mint,
    g: P.lime,
    e: P.leaf,
    s: P.silver,
    S: P.steel,
    d: P.dusk,
    y: P.butter,
    p: P.pink,
};

// ---- furniture for rooms. A room is 21 high: 20 and the floor line; feet stand on r.y + 20
export function sign(x, y, s, bg = P.ink, fg = P.cream) {
    const w = smallWidth(s);
    rect(x, y, w + 4, 7, bg);
    small(s, x + 2, y + 1, fg);
    return x + w + 4;
}
export function shell(r, wall, low, trim) {
    rect(r.x, r.y, r.w, 13, wall);
    rect(r.x, r.y + 13, r.w, 7, low);
    rect(r.x, r.y + 13, r.w, 1, trim);
    rect(r.x, r.y + 20, r.w, 1, P.bark);
}
export function lamp(x, y, on = true) {
    rect(x + 1, y, 1, 2, P.ink);
    rect(x, y + 2, 3, 1, P.clay);
    if (on) rect(x, y + 3, 3, 1, P.butter);
}
export function mac(x, y, scr) {
    rect(x, y - 9, 8, 9, P.beige);
    rect(x + 7, y - 8, 1, 8, P.sand);
    rect(x + 1, y - 8, 6, 5, P.ink);
    rect(x + 2, y - 7, 4, 3, scr);
    rect(x + 4, y - 2, 3, 1, P.steel);
}
export function desk(x, y, w, c = P.brown) {
    rect(x, y, w, 1, P.tan);
    rect(x, y + 1, w, 1, c);
    rect(x + 1, y + 2, 1, 5, c);
    rect(x + w - 2, y + 2, 1, 5, c);
}
export function box(x, y, w = 6, h = 5) {
    rect(x, y - h, w, h, P.tan);
    rect(x, y - h, w, 1, P.sand);
    rect(x + (w >> 1), y - h, 1, h, P.butter);
    rect(x + w - 1, y - h + 1, 1, h - 1, P.brown);
}
// Lights out: the tenant should be here and is not
export function closed(r, t) {
    rect(r.x, r.y, r.w, 21, "#100c1c");
    dither(r.x, r.y, r.w, 21, "#2a2038", 0.3);
    for (const [y0, tilt] of [
        [3, 3],
        [13, -3],
    ])
        for (let k = 1; k < r.w - 1; k++) {
            const y = r.y + y0 + Math.round((tilt * k) / r.w);
            rect(r.x + k, y, 1, 4, k % 17 === 5 ? P.sand : P.tan);
            rect(r.x + k, y + 3, 1, 1, P.bark);
            if (k === 4 || k === r.w - 6) rect(r.x + k, y + 1, 1, 1, P.ink);
        }
    const w = smallWidth("CLOSED") + 6,
        x = r.x + ((r.w - w) >> 1);
    rect(x, r.y + 6, w, 9, P.ink);
    rect(x + 1, r.y + 7, w - 2, 7, ((t * 2) | 0) & 1 ? P.red : P.brick);
    small("CLOSED", x + 3, r.y + 8, P.white);
}

// Nobody lives here yet: the tenant never sent a reading
export function vacant(r, label, t) {
    rect(r.x, r.y, r.w, 20, "#262140");
    dither(r.x, r.y, r.w, 13, "#322b52", 0.35);
    rect(r.x, r.y + 13, r.w, 7, "#1d1932");
    rect(r.x, r.y + 20, r.w, 1, P.bark);
    const w = smallWidth("FOR RENT") + 6,
        x = r.x + ((r.w - w) >> 1),
        sway = Math.round(Math.sin(t * 1.3 + r.x));
    rect(x + 6, r.y, 1, 7, P.steel);
    rect(x + w - 7, r.y, 1, 7, P.steel);
    rect(x + sway, r.y + 7, w, 9, P.brown);
    rect(x + 1 + sway, r.y + 8, w - 2, 7, P.cream);
    small("FOR RENT", x + 3 + sway, r.y + 9, P.brick);
    const drop = 4 + Math.round((Math.sin(t * 0.5 + r.x) + 1) * 4),
        sx = r.x + r.w - 6;
    rect(sx, r.y, 1, drop, "#57507c");
    rect(sx - 1, r.y + drop, 3, 2, "#6d6594");
    small(label, r.x + 2, r.y + 1, "#57507c");
}
// The tenant used to send readings and stopped: lights out, no alarm. Unknown is never drawn as "fine"
export function asleep(r, label, t) {
    rect(r.x, r.y, r.w, 20, "#231f3d");
    dither(r.x, r.y, r.w, 20, "#2f2a50", 0.4);
    rect(r.x, r.y + 20, r.w, 1, P.bark);
    sign(r.x + 1, r.y + 1, label, P.ink, P.lilac);
    small("NO NEWS", r.x + 4, r.y + 11, "#7d86c0");
    text("z", r.x + r.w - 9, r.y + 9 - (((t * 2) | 0) & 3), "#7d86c0");
}
