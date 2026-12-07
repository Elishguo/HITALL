import json, os, re, sys
# widget.html in this repo is the Mac widget (fortune draw, desk stretch, traffic lights).
# This script overwrites it from src/part*.html and expects a Flutter tree that is not here.
if os.environ.get('HITALL_REGENERATE_WIDGET') != '1':
    sys.exit('Refusing to overwrite widget.html. It is maintained directly. Set HITALL_REGENERATE_WIDGET=1 to regenerate it from src/.')
src = 'src/'
hol = open('/workspace/hitall-src/assets/holidays/holidays.json').read().replace('</', '<\\/')
l10n = {}
for k, f in [('en', 'app_en.arb'), ('zh', 'app_zh.arb'), ('zh_TW', 'app_zh_TW.arb')]:
    d = json.load(open('/workspace/hitall-src/lib/l10n/' + f))
    l10n[k] = {a: b for a, b in d.items() if not a.startswith('@')}
def must(s, old, new):
    assert old in s, 'missing: ' + old[:60]
    return s.replace(old, new)
p1 = open(src + 'part1.html').read()
p1 = must(p1, '<title>HITALL — browser test harness (PR #1 @ 827dabe)</title>', '<title>HITALL</title>')
css = '''
  /* widget-only: card fills the window */
  html, body { background: transparent !important; overflow: hidden; display: block; min-height: 0; user-select: none; -webkit-user-select: none; }
  #win { position: fixed; inset: 0; width: 100vw !important; height: 100vh !important; min-width: 0; min-height: 0; max-width: none; max-height: none; resize: none; box-shadow: none; }
  #win.settings { min-width: 0; min-height: 0; }
  #frame { cursor: default; }
  input, select, textarea { user-select: text; -webkit-user-select: text; }
  #grip { position: absolute; right: 6px; bottom: 6px; width: 20px; height: 20px; cursor: nwse-resize; z-index: 30; }
</style>'''
p1 = must(p1, '</style>', css)
body = '''<div id="win">
  <div id="bg"></div>
  <canvas id="fire"></canvas>
  <div id="frame"></div>
  <div id="grip" title="Resize"></div>
</div>
'''
p1 = re.sub(r'<div id="stage">.*?(?=<script type="application/json")', body, p1, flags=re.S)
assert 'id="panel"' not in p1
p2 = open(src + 'part2.html').read()
p2 = must(p2, "function load() { try { const raw = localStorage.getItem(STORE_KEY); return raw ? fromJson(JSON.parse(raw)) : defaults(); } catch (e) { return defaults(); } }",
  "const NATIVE = (window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.hitall) || null;\n"
  "function load() { try { const raw = NATIVE ? (window.__HITALL_SETTINGS__ || null) : localStorage.getItem(STORE_KEY); return raw ? fromJson(JSON.parse(raw)) : defaults(); } catch (e) { return defaults(); } }")
p2 = must(p2, "function save() { try { localStorage.setItem(STORE_KEY, JSON.stringify(S, null, 2)); } catch (e) {} }",
  "function save() { try { const data = JSON.stringify(S, null, 2); if (NATIVE) NATIVE.postMessage({ type: 'save', data }); else localStorage.setItem(STORE_KEY, data); } catch (e) {} }")
p3 = open(src + 'part3.html').read()
p4 = open(src + 'part4.html').read()
p4 = re.sub(r"/\* AppModel\.rememberSize.*?\.observe\(win\);", "new ResizeObserver(() => { if (!showingSettings && S.configured) tickWidget(); }).observe(win);", p4, flags=re.S)
assert 'S.windowWidth = w' not in p4
ov = open('src/widget-overrides.js').read()
boot = '''<script>
"use strict";
render();
post({ type: 'pin', value: !!S.alwaysOnTop });
requestAnimationFrame(loop);
let lastSec = -1;
setInterval(() => { const s = Math.floor(Date.now() / 1000); if (s !== lastSec) { lastSec = s; tickWidget(); } }, 100);
</script>
</body>
</html>
'''
p1 = '\n'.join(l for l in p1.split('\n') if not re.match(r'\s*(#panel|#simclock|#checks|\.small|\.pass)', l))
t = p1 + p2 + p3 + p4 + ov + boot
t = t.replace('__HOLIDAYS__', hol).replace('__L10N__', json.dumps(l10n, ensure_ascii=False))
open('widget.html', 'w').write(t)
print('widget.html', len(t))
