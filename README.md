# HITALL

**English** | [中文](#中文)

HITALL is a free, open-source desktop widget for office workers, built as a native macOS app (AppKit + WKWebView). It counts down to clock-off, the weekend and the next public holiday, shows what you've earned today in real time, and has a fortune draw for when the afternoon drags.

![HITALL preview](preview.png)

## Features

- **Clock-off countdown**: see exactly how long until you finish work today
- **Weekend and public holiday countdown**: holiday calendars for the UK, Hong Kong, mainland China and Canada
- **Real-time salary tracker**: your earnings for the day and the month, ticking up as you work
- **Fortune draw**: a light moment of fun and encouragement during a long day
- **Three languages**: English, Simplified Chinese (简体) and Traditional Chinese (繁體)
- **Stays out of the way**: a small floating window you can pin on top, drag and resize

## Who it's for

Office workers, remote workers and anyone on a 9-to-5 who wants a friendly reminder that the workday does end. HITALL works offline and needs no account.

## Build

Needs only the Xcode Command Line Tools (no full Xcode).

```bash
git clone https://github.com/Elishguo/HITALL.git
cd HITALL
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
- Pin keeps it on top of other windows. Cmd-Q quits.
- Settings are saved locally. Reset them with `defaults delete com.elish.hitall`.

---

## 中文

HITALL 是一款免费开源的打工人桌面小组件，原生 macOS 应用（AppKit + WKWebView）。它帮你倒计时下班、周末和下一个公众假期，实时显示今天赚了多少钱，下午犯困的时候还能抽个签给自己打打气。

### 功能

- **下班倒计时**：精确显示离今天下班还有多久
- **周末和节假日倒计时**：内置英国、香港、中国内地和加拿大的公众假期
- **实时工资计算**：今日和本月收入随时间实时增长
- **抽签模式**：漫长工作日里的一点乐趣和鼓励
- **三种语言**：English、简体中文、繁體中文
- **不打扰**：小巧的悬浮窗，可置顶、拖动、调整大小

### 适合谁

上班族、远程办公人士、朝九晚五的打工人，以及所有需要一点鼓励撑到下班的人。离线可用，无需注册账号。

### 编译安装

只需要 Xcode Command Line Tools，不需要完整的 Xcode。

```bash
git clone https://github.com/Elishguo/HITALL.git
cd HITALL
./build.sh
open HITALL.app        # 可选：移动到「应用程序」文件夹
```

### 使用

- 拖动卡片或顶栏移动窗口，拖动边缘或右下角调整大小（最小 420x250）。
- 点图钉可置顶。Cmd-Q 退出。
- 设置保存在本地，可用 `defaults delete com.elish.hitall` 重置。

## License 许可证

[MIT](LICENSE)
