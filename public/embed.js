/*! Automation Agent chat widget loader. Usage:
 * <script src="https://APP_ORIGIN/embed.js" data-widget="wk_..." async></script>
 *
 * Optional: data-position="right|left" (default right), data-color="#2563eb"
 * (default: the widget's accent colour).
 *
 * Widgets with "Require server token" also need:
 *   data-token-url="/chat-token"   your server endpoint that returns {"token":"est_..."}
 *                                  (it calls POST /api/public/embed/{wk}/start-tokens
 *                                  with the widget secret). Called only when the
 *                                  visitor clicks the chat bubble, and again for
 *                                  "Start again".
 *
 * Until the visitor clicks, only the bubble exists: no chat window, no start
 * token and no conversation are created.
 */
(function () {
  "use strict";
  var w = window;
  var d = document;
  if (w.__agentWidgetLoaded) return;

  var script = d.currentScript;
  if (!script) {
    var all = d.querySelectorAll("script[data-widget][src*='embed.js']");
    script = all[all.length - 1];
  }
  if (!script) return;

  var key = script.getAttribute("data-widget") || "";
  if (!/^[A-Za-z0-9_-]{3,128}$/.test(key)) {
    console.warn("[agent-widget] missing or invalid data-widget key");
    return;
  }
  var appOrigin;
  try {
    appOrigin = new URL(script.src, d.baseURI).origin;
  } catch (_) {
    return;
  }
  w.__agentWidgetLoaded = true;

  var HEX_RE = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
  var TOKEN_RE = /^est_[A-Za-z0-9_-]{10,190}$/;
  var DEFAULT_COLOR = "#2563eb";
  var DEFAULT_TITLE = "Chat with us";

  var tokenUrl = null;
  var rawTokenUrl = script.getAttribute("data-token-url");
  if (rawTokenUrl) {
    try {
      tokenUrl = new URL(rawTokenUrl, d.baseURI).href;
    } catch (_) {
      console.warn("[agent-widget] invalid data-token-url");
    }
  }

  // A fresh start token from the site's own endpoint (only ever after a click).
  function nextToken() {
    if (!tokenUrl || !w.fetch) return Promise.resolve(null);
    return w
      .fetch(tokenUrl, {
        credentials: "same-origin",
        cache: "no-store",
        headers: { Accept: "application/json" },
      })
      .then(function (r) {
        return r.ok ? r.json() : null;
      })
      .then(function (body) {
        var t = body && body.token;
        return typeof t === "string" && TOKEN_RE.test(t) ? t : null;
      })
      .catch(function () {
        return null;
      });
  }

  var side = script.getAttribute("data-position") === "left" ? "left" : "right";
  var pinnedColor = script.getAttribute("data-color") || "";
  if (!HEX_RE.test(pinnedColor)) pinnedColor = "";

  function textColor(hex) {
    var h = hex.slice(1);
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var l = [0, 2, 4].map(function (i) {
      var c = parseInt(h.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    });
    var lum = 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2];
    return 1.05 / (lum + 0.05) >= (lum + 0.05) / 0.0623 ? "#ffffff" : "#111827";
  }

  var Z = "2147483000";
  var FONT = 'system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif';
  // The tooltip slides in from the button's side; its arrow points at the button.
  var shift = side === "right" ? "6px" : "-6px";
  var css =
    "[data-agent-widget]{--aw-accent:" + DEFAULT_COLOR + ";--aw-fg:#ffffff}" +
    ".aw-btn{position:fixed;bottom:20px;" + side + ":20px;z-index:" + Z +
    ";width:56px;height:56px;border:0;border-radius:50%;cursor:pointer;display:flex;" +
    "align-items:center;justify-content:center;background:var(--aw-accent);color:var(--aw-fg);" +
    "box-shadow:0 6px 20px rgba(0,0,0,.25);transition:transform .15s ease,box-shadow .15s ease}" +
    ".aw-btn:hover{transform:scale(1.06);box-shadow:0 8px 26px rgba(0,0,0,.3)}" +
    ".aw-btn:focus-visible{outline:3px solid var(--aw-accent);outline-offset:3px}" +
    ".aw-btn svg{width:26px;height:26px}" +
    // Tooltip
    ".aw-tip{position:fixed;bottom:48px;" + side + ":88px;z-index:" + Z +
    ";box-sizing:border-box;max-width:min(280px,calc(100vw - 120px));padding:10px 14px;" +
    "border-radius:12px;background:#111827;color:#f9fafb;font-family:" + FONT + ";" +
    "box-shadow:0 12px 32px rgba(17,24,39,.28),0 2px 6px rgba(17,24,39,.18);" +
    "display:flex;flex-direction:column;gap:2px;pointer-events:none;opacity:0;" +
    "transform:translate(" + shift + ",50%);transition:opacity .16s ease,transform .16s ease}" +
    ".aw-tip::after{content:'';position:absolute;top:50%;" + side + ":-5px;width:10px;height:10px;" +
    "background:#111827;border-radius:2px;transform:translateY(-50%) rotate(45deg)}" +
    ".aw-tip-title{display:flex;align-items:center;gap:8px;font-size:14px;font-weight:600;" +
    "line-height:1.35;min-width:0}" +
    ".aw-tip-title span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}" +
    ".aw-tip-title::before{content:'';flex:0 0 auto;width:8px;height:8px;border-radius:50%;" +
    "background:var(--aw-accent);box-shadow:0 0 0 3px rgba(255,255,255,.12)}" +
    // Indented past the accent dot (8px dot + 8px gap) so it lines up with the title text.
    ".aw-tip-sub{font-size:12px;line-height:1.35;color:rgba(249,250,251,.68);padding-left:16px}" +
    ".aw-btn:hover~.aw-tip,.aw-btn:focus-visible~.aw-tip{opacity:1;transform:translate(0,50%)}" +
    ".aw-panel.aw-open~.aw-tip{display:none}" +
    "@media (hover:none){.aw-tip{display:none}}" +
    // Chat window (created on first click)
    ".aw-panel{position:fixed;bottom:88px;" + side + ":20px;z-index:" + Z +
    ";width:380px;height:600px;max-width:calc(100vw - 40px);max-height:calc(100vh - 108px);" +
    "border:0;border-radius:14px;overflow:hidden;background:#fff;" +
    "box-shadow:0 12px 40px rgba(0,0,0,.3);display:none}" +
    ".aw-panel.aw-open{display:block}.aw-panel iframe{width:100%;height:100%;border:0;display:block}" +
    "@media (max-width:640px){.aw-panel{inset:0;width:100%;height:100%;max-width:none;" +
    "max-height:none;border-radius:0}.aw-open~.aw-btn{display:none}}" +
    "@media (prefers-reduced-motion:reduce){.aw-btn,.aw-tip{transition:none}}";

  var ICON_CHAT =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>';
  var ICON_CLOSE =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
    'stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>';

  var root, panel, button, frame, tip, tipTitle;
  var open = false;

  function setAccent(hex) {
    root.style.setProperty("--aw-accent", hex);
    root.style.setProperty("--aw-fg", textColor(hex));
  }

  // Title (and colour, unless data-color pins it) for the bubble. Read-only:
  // creates nothing. An unknown or switched-off widget removes the bubble.
  function loadConfig() {
    if (!w.fetch) return;
    w.fetch(appOrigin + "/api/public/embed/" + encodeURIComponent(key) + "/config", {
      credentials: "omit",
      headers: { Accept: "application/json" },
    })
      .then(function (r) {
        if (r.status === 404) {
          if (root && root.parentNode) root.parentNode.removeChild(root);
          return null;
        }
        return r.ok ? r.json() : null;
      })
      .then(function (cfg) {
        if (!cfg) return;
        if (typeof cfg.title === "string" && cfg.title.trim()) tipTitle.textContent = cfg.title.trim();
        if (!pinnedColor && HEX_RE.test(cfg.accent_color || "")) setAccent(cfg.accent_color);
      })
      .catch(function () {
        /* keep the defaults */
      });
  }

  function mount() {
    root = d.createElement("div");
    root.setAttribute("data-agent-widget", "");
    var style = d.createElement("style");
    style.textContent = css;

    panel = d.createElement("div");
    panel.className = "aw-panel";
    panel.id = "aw-panel-" + key;
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-label", "Chat");

    button = d.createElement("button");
    button.type = "button";
    button.className = "aw-btn";
    button.setAttribute("aria-controls", panel.id);
    button.addEventListener("click", function () {
      setOpen(!open);
    });

    tip = d.createElement("div");
    tip.className = "aw-tip";
    tip.id = "aw-tip-" + key;
    tip.setAttribute("role", "tooltip");
    var titleRow = d.createElement("div");
    titleRow.className = "aw-tip-title";
    tipTitle = d.createElement("span");
    tipTitle.textContent = DEFAULT_TITLE;
    titleRow.appendChild(tipTitle);
    var sub = d.createElement("div");
    sub.className = "aw-tip-sub";
    sub.textContent = "Click to start a chat";
    tip.appendChild(titleRow);
    tip.appendChild(sub);
    button.setAttribute("aria-describedby", tip.id);

    // Order matters for the CSS sibling selectors: panel, button, tooltip.
    root.appendChild(style);
    root.appendChild(panel);
    root.appendChild(button);
    root.appendChild(tip);
    d.body.appendChild(root);
    setAccent(pinnedColor || DEFAULT_COLOR);
    render();
    loadConfig();
  }

  function render() {
    button.innerHTML = open ? ICON_CLOSE : ICON_CHAT;
    button.setAttribute("aria-label", open ? "Close chat" : "Open chat");
    button.setAttribute("aria-expanded", String(open));
    panel.className = "aw-panel" + (open ? " aw-open" : "");
  }

  function setOpen(next) {
    if (next && !frame) {
      // Created on the first click: until then no chat window, token or
      // conversation exists.
      frame = d.createElement("iframe");
      frame.src =
        appOrigin +
        "/embed/" +
        encodeURIComponent(key) +
        "?origin=" +
        encodeURIComponent(w.location.origin);
      frame.title = tipTitle ? tipTitle.textContent : "Chat";
      frame.setAttribute("allow", "clipboard-write");
      frame.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
      panel.appendChild(frame);
    }
    open = next;
    render();
    if (open) frame.focus();
    else button.focus();
  }

  w.addEventListener("message", function (event) {
    if (event.origin !== appOrigin || !frame || event.source !== frame.contentWindow) return;
    var data = event.data;
    if (!data) return;
    if (data.type === "agent-widget:close") setOpen(false);
    if (data.type === "agent-widget:token-request") {
      var id = data.id;
      nextToken().then(function (token) {
        if (!frame || !frame.contentWindow) return;
        // Delivered only to the widget's own origin.
        frame.contentWindow.postMessage({ type: "agent-widget:token", id: id, token: token }, appOrigin);
      });
    }
  });

  d.addEventListener("keydown", function (event) {
    if (open && event.key === "Escape") setOpen(false);
  });

  if (d.body) mount();
  else d.addEventListener("DOMContentLoaded", mount);
})();
