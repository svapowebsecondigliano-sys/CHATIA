/**
 * ComparaSvapo AI — loader del widget.
 * Uso sul sito ComparaSvapo.it:
 *   <script src="https://TUO-DOMINIO/widget.js" data-comparasvapo-ai
 *           data-position="right" data-label="Assistente AI" defer></script>
 * Inietta un FAB e un iframe verso /widget: nessun CSS del sito host viene toccato.
 */
(function () {
  if (window.__comparasvapoAIWidget) return;
  window.__comparasvapoAIWidget = true;

  var script =
    document.currentScript || document.querySelector("script[data-comparasvapo-ai]");
  var origin = (function () {
    try {
      return new URL(script.src).origin;
    } catch {
      return "";
    }
  })();

  var position = (script && script.getAttribute("data-position")) || "right";
  var label = (script && script.getAttribute("data-label")) || "Assistente AI";
  var side = position === "left" ? "left" : "right";

  var GRADIENT = "linear-gradient(135deg,#6D5EF8 0%,#4C7DFF 100%)";
  var open = false;

  var wrap = document.createElement("div");
  wrap.style.cssText =
    "position:fixed;bottom:20px;" +
    side +
    ":20px;z-index:2147483000;display:flex;flex-direction:column;align-items:flex-" +
    (side === "left" ? "start" : "end") +
    ";gap:12px;font-family:Poppins,system-ui,sans-serif;";

  var panel = document.createElement("div");
  panel.style.cssText =
    "width:380px;height:620px;max-width:calc(100vw - 32px);max-height:calc(100vh - 120px);" +
    "border-radius:20px;overflow:hidden;background:#0A0B0D;" +
    "box-shadow:0 24px 70px -20px rgba(0,0,0,.75),0 0 0 1px rgba(255,255,255,.08);" +
    "opacity:0;transform:translateY(12px) scale(.98);transition:opacity .2s ease,transform .2s ease;" +
    "pointer-events:none;display:none;";

  var iframe = document.createElement("iframe");
  iframe.title = "ComparaSvapo AI";
  iframe.style.cssText = "width:100%;height:100%;border:0;display:block;background:#0A0B0D;";
  iframe.setAttribute("allow", "clipboard-write");
  panel.appendChild(iframe);

  var fab = document.createElement("button");
  fab.type = "button";
  fab.setAttribute("aria-label", label);
  fab.style.cssText =
    "width:56px;height:56px;border:0;border-radius:999px;cursor:pointer;background:" +
    GRADIENT +
    ";box-shadow:0 10px 34px -10px rgba(76,125,255,.65),0 0 0 1px rgba(108,94,248,.35);" +
    "display:flex;align-items:center;justify-content:center;transition:transform .18s ease;padding:0;";
  fab.onmouseenter = function () {
    fab.style.transform = "scale(1.05)";
  };
  fab.onmouseleave = function () {
    fab.style.transform = "scale(1)";
  };

  var ICON_CHAT =
    '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.6 4.3L18 9l-4.4 1.7L12 15l-1.6-4.3L6 9l4.4-1.7L12 3z"/><path d="M18.5 15.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7.7-1.8z"/></svg>';
  var ICON_CLOSE =
    '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  fab.innerHTML = ICON_CHAT;

  function setOpen(next) {
    open = next;
    if (open) {
      if (!iframe.src) iframe.src = origin + "/widget";
      panel.style.display = "block";
      requestAnimationFrame(function () {
        panel.style.opacity = "1";
        panel.style.transform = "translateY(0) scale(1)";
        panel.style.pointerEvents = "auto";
      });
      fab.innerHTML = ICON_CLOSE;
    } else {
      panel.style.opacity = "0";
      panel.style.transform = "translateY(12px) scale(.98)";
      panel.style.pointerEvents = "none";
      fab.innerHTML = ICON_CHAT;
      setTimeout(function () {
        if (!open) panel.style.display = "none";
      }, 200);
    }
  }

  fab.addEventListener("click", function () {
    setOpen(!open);
  });

  window.addEventListener("message", function (event) {
    if (origin && event.origin !== origin) return;
    var data = event.data;
    if (data && data.type === "comparasvapo-widget:close") setOpen(false);
  });

  wrap.appendChild(panel);
  wrap.appendChild(fab);

  function mount() {
    document.body.appendChild(wrap);
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mount);
  } else {
    mount();
  }

  window.ComparaSvapoAI = {
    open: function () {
      setOpen(true);
    },
    close: function () {
      setOpen(false);
    },
    toggle: function () {
      setOpen(!open);
    },
  };
})();
