// Three ways in: Claude Code posts its hooks here (guides/ai-agents.md), any other agent pushes { agent: "docs", state: "working" | "waiting" | "gone" },
// or a script pushes the whole list { agents: [...] }, which replaces everything before.
// Of a hook only the session number and the name of the folder are kept, never what was said.
import { Misfit } from "../../lib/reading.js";

export const every = 5,
    fresh = 3600,
    raw = true; // a push may look different from reading.json, receive() turns it into that
const LIMIT = 30 * 60000, // an agent nobody heard of for half an hour went home
    MOST = 50;

function present(memory, now) {
    const list = Object.entries(memory.agents || {})
        .filter(([, a]) => now - a.at < LIMIT)
        .slice(-MOST);
    memory.agents = Object.fromEntries(list);
    return { agents: list.map(([, { name, state }]) => ({ name, state })) };
}
export function collect({ memory, now }) {
    return memory.agents ? present(memory, now) : null;
}

const HOOKS = {
    UserPromptSubmit: "working",
    PreToolUse: "working",
    PostToolUse: "working",
    Notification: "waiting",
    PermissionRequest: "waiting",
    Stop: "gone",
    SessionEnd: "gone",
};
const STATES = ["working", "waiting", "gone"];
const word = (v, other = "") => (typeof v === "string" && v ? v.slice(0, 40) : other);
export function receive(reading, { memory, now, pushed }) {
    if (!pushed) return reading;
    if (reading.agents !== undefined) {
        if (!Array.isArray(reading.agents)) throw new Misfit('"agents" should be a list');
        reading.agents.forEach((a, i) => {
            if (!word(a?.name) || !STATES.includes(a.state))
                throw new Misfit(`agents[${i}] should look like { "name": "docs", "state": "working" }, with ${STATES.join(", ")}`);
        });
        const list = reading.agents.filter(a => a.state !== "gone").slice(0, MOST);
        memory.agents = Object.fromEntries(list.map((a, i) => ["list " + i, { name: word(a.name), state: a.state, at: now }]));
        return present(memory, now);
    }
    const hook = reading.hook_event_name,
        id = word(hook ? reading.session_id : reading.agent, ""),
        state = hook ? HOOKS[hook] : reading.state;
    if (!hook && (!id || !STATES.includes(state)))
        throw new Misfit(`say { "agent": "docs", "state": "working" }, with ${STATES.join(", ")}`); // a hook nobody knows is fine
    memory.agents ??= {};
    if (id && state === "gone") delete memory.agents[id];
    else if (id && (state === "working" || state === "waiting")) {
        const folder = String(reading.cwd || "")
            .split(/[\\/]/)
            .filter(Boolean)
            .pop();
        memory.agents[id] = { name: word(hook ? folder : id, "agent"), state, at: now };
    }
    return present(memory, now);
}
