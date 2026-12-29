// Cross-platform Tauri v2 bridge exposing the message handler API
// expected by the cat, panel, and walk views.
(() => {
  const tauri = window.__TAURI_INTERNALS__;
  if (!tauri || typeof tauri.invoke !== 'function') return;

  window.__AMB_BASE = window.__AMB_BASE || 'sounds/ambient/';
  window.__PC_DESKTOP = true;

  const post = (cmd) => (msg) => {
    try {
      tauri.invoke(cmd, { msg });
    } catch (err) {
      console.error('bridge invoke failed:', cmd, err);
    }
  };

  window.addEventListener('error', (ev) => {
    post('pc_message')({ type: 'log', level: 'error', msg: String(ev.message || ev.error) });
  });
  window.addEventListener('unhandledrejection', (ev) => {
    post('pc_message')({ type: 'log', level: 'rejection', msg: String(ev.reason) });
  });

  window.webkit = {
    messageHandlers: {
      pc: { postMessage: post('pc_message') },
      panel: { postMessage: post('panel_message') },
      walk: { postMessage: post('walk_message') },
    },
  };
})();
