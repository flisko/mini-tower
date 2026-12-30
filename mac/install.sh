#!/bin/bash
# Builds the app and starts both parts now and at every login. Safe to run again after a change. "install.sh remove" stops both and takes them out of the login.
set -e; cd "$(dirname "$0")/.."; D="$PWD"; A="$D/Mini Tower.app"; L="$HOME/Library/LaunchAgents"; G="gui/$(id -u)"
if [ "$1" = remove ]; then for n in dev.minitower.app dev.minitower.server; do launchctl bootout "$G/$n" 2>/dev/null || true; rm -f "$L/$n.plist"; done; echo "Mini Tower removed, this folder can go too"; exit; fi
case "$D/" in "$HOME/Downloads/"*|"$HOME/Documents/"*|"$HOME/Desktop/"*) echo "macOS does not let background programs read in $D. Move the folder to $HOME/mini-tower and run this again."; exit 1;; esac
export PATH="$PATH:/opt/homebrew/bin:/usr/local/bin"; NODE="$(command -v node)" || { echo "Node is missing: brew install node, or nodejs.org"; exit 1; }
xcode-select -p >/dev/null 2>&1 || { echo "The Swift compiler is missing: xcode-select --install"; exit 1; }
mkdir -p "$A/Contents/MacOS" logs "$L"
cat > "$A/Contents/Info.plist" <<P
<?xml version="1.0" encoding="UTF-8"?><!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict><key>CFBundleIdentifier</key><string>dev.minitower</string><key>CFBundleName</key><string>Mini Tower</string><key>CFBundleExecutable</key><string>MiniTower</string><key>CFBundlePackageType</key><string>APPL</string><key>LSUIElement</key><true/><key>NSAppTransportSecurity</key><dict><key>NSAllowsLocalNetworking</key><true/></dict></dict></plist>
P
swiftc -O mac/sensors.swift -o mac/sensors -framework IOKit 2> logs/build.log & S=$!
swiftc -O mac/app.swift -o "$A/Contents/MacOS/MiniTower" -framework AppKit -framework WebKit 2>> logs/build-app.log; wait $S
codesign -s - --force "$A" 2>/dev/null
xml() { printf '%s' "$1" | sed 's/&/\&amp;/g; s/</\&lt;/g; s/>/\&gt;/g'; } # a folder may be called "Me & you"
agent() { # name, KeepAlive value, program...
    local n="$1" k="$2" X; X="$(xml "$D")"; shift 2; { echo '<?xml version="1.0" encoding="UTF-8"?><!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd"><plist version="1.0"><dict>'
    echo "<key>Label</key><string>$n</string><key>RunAtLoad</key><true/><key>KeepAlive</key>$k<key>StandardErrorPath</key><string>$X/logs/$n.log</string><key>StandardOutPath</key><string>$X/logs/$n.log</string><key>ProgramArguments</key><array>"
    for p in "$@"; do echo "<string>$(xml "$p")</string>"; done; echo '</array></dict></plist>'; } > "$L/$n.plist"
    launchctl bootout "$G/$n" 2>/dev/null || true; sleep 1; launchctl bootstrap "$G" "$L/$n.plist"
}
agent dev.minitower.server "<true/>" "$NODE" "$D/server.js"
agent dev.minitower.app "<dict><key>SuccessfulExit</key><false/></dict>" "$A/Contents/MacOS/MiniTower"
echo "Mini Tower installed. A click hides it, the icon in the menu bar brings it back."
