# Mini Tower

![A pixel-art tower: an order arrives and a giant printer prints its number](docs/order.gif)

A pixel-art tower for the small screen next to your computer. Every room has a tenant that shows one real thing: sales, visitors, websites, builds, your AI agents, the 3D printer. When an order comes in, a UFO drops a crate, the whole house jumps and it rains the amount in coins.

**[Try it in your browser](https://flisko.github.io/mini-tower/)** and press "New order".

## Start

You need [Node](https://nodejs.org) 20.12 or newer. There is nothing to install.

```
git clone https://github.com/flisko/mini-tower
cd mini-tower
npm start
```

Open http://127.0.0.1:8484. Processor, memory, disk and network are real right away. A room nobody has moved into says FOR RENT.

To look around with made-up numbers first, run `npm run demo` instead (stop it with Ctrl+C before you start the real one).

## Make it yours with a coding agent

The repository is written for it. [AGENTS.md](AGENTS.md) explains the structure, the guides cover the usual jobs, and a tool turns any room into a PNG so the agent can see what it drew. Open the folder in Claude Code, Codex, Cursor or whatever you use and say what you want:

> Watch my three websites and my Postgres container.

> Connect the sales room to my Stripe account.

> Add a room for my coffee machine. A barista, and the cup fills up during the day.

> When somebody signs up, play a show with a hot air balloon.

> Show my Claude Code sessions as robots.

## Tenants

Websites, builds, GitHub stars, weather, processor, memory, disk and network work from the config. Sales, orders, visitors, mail and 3D printers wait for your numbers.

<details>
<summary>All of them</summary>

| Tenant | Shows | Data |
|---|---|---|
| `engines` `tank` `metro` `disk` | processor, memory, network, storage | works by itself |
| `disco` | the graphics processor; it opens when the chip has work | macOS, NVIDIA |
| `watch` | websites, ports, containers, programs; three misses raise the alarm | config |
| `deploy` | the newest build of your repositories; a rocket when one passes | config (GitHub) |
| `stars` | the stars of a repository; a shooting star for each new one | config (GitHub) |
| `weather` | sun, clouds, rain, snow, fog over the town | config (Open-Meteo) |
| `lighthouse` | one service you care about | config |
| `cloud` | a Cloudflare tunnel, requests travel down the pipe | config or push |
| `agents` | AI agents at work; one that waits for you raises its arm | [Claude Code hooks](guides/ai-agents.md) or push |
| `fuel` | what is left of your weekly AI limit | [Claude Code status line](guides/ai-agents.md) or push |
| `sales` `orders` `inbox` `visitors` `printers` `van` `todo` `helpdesk` | month against last month, the oldest order, unanswered mail, people on your site, print progress, parcels, your next task, a support bot | [push or a small collector](guides/connect-data.md) |

</details>

"Push" means one line from any script:

```
curl --json '{"now":7,"today":312}' http://127.0.0.1:8484/push/visitors
curl --json '{"kind":"order","no":"#1024","cents":4990,"country":"SE"}' http://127.0.0.1:8484/event
```

## Change it by hand

Everything is in `config.json`, written at the first start: who lives on which floor, your websites and repositories, currency, and how loud a show may be by day and at night. [AGENTS.md](AGENTS.md#the-config) lists the options.

One tenant is one folder:

```
tenants/stars/room.js      draws the room and its window
tenants/stars/reading.json what a reading looks like
tenants/stars/collect.js   asks GitHub
shows/star.js              plays when a new star arrives
```

`node tools/new-tenant.js coffee` starts a new one.

## On a screen

It runs in any browser. On a Mac there is a small app that fills the second screen and gets out of the way when you touch the mouse button or the keyboard, see [guides/screens.md](guides/screens.md). It was made for a 5" display with 1280 x 720 pixels and scales to any size.

## Private by design

- The server only answers the computer it runs on. Other websites in your browser cannot read it or send it anything.
- It sends nothing anywhere, except the questions you switch on in the config: your websites, GitHub, the weather.
- Secrets live in `.env`. Programs the tower starts do not get them, and the log hides them.
- Of `config.json` the browser gets the names, the floors, the currency and the volume, nothing else. Neither file is in git.
- A reading keeps only the fields its `reading.json` names. The last 30 events are saved in `data/`, on your computer.

## Good to know

- The tests run on macOS, Linux and Windows with Node 20 and 24. The full-screen app is only for the Mac.
- The picture takes about a quarter of one processor core on an M4 Mac mini.
- `npm test` draws every tenant and every show. Please run it before a pull request, and add a picture of what you drew.

The idea of a retro screen on this kind of case comes from [Wokyintosh](https://github.com/SalarFarahani/Wokyintosh). MIT license.
