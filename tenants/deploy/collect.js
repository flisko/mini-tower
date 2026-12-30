// Asks GitHub how the newest commit of every repository is doing: checks (GitHub Actions and apps) and statuses (Vercel, Netlify and others report there).
// "passed" needs at least one success and no failure. It says that the build is good; whether that is a deploy depends on what your checks do.
// Private repositories and more than two of them need GITHUB_TOKEN in .env, a fine-grained token that may read: contents, checks, commit statuses.
const token = () => process.env.GITHUB_TOKEN;
export const every = token() ? 60 : 600;

export function verdict(checks, { state, statuses }) {
    const results = checks.map(c => c.conclusion);
    if (results.some(r => /^(failure|timed_out|startup_failure)$/.test(r)) || (statuses.length && /failure|error/.test(state)))
        return "failed";
    if (checks.some(c => c.status !== "completed") || (statuses.length && state === "pending")) return "building";
    return results.includes("success") || (statuses.length && state === "success") ? "passed" : "unknown"; // no checks at all, or only cancelled ones
}
async function allChecks(ask) {
    const list = [];
    for (let page = 1; page <= 10; page++) {
        const r = await ask(`/check-runs?per_page=100&page=${page}`);
        list.push(...r.check_runs);
        if (list.length >= r.total_count || !r.check_runs.length) return { list, all: list.length >= r.total_count };
    }
    return { list, all: false };
}
export async function look(repo, get) {
    const ask = p =>
        get(`https://api.github.com/repos/${repo}/commits/HEAD${p}`, {
            headers: { accept: "application/vnd.github+json", ...(token() && { authorization: "Bearer " + token() }) },
        });
    const [commit, { list: checks, all }, status] = await Promise.all([ask(""), allChecks(ask), ask("/status")]),
        state = verdict(checks, status);
    const times = [
        ...checks.map(c => c.completed_at || c.started_at),
        ...status.statuses.map(s => s.updated_at),
        commit.commit.committer.date,
    ];
    return {
        name: repo.split("/").pop(),
        id: repo,
        sha: commit.sha,
        state: state === "passed" && !all ? "unknown" : state,
        at: Math.max(...times.filter(Boolean).map(Date.parse)),
    };
}
export async function collect({ options, get }) {
    const { repos = [] } = options;
    if (!repos.length) return null;
    if (repos.length > 4) throw new Error("four repositories are the most the room and its window can show");
    return { repos: await Promise.all(repos.map(r => look(r, get))) };
}
export function receive(reading, { memory, event }) {
    const colors = ["#d8343f", "#f7d27a", "#3c6fb3"],
        was = memory.repos || {};
    memory.repos = {};
    reading.repos.forEach((r, i) => {
        const key = r.id || r.name,
            before = Object.hasOwn(was, key) ? was[key] : null;
        if (r.state === "passed" && before && (before.state !== "passed" || before.sha !== r.sha))
            event("live", { name: r.name, text: "PASSED", color: colors[i] }); // the first look is no news
        memory.repos[key] = r.state === "unknown" && before ? before : { state: r.state, sha: r.sha };
    });
    return reading;
}
