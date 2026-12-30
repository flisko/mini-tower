// The buttons under the demo. In a real tower only this happens: the first click switches the sound on, because browsers want a click first.
import { world } from "./world.js";

const nav = document.querySelector("nav"),
    key = nav.querySelector("[data-sound]");
let loud = null,
    repaired = 0;
const setSound = on => {
    loud = on;
    globalThis.tower.sound(on);
    key.textContent = "Sound: " + (on ? "on" : "off");
    key.setAttribute("aria-pressed", on);
};

nav.addEventListener("click", ({ target }) => {
    const { show, mood } = target.dataset;
    if (target === key) setSound(!loud);
    if (show) {
        if (loud === null) setSound(true); // the first show comes with sound, unless somebody switched it off before
        globalThis.tower.play(show);
    }
    if (mood) {
        globalThis.tower.mood(mood);
        clearTimeout(repaired);
        repaired = setTimeout(() => globalThis.tower.mood("busy"), 30000);
    }
});
if (!globalThis.webkit?.messageHandlers?.volume)
    document.getElementById("c").addEventListener("click", () => loud === null && setSound(true), { once: true });

const waiting = setInterval(() => {
    if (world.gotAt < 0) return;
    clearInterval(waiting);
    const demo = !!world.layout.demo && !globalThis.webkit?.messageHandlers?.volume && !new URLSearchParams(location.search).has("clean");
    nav.hidden = !demo;
    document.body.classList.toggle("demo", demo);
}, 200);
