#!/bin/bash
# Build HITALL.app on macOS (Command Line Tools only; no Xcode, no Flutter).
# Usage:  cd hitall-mac && ./build.sh
set -euo pipefail
cd "$(dirname "$0")"

[ "$(uname -s)" = "Darwin" ] || { echo "error: run this on macOS" >&2; exit 1; }
command -v swiftc >/dev/null || { echo "error: swiftc not found (xcode-select --install)" >&2; exit 1; }
for f in main.swift widget.html Info.plist; do
  [ -f "$f" ] || { echo "error: missing $f" >&2; exit 1; }
done

ARCH="$(uname -m)"   # arm64 on Apple silicon
APP="HITALL.app"
echo "==> Compiling main.swift for $ARCH"
rm -rf build-tmp "$APP"
mkdir -p build-tmp
swiftc -O -swift-version 5 -target "${ARCH}-apple-macos13.0" main.swift \
  -framework AppKit -framework WebKit -framework AVFoundation -framework Vision \
  -framework CoreImage -framework CoreMedia -framework CoreVideo -framework ImageIO \
  -framework UniformTypeIdentifiers \
  -o build-tmp/HITALL

echo "==> Assembling $APP"
mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources"
cp build-tmp/HITALL "$APP/Contents/MacOS/HITALL"
chmod +x "$APP/Contents/MacOS/HITALL"
cp Info.plist "$APP/Contents/Info.plist"
cp widget.html "$APP/Contents/Resources/widget.html"
mkdir -p "$APP/Contents/Resources/stretch/coach"
cp stretch/pose.js stretch/session.js stretch/session.css "$APP/Contents/Resources/stretch/"
cp stretch/coach/*.jpg "$APP/Contents/Resources/stretch/coach/"
if compgen -G "stretch/coach/video/*.mp4" > /dev/null; then
  mkdir -p "$APP/Contents/Resources/stretch/coach/video"
  cp stretch/coach/video/*.mp4 "$APP/Contents/Resources/stretch/coach/video/"
fi
# Camera prompt localisation. The app is not sandboxed, so the camera entitlement is not required.
for loc in en zh-Hans zh-Hant; do
  if [ -f "$loc.lproj/InfoPlist.strings" ]; then
    mkdir -p "$APP/Contents/Resources/$loc.lproj"
    cp "$loc.lproj/InfoPlist.strings" "$APP/Contents/Resources/$loc.lproj/"
  fi
done
printf 'APPL????' > "$APP/Contents/PkgInfo"

if [ -d AppIcon.iconset ]; then
  echo "==> Building AppIcon.icns"
  iconutil -c icns AppIcon.iconset -o "$APP/Contents/Resources/AppIcon.icns"
fi

echo "==> Signing (ad-hoc)"
xattr -cr "$APP"
codesign --force --deep -s - "$APP"
codesign --verify --verbose "$APP"
rm -rf build-tmp

echo
echo "Built: $(pwd)/$APP"
echo "Run:   open \"$(pwd)/$APP\"    (or drag it into /Applications)"
