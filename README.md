# HITALL

A minimal desktop widget for office workers, built as a native macOS app (AppKit + WKWebView).

![HITALL preview](preview.png)

## Features

- Countdown to clock-off, the weekend and the next public holiday
- Your earnings for the day and the month, updating in real time
- Holiday calendars for the UK, Hong Kong, mainland China and Canada
- English, Simplified Chinese and Traditional Chinese
- A fortune-draw mode for a bit of encouragement when the afternoon drags
- Pin to keep on top, drag to move, resize from the edges

## Build

Needs only the Xcode Command Line Tools (no Xcode).

```bash
./build.sh
open HITALL.app        # optional: move it to /Applications
```

## Files

| File | What it is |
| --- | --- |
| `main.swift` | Single-file AppKit app: borderless, resizable, transparent window |
| `widget.html` | The widget itself (CSS, JS and holiday data inline) |
| `Info.plist` | Bundle info (`com.elish.hitall`, macOS 13+) |
| `AppIcon.iconset/`, `icon-src/` | App icon PNGs and the SVG source |
| `build.sh` | Compile, assemble and ad-hoc sign |
| `build.py`, `src/` | Regenerate `widget.html` from its source parts |

## Usage

- Drag the card or top bar to move it; drag the edges or bottom-right corner to resize (min 420x250).
- Settings are saved in UserDefaults. Reset with `defaults delete com.elish.hitall`.
- Cmd-Q quits.
