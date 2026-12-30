// Asks every website and service. One that misses is asked again after a minute, three misses in a row raise the alarm.
// When not a single website answers, nobody can tell whether it is your line or your server: the windows go dark (not known), and after three rounds
// the alarm says "Every site". With only one website in the config that one gets the blame.
export const every = 60;

export async function collect({ options, previous, memory, check, now }) {
    const minutes = options.minutes || 5,
        sites = Object.entries(options.sites || {}),
        services = Object.entries(options.services || {});
    if (!sites.length && !services.length) return null;
    const old = Object.fromEntries((previous?.sites || []).map(s => [s.name, s])),
        ask = async list => Promise.all(list.map(async ([name, url]) => [name, await check(url)])),
        full = !previous || previous.missed || now - (memory.full || 0) >= minutes * 60000 - 5000;

    const sick = sites.filter(([n]) => old[n]?.misses);
    let answers = new Map(await ask(full ? sites : sick));
    if (answers.size && answers.size < sites.length && ![...answers.values()].some(Boolean))
        answers = new Map([...answers, ...(await ask(sites.filter(([n]) => !answers.has(n))))]); // does anybody answer?
    if (full) memory.full = now;

    const nobody = sites.length > 1 && answers.size === sites.length && ![...answers.values()].some(Boolean);
    const judge = (name, ok, was) => ({ name, ok, misses: ok ? 0 : (was?.misses || 0) + 1, since: ok ? null : was?.since || now });
    const result = {
        sites: sites.map(([name]) => {
            if (nobody) return { name, misses: old[name]?.misses || 0, since: old[name]?.since }; // no "ok" = not known
            return answers.has(name) ? judge(name, answers.get(name), old[name]) : old[name];
        }),
        services: await Promise.all(
            services.map(async ([name, what]) =>
                judge(
                    name,
                    await check(what),
                    previous?.services.find(s => s.name === name),
                ),
            ),
        ),
        missed: nobody ? (previous?.missed || 0) + 1 : 0,
        since: nobody ? previous?.since || now : null,
    };
    const alarms = [...(nobody ? [] : result.sites), ...result.services]
        .filter(s => s.misses >= 3)
        .map(({ name, since }) => ({ name, since }));
    if (result.missed >= 3) alarms.unshift({ name: "Every site", since: result.since });
    return { ...result, alarms };
}
