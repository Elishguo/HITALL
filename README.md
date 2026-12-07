# HITALL

**English** | [中文](#中文)

HITALL is a free, open-source desktop widget for office workers, built as a native macOS app (AppKit + WKWebView). It counts down to clock-off, the weekend and the next public holiday, shows what you've earned today in real time, and has a fortune draw for when the afternoon drags.

![HITALL preview](preview.png)

## Features

- **Clock-off countdown**: see exactly how long until you finish work today
- **Weekend and public holiday countdown**: holiday calendars for the UK, Hong Kong, mainland China and Canada
- **Real-time salary tracker**: your earnings for the day and the month, ticking up as you work
- **Fortune draw**: a light moment of fun and encouragement during a long day
- **Desk stretch**: about three minutes of neck, shoulder, and side-bend holds, with an on-screen coach. An optional standing set adds quads, a hip-flexor lunge, and a hamstring fold. Pose checking uses the Mac camera and Vision on this machine, and the picture never leaves the device
- **Three languages**: English, Simplified Chinese (简体) and Traditional Chinese (繁體)
- **Stays out of the way**: a small floating window you can pin on top, drag and resize

![Desk stretch](stretch-preview.png)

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
| `stretch/` | Desk-stretch routine, pose matching, session UI, and the coach photos |
| `Info.plist` | Bundle info (`com.elish.hitall`, macOS 13+). Includes the camera prompt |
| `AppIcon.iconset/`, `icon-src/` | App icon PNGs and the SVG source |
| `build.sh` | Compile, assemble and ad-hoc sign |
| `build.py`, `src/` | Older generator. The Mac UI lives in `widget.html`; the script will not overwrite it unless `HITALL_REGENERATE_WIDGET=1` |

## Usage

- Drag the card or top bar to move it; drag the edges or bottom-right corner to resize (min 420x250).
- Pin keeps it on top of other windows. Cmd-Q quits.
- Settings are saved locally. Reset them with `defaults delete com.elish.hitall`.
- The stretch button (a figure with one arm raised) opens Desk Stretch. Desk and Standing sit at the top of the session. Hold the pose the coach shows until the bar fills. Loose arm swings run on a timer. In Settings, Stretch reminder can nudge you every 60 or 90 minutes; it is off by default and only appears while HITALL is open.
- If you turn the camera off, the coach still runs and each move advances on a timer. This is not medical advice — move gently and stop if it hurts.
- The routine is a list in `stretch/pose.js` (`STRETCH_ROUTINE`). Reorder moves or change a hold there.

---

## 中文

HITALL 是一款免费开源的打工人桌面小组件，原生 macOS 应用（AppKit + WKWebView）。它帮你倒计时下班、周末和下一个公众假期，实时显示今天赚了多少钱，下午犯困的时候还能抽个签给自己打打气。

### 功能

- **下班倒计时**：精确显示离今天下班还有多久
- **周末和节假日倒计时**：内置英国、香港、中国内地和加拿大的公众假期
- **实时工资计算**：今日和本月收入随时间实时增长
- **抽签模式**：漫长工作日里的一点乐趣和鼓励
- **工位拉伸**：大约三分钟的颈部、肩部和体侧拉伸，屏幕上有示范。另有一组站立动作：股四头肌、髋屈肌弓步和腘绳肌折叠。姿势判断用这台 Mac 的摄像头和 Vision 在本地完成，画面不会离开这台设备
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
- 点拉伸按钮（一只手举起来的小人）打开工位拉伸。会话顶上可以在「工位」和「站立」之间切换。跟着示范保持姿势，进度条满了会有一声提示。放松甩臂按时间进行。设置里的「拉伸提醒」可以每 60 或 90 分钟轻轻问你一次，默认关闭，而且只有 HITALL 开着的时候才会出现。
- 如果关掉摄像头，示范还会继续，每个动作按时间自动切换。这不是医疗建议，动作放轻，疼了就停。
- 动作列表在 `stretch/pose.js` 的 `STRETCH_ROUTINE` 里，可以调整顺序和每个动作停留多久。繁體界面用「工位伸展」。

## License 许可证

[MIT](LICENSE)
