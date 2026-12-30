// A status line for Claude Code that also fills the tank: Claude Code hands every status line the state of your weekly limit, this one passes it on.
// ~/.claude/settings.json: "statusLine": { "type": "command", "command": "node ~/mini-tower/tenants/fuel/claude-statusline.js" }
let input = "";
for await (const part of process.stdin) input += part;
const { rate_limits: limits, model } = JSON.parse(input),
    week = limits?.seven_day;
const line = [
    model?.display_name,
    limits?.five_hour && `5 h ${Math.round(limits.five_hour.used_percentage)}%`,
    week && `week ${Math.round(week.used_percentage)}%`,
];
console.log(line.filter(Boolean).join(" | "));
if (week)
    await fetch(`http://127.0.0.1:${process.env.TOWER_PORT || 8484}/push/fuel`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ used: week.used_percentage / 100, resets: week.resets_at * 1000, days: 7 }),
        signal: AbortSignal.timeout(1000),
    }).catch(() => {}); // no tower, no problem
