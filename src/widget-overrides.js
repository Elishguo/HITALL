<script>
"use strict";
/* ===== Widget-only build: native bridge overrides ===== */
function renderDebug() {}
function refreshAll() { tickWidget(); }
function post(msg) { try { if (NATIVE) NATIVE.postMessage(msg); } catch (e) {} }
const __update = update;
update = function (patch) { __update(patch); if ('alwaysOnTop' in patch) post({ type: 'pin', value: !!S.alwaysOnTop }); if ('opacity' in patch) post({ type: 'opacity', value: S.opacity }); };
/* The card fills the native window; settings asks native for a taller window. */
function applyWindowMode() {
  const mode = showingSettings || !S.configured ? 'settings' : 'widget';
  if (mode === lastMode) return;
  lastMode = mode;
  win.classList.toggle('settings', mode === 'settings');
  post({ type: 'resize', mode, w: mode === 'settings' ? 480 : 0, h: mode === 'settings' ? 640 : 0 });
}
/* Drag from empty card / top bar; resize from the corner grip. */
document.addEventListener('mousedown', e => {
  if (e.button !== 0) return;
  if (e.target.closest('#grip')) { e.preventDefault(); post({ type: 'resizeStart' }); return; }
  if (e.target.closest('button,input,select,textarea,a,label,.menu,.link,.seg,.presets,.swatches,.s-list,.s-text-btn')) return;
  post({ type: 'dragStart' });
}, true);
</script>
