// Sounds, all made here from waves and noise: no files. A show lists them as [second, (at, event) => ...] and builds them from tone, hiss and bell.
let on = false,
    audio = null,
    out = null,
    noise = null,
    idle = 0;
export function sound(yes) {
    on = yes;
}
export const soundState = () => (on ? (audio ? audio.state : "ready") : "off");
export function wake(context) {
    if (!audio) {
        audio = context || new AudioContext();
        const c = audio.createDynamicsCompressor();
        out = audio.createGain();
        out.gain.value = 0.8;
        out.connect(c).connect(audio.destination);
    }
    if (!context) {
        audio.resume();
        clearTimeout(idle);
        idle = setTimeout(() => audio.suspend(), 20000);
    } // a running engine keeps the computer awake
}
// The Mac app sets the volume of the Mac for the show and puts it back; a browser can only be quieter than the computer
export function play(make, e, volume = 40) {
    if (!on) return;
    const app = globalThis.webkit?.messageHandlers?.volume;
    wake();
    if (app) app.postMessage(volume);
    else out.gain.value = 0.8 * Math.min(1, volume / 40);
    make(audio.currentTime + 0.03, e);
}
// Note numbers like on a piano: 60 = middle C, 72 = one octave up
export const hz = n => 440 * 2 ** ((n - 69) / 12);
function shape(at, len, vol) {
    const v = audio.createGain();
    v.gain.setValueAtTime(0.0001, at);
    v.gain.exponentialRampToValueAtTime(vol, at + 0.004);
    v.gain.exponentialRampToValueAtTime(0.0001, at + len);
    v.connect(out);
    return v;
}
export function tone(at, f, len, vol, type = "square", to = f) {
    const o = audio.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f, at);
    if (to !== f) o.frequency.exponentialRampToValueAtTime(to, at + len);
    o.connect(shape(at, len, vol));
    o.start(at);
    o.stop(at + len + 0.02);
}
export function hiss(at, len, vol, f, q = 1, to = f) {
    if (!noise) {
        noise = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
        const d = noise.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const s = audio.createBufferSource(),
        b = audio.createBiquadFilter();
    s.buffer = noise;
    s.loop = true;
    b.type = "bandpass";
    b.Q.value = q;
    b.frequency.setValueAtTime(f, at);
    b.frequency.exponentialRampToValueAtTime(to, at + len);
    s.connect(b).connect(shape(at, len, vol));
    s.start(at, Math.random() * 0.5);
    s.stop(at + len + 0.02);
}
export const bell = (at, f, vol, len) =>
    [
        [1, 1],
        [1.5, 0.45],
        [2.01, 0.5],
        [2.76, 0.3],
        [3.72, 0.18],
    ].forEach(([k, v], i) => tone(at, f * k, len / (1 + i * 0.5), vol * v, "sine"));
