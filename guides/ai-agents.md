# AI agents and their fuel

## Claude Code: a robot for every session

A robot types while Claude works, raises its arm when Claude waits for your permission, and goes home when it is done. Claude Code can post its hooks to an address, so there is no script. Add this to `~/.claude/settings.json`, and keep the hooks that are there already: when an event such as `Stop` has a list, add this entry to the list instead of replacing it.

```json
{
  "hooks": {
    "UserPromptSubmit": [{ "hooks": [{ "type": "http", "url": "http://127.0.0.1:8484/push/agents", "timeout": 2 }] }],
    "PostToolUse": [{ "hooks": [{ "type": "http", "url": "http://127.0.0.1:8484/push/agents", "timeout": 2 }] }],
    "Notification": [{ "matcher": "permission_prompt|elicitation_dialog", "hooks": [{ "type": "http", "url": "http://127.0.0.1:8484/push/agents", "timeout": 2 }] }],
    "Stop": [{ "hooks": [{ "type": "http", "url": "http://127.0.0.1:8484/push/agents", "timeout": 2 }] }],
    "SessionEnd": [{ "hooks": [{ "type": "http", "url": "http://127.0.0.1:8484/push/agents", "timeout": 2 }] }]
  }
}
```

Claude Code sends the whole hook message, with your prompt or the answer of a tool in it, to the tower on your own computer. The tower keeps the session number and the name of the project folder, for half an hour, and drops the rest at once. A message above 256 KB is refused and Claude Code goes on; the robot stays as it was. When the tower is off, Claude Code just goes on too.

This is for sessions on the same computer as the tower. From another computer do not send the whole message: make the hook a small command that pushes only `{ "agent": "<folder>", "state": "working" }` through SSH, see "From another computer" in [connect-data.md](connect-data.md).

## Any other agent

Call this from whatever hook or wrapper your agent has:

```
curl --json '{"agent":"docs","state":"working"}' http://127.0.0.1:8484/push/agents
```

`state` is `working`, `waiting` or `gone`. An agent that says nothing for half an hour goes home by itself.

## Fuel: the weekly limit

Claude Code tells its status line how much of the weekly limit is used (Pro and Max plans, after the first answer of a session). `tenants/fuel/claude-statusline.js` is a small status line that passes the number on:

```json
{ "statusLine": { "type": "command", "command": "node ~/mini-tower/tenants/fuel/claude-statusline.js" } }
```

Your owner may have a status line already. Then do not replace it: let the old script hand the same input to this one too.

For another provider push `{ "used": 0.46, "resets": <time in milliseconds>, "days": 7 }`. The white line on the tank is what should be left if 90 % of the limit is spread evenly over the time; red means it goes faster than that.
