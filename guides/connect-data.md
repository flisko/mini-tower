# Connect real data

First find out where the truth lives and who may read it. Then choose:

- **`collect.js`** when the tower can ask: an API, a database, a file, a program on this computer.
- **Push** when something else already knows: a cron job, a webhook handler, a script in another language, another computer.

```
curl --json "{\"waiting\":3,\"oldest\":$(date +%s)000,\"drafts\":1}" http://127.0.0.1:8484/push/inbox
```

The answer is `204` when it was taken, otherwise a sentence that says what is wrong. The tenant has to live in the tower (`floors` or `outside` in the config), the reading has to fit its `reading.json`, and 256 KB is the most. (`curl --json` needs curl 7.82 or newer; older ones take `-H "content-type: application/json" -d '...'`.)

## Readings that wait for you

| Tenant | Reading |
|---|---|
| `sales` | `{ months: [{ m: "2026-11", cents, n }, { m: "2026-12", cents, n }], days: [cents, ...] }` this month last; `days` has one number for each day so far |
| `orders` | `{ open: [{ no: "#1024", paid, done: 1, total: 3 }], hours: 48 }` `hours` = what you promise |
| `inbox` | `{ waiting: 3, oldest, drafts: 1 }` |
| `visitors` | `{ now: 7, today: 312 }` |
| `printers` | `{ printers: [{ id: "MK4", state: "printing", percent: 64, left: 42, job: "Vase" }], waiting: 5 }` |
| `van` | `{ ready: 3, packing: 1 }` |
| `todo` | `{ list: [{ title: "Call the bank", line: "before noon" }] }` |
| `helpdesk` | `{ busy: false, pages: 206, since }` |
| `fuel` | `{ used: 0.46, resets, days: 7 }` |
| `agents` | see [ai-agents.md](ai-agents.md) |

Shows that start by themselves: a new order (`orders`), a finished or failed print (`printers`), parcels handed over (`van`). An order can carry more for its show: `cents`, `country: "SE"`, `name`, `facts: ["2 pcs", "1.2 kg"]`, `hex` (colour of the number), `express`, `heavy`.

`oldest`, `paid`, `since` and `resets` are times in milliseconds. `helpdesk` is not in the example config, give it a floor first.

A pushed reading counts for 15 minutes; `sales` 25 hours, `fuel` a day, `agents` an hour, `helpdesk`, `lighthouse` and `cloud` less than a minute, because they are meant for a check in the config. Change it with `"fresh": seconds` in the config.

## A collector, step by step

1. Look up the current documentation of the service. Create the smallest read-only key it offers.
2. Put the key into `.env`: `STATS_KEY=...`. Read it with `process.env.STATS_KEY`. A program you start with `sh()` does not get it unless you hand it over: `sh("psql", [...], { env: { PGPASSWORD: process.env.PGPASSWORD } })`.
3. Call it once from the command line and look at the real answer.
4. Write `collect()`: ask, translate into the shape above, return. When something does not work, throw an error with a short text and without data in it: the server logs it once, and the room goes dark by itself when the reading gets old. Never return zeros for "I do not know".
5. Set `every` to what the service allows. Pages of results: follow them all, otherwise the sum is wrong.
6. Compare the number on the tower with the number in the service's own dashboard. Refunds, taxes, test orders and time zones are the usual reasons for a difference.

```js
// tenants/visitors/collect.js: an example with a made-up service
export const every = 60;
export async function collect({ options, get }) {
    const r = await get(`https://stats.example.com/api/v1/sites/${options.site}/live`, { headers: { authorization: "Bearer " + process.env.STATS_KEY } });
    return { now: r.live, today: r.visits_today };
}
```

## What to look for

- **Stripe:** `sales` from paid payments minus refunds, amounts are already in hundredths (not for currencies like JPY). A restricted key with read access to charges is enough.
- **Shopify, WooCommerce:** `orders` = paid and not fulfilled, `sales` = paid orders of this month and the last ones, `van` = labels bought but not handed over.
- **Mail:** `inbox` counts messages without an answer. IMAP or the provider's API with read access; push only the counts, no names or subjects.
- **Plausible, Umami, Fathom, Matomo:** all have a number for visitors right now.
- **3D printers:** OctoPrint, Klipper (Moonraker), Prusa and Bambu all report state, percent and time left on the local network. Translate their words into printing, paused, finished, failed, idle, offline.
- **Your own database:** `sh("psql", ["-Atc", "select count(*) from ..."])` with a user who may only read, or `sh("sqlite3", ["-readonly", file, "select ..."])`.
- **Home Assistant:** its REST API gives every sensor with a long-lived token; good for an own tenant.
- **Docker, ports, websites:** `watch` does it from the config, no code.

These are starting points, not finished connectors. Check names and fields in the documentation.

## From another computer

The server only listens to its own computer, and that should stay so. Send through SSH:

```
echo '{"ready":3}' | ssh tower-computer "curl -s --json @- http://127.0.0.1:8484/push/van"
```

With a key that is allowed to log in without a password this works from cron, the Windows Task Scheduler or a webhook handler.
