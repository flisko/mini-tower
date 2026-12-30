// Asks GitHub for the number of stars. A higher number than ever before starts the show "star".
// Without GITHUB_TOKEN in .env GitHub allows 60 questions an hour, so it asks every five minutes, with one every minute.
const token = () => process.env.GITHUB_TOKEN;
export const every = token() ? 60 : 300;

export async function collect({ options, get }) {
    if (!options.repo) return null;
    const r = await get(`https://api.github.com/repos/${options.repo}`, {
        headers: { accept: "application/vnd.github+json", ...(token() && { authorization: "Bearer " + token() }) },
    });
    return { repo: options.repo, stars: r.stargazers_count };
}
export function receive(reading, { memory, event, now }) {
    const { stars, repo = "" } = reading,
        day = new Date(now).toDateString();
    if (memory.repo !== repo) Object.assign(memory, { repo, most: stars, last: stars, morning: stars, day }); // the first look is no news
    if (memory.day !== day) Object.assign(memory, { day, morning: memory.last }); // today counts from the last number of yesterday
    if (stars > memory.most) event("star", { stars, added: stars - memory.most, repo }); // taking a star back and giving it again is no news either
    memory.most = Math.max(memory.most, stars);
    memory.last = stars;
    return { ...reading, today: Math.max(0, stars - memory.morning) };
}
