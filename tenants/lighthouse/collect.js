// Config: { "name": "Game server", "check": "port:25565" }, see check() in lib/checks.js. Without a check it waits for pushed readings.
import { alive } from "../../lib/checks.js";

export const every = 10;
export async function collect({ options, previous, check, now }) {
    return options.check ? alive(await check(options.check), previous, now, options.name || "Lighthouse") : null;
}
