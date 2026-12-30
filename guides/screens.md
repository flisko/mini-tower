# Put it on a screen

The picture is 16:9 and scales to any size. 1280 x 720 fits perfectly: one art pixel is 4 x 4 screen pixels.

## Any computer

Start the server (`npm start`), open `http://127.0.0.1:8484` and make the browser full screen. Click the picture once to switch the sound on; browsers want a click first.

## Mac, as an app that gets out of the way

Made for a Mac with a small second screen, such as a dock with a display.

1. Put the folder into your home folder, for example `~/mini-tower`. Not Downloads, Documents or Desktop: macOS does not let background programs read there.
2. Once: `xcode-select --install` and Node.
3. `bash ~/mini-tower/mac/install.sh`

It builds a small app and starts it and the server now and at every login. A click or a key hides the tower, after three minutes without input it comes back. The icon in the menu bar shows it, plays a show, switches the sound off or leaves you alone for an hour. For a show the app sets the Mac to the `volume` of the config and puts it back 20 seconds after the last sound.

In `config.json`: `"screen": "part of its name"` chooses the screen; without it the app takes a Wokyis dock, then the smallest screen that is not the main one, `"comeBackAfter": 180` the seconds. Run `install.sh` again after a change. The app cannot show over the lock screen.

Remove it: `bash ~/mini-tower/mac/install.sh remove`

Check from another computer: `pkill -USR1 -x MiniTower` writes `shot.png`, what the screen shows right now.

## Linux and Raspberry Pi

The server runs there too. Two things to set up, both standard:

- the server as a user service (`systemctl --user`) that runs `node /home/you/mini-tower/server.js`
- the browser in kiosk mode at login: `chromium --kiosk http://127.0.0.1:8484`

With the sound: add `--autoplay-policy=no-user-gesture-required`, and click once.

## Windows

Task Scheduler, at logon: `node C:\path\to\mini-tower\server.js`, then `msedge --kiosk http://127.0.0.1:8484 --edge-kiosk-type=fullscreen`.

## Clips

`node tools/film.js out/order.mp4 "mood=busy&show=order" 32` films the demo without a browser. It needs ffmpeg. A name that ends in `.gif` makes a GIF. More for the second part: `mood=calm|busy|down`, `show=<kind>`, `card=<tenant>`, `snow`, `rain`, `fog`, `rare`, `now=2026-12-24T17:05`. The same works in the address of the demo.
