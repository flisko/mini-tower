// Do next: the window under the clock says what waits for you, one thing at a time. It has no room, the pointer shows it on the billboard.
// Reading: { list: [{ title: "Call the bank", line: "before noon" }] }.
import {} from "../../engine/kit.js";

export default {
    name: "Do next",
    outside: { x: 3, y: 2, w: 82, h: 39 },
    card({ data, turn }) {
        const l = data.list;
        if (!l.length) return { text: ["All clear", "Nothing waits for you"] };
        const k = turn % l.length;
        return { text: [l[k].title, l[k].line || ""], n: k, of: l.length };
    },
    news({ data }) {
        return data.list.slice(0, 1).map(x => x.title);
    },
    demo() {
        return {
            list: [
                { title: "Pack #1021", line: "Two mugs, one poster" },
                { title: "Answer a customer", line: "Asked for a bigger size" },
            ],
        };
    },
};
