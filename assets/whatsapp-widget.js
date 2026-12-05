(() => {
  const script = document.currentScript || document.querySelector("script[data-phone][src*='whatsapp-widget.js']");
  if (!script || document.getElementById("hx-whatsapp-widget")) return;
  const phone = String(script.getAttribute("data-phone") || "").replace(/\D/g, "");
  if (phone.length < 8) return;
  const title = script.getAttribute("data-title") || "Hi there!";
  const defaultMessage = "We are here to help you! Chat with us on WhatsApp for any queries.";
  const buttonLabel = script.getAttribute("data-label") || "Start chat";
  const prefill = String(script.getAttribute("data-prefill") || "").trim();
  const iconNames = ["whatsapp", "chat", "message", "headset", "phone"];
  const fonts = {
    arial: "Arial, Helvetica, sans-serif",
    georgia: "Georgia, serif",
    verdana: "Verdana, Geneva, sans-serif",
    trebuchet: "\"Trebuchet MS\", sans-serif",
    courier: "\"Courier New\", Courier, monospace",
  };
  const colors = {
    green: ["#22c15e", "#1aaf52"],
    teal: ["#0d9488", "#0b7d73"],
    blue: ["#2563eb", "#1d4fd0"],
    purple: ["#6d3bea", "#5628c9"],
    orange: ["#ea580c", "#c4490a"],
    red: ["#dc2626", "#b91c1c"],
    dark: ["#1f2937", "#111827"],
  };
  const whatsappLogo = "https://pub-b4499776d4ea416a8f12772bf91952a3.r2.dev/Helixcer-Chat/whatsapp-widget.png";
  const scales = ["small", "medium", "large"];
  const readScreen = (prefix) => {
    const attr = (name) => script.getAttribute(prefix ? `data-${prefix}-${name}` : `data-${name}`);
    if (prefix && !["position", "icon", "color", "font", "size", "icon-size", "message"].some((name) => script.hasAttribute(`data-${prefix}-${name}`))) {
      return null;
    }
    return {
      position: attr("position") === "left" ? "left" : "right",
      icon: iconNames.includes(attr("icon")) ? attr("icon") : "whatsapp",
      font: fonts[attr("font")] ? attr("font") : "arial",
      size: scales.includes(attr("size")) ? attr("size") : "medium",
      iconSize: scales.includes(attr("icon-size")) ? attr("icon-size") : "medium",
      color: colors[attr("color")] ? attr("color") : "green",
      message: attr("message") || defaultMessage,
    };
  };
  const desktopSettings = readScreen("");
  const mobileSettings = readScreen("mobile");
  const startOpen = script.getAttribute("data-open") === "true";
  const icons = {
    whatsapp: '<path d="M12 3a9 9 0 0 0-7.8 13.5L3 21l4.7-1.2A9 9 0 1 0 12 3Zm4.8 12.8c-.2.6-1.2 1.1-2 1.2-.5.1-1.2.2-3.5-.7-2.8-1.2-4.6-4.1-4.7-4.3-.2-.2-1.2-1.6-1.2-3s.8-2.1 1.1-2.4c.2-.2.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 1.9c.1.2.1.4 0 .6l-.4.7c-.1.2-.2.3-.1.5.4.7 1.1 1.5 1.8 2 .8.5 1.4.7 1.6.8.2.1.4.1.5-.1l.8-.9c.2-.2.4-.2.6-.1l1.8.8c.2.1.4.2.4.4 0 .1 0 .6-.2 1.2Z"/>',
    chat: '<path d="M5 6.5h14a1.5 1.5 0 0 1 1.5 1.5v6.2a1.5 1.5 0 0 1-1.5 1.5H9.2L5.4 19v-3.3H5A1.5 1.5 0 0 1 3.5 14.2V8A1.5 1.5 0 0 1 5 6.5Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
    message: '<path d="M4 6.5h16v11H4z" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="m4 7 8 6 8-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
    headset: '<path d="M5 13v-1a7 7 0 0 1 14 0v1" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M5 13h2.2A1.8 1.8 0 0 1 9 14.8V17a1.8 1.8 0 0 1-1.8 1.8H5.8A1.8 1.8 0 0 1 4 17v-2.2A1.8 1.8 0 0 1 5.8 13H5Zm14 0h-.8A1.8 1.8 0 0 0 16.4 14.8V17a1.8 1.8 0 0 0 1.8 1.8h1.4A1.8 1.8 0 0 0 21.4 17v-2.2a1.8 1.8 0 0 0-1.8-1.8H19Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>',
    phone: '<path d="M8.2 4.8h2.1l1 2.4-1.3 1.1a11 11 0 0 0 5.7 5.7l1.1-1.3 2.4 1v2.1c0 .7-.6 1.3-1.3 1.2A14.2 14.2 0 0 1 6.9 6.1c-.1-.7.5-1.3 1.3-1.3Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>',
  };

  const mount = () => {
    if (!document.body || document.getElementById("hx-whatsapp-widget")) return;
    const host = document.createElement("div");
    host.id = "hx-whatsapp-widget";
    const shadow = host.attachShadow({ mode: "open" });
    shadow.innerHTML = `
      <style>
        :host {
          position: fixed;
          z-index: 2147483000;
          right: 18px;
          bottom: 18px;
          display: flex;
          flex-direction: column;
          align-items: flex-end;
          gap: 12px;
          font-family: Arial, Helvetica, sans-serif;
        }
        :host(.left) { right: auto; left: 18px; align-items: flex-start; }
        .panel {
          box-sizing: border-box;
          width: min(300px, calc(100vw - 36px));
          border-radius: 18px;
          background: #fff;
          color: #1d2422;
          box-shadow: 0 18px 50px rgba(22, 32, 28, .22);
          padding: 26px 22px 18px;
          text-align: center;
        }
        .panel[hidden] { display: none; }
        h2 { margin: 0; font-size: 26px; font-weight: 800; letter-spacing: .01em; }
        p { margin: 12px 0 0; color: #3d4946; font-size: 16px; line-height: 1.45; white-space: pre-line; }
        :host(.size-small) h2 { font-size: 20px; }
        :host(.size-small) p, :host(.size-small) a { font-size: 14px; }
        :host(.size-large) h2 { font-size: 30px; }
        :host(.size-large) p, :host(.size-large) a { font-size: 18px; }
        a {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          margin-top: 18px;
          min-height: 48px;
          border-radius: 999px;
          background: var(--hxw, #22c15e);
          color: #fff;
          font-size: 16px;
          font-weight: 800;
          letter-spacing: .01em;
          text-decoration: none;
        }
        a svg, a img { width: 22px; height: 22px; flex: 0 0 22px; fill: currentColor; object-fit: contain; }
        a:hover { background: var(--hxw-hover, #1aaf52); }
        small { display: block; margin-top: 12px; color: #5d6a66; font-size: 12px; }
        :host { --hxw-icon: 56px; }
        :host(.icon-small) { --hxw-icon: 44px; }
        :host(.icon-large) { --hxw-icon: 72px; }
        .launcher {
          display: grid;
          place-items: center;
          width: var(--hxw-icon);
          height: var(--hxw-icon);
          border: 0;
          border-radius: 50%;
          background: var(--hxw, #22c15e);
          color: #fff;
          box-shadow: 0 8px 20px rgba(24, 140, 70, .35);
          cursor: pointer;
          padding: 0;
        }
        .launcher:hover { background: var(--hxw-hover, #1aaf52); }
        .launcher svg { width: calc(var(--hxw-icon) * .54); height: calc(var(--hxw-icon) * .54); fill: currentColor; }
        .launcher img.mark { width: var(--hxw-icon); height: var(--hxw-icon); object-fit: contain; display: none; }
        :host(.logo) .launcher { background: transparent; box-shadow: none; }
        :host(.logo:not(.open)) .launcher:hover { background: transparent; }
        :host(.logo) .launcher img.mark { display: block; }
        :host(.logo) .launcher svg.mark { display: none; }
        :host(.logo.open) .launcher { background: var(--hxw, #22c15e); box-shadow: 0 8px 20px rgba(24, 140, 70, .35); }
        :host(.logo.open) .launcher img.mark { display: none; }
        .launcher .close { display: none; width: 22px; height: 22px; }
        :host(.open) .launcher .mark { display: none; }
        :host(.open) .launcher .close { display: block; }
      </style>
      <div class="panel" hidden>
        <h2></h2>
        <p></p>
        <a target="_blank" rel="noopener noreferrer">
          <img alt="" hidden>
          <svg viewBox="0 0 24 24" data-icon aria-hidden="true"></svg>
          <span></span>
        </a>
        <small>Powered by Helixcer</small>
      </div>
      <button class="launcher" type="button" aria-expanded="false" aria-label="Open WhatsApp chat">
        <img class="mark" alt="">
        <svg class="mark" viewBox="0 0 24 24" data-icon aria-hidden="true"></svg>
        <svg class="close" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>
      </button>
    `;
    const apply = (settings) => {
      const open = host.classList.contains("open");
      host.className = [
        "size-" + settings.size,
        "icon-" + settings.iconSize,
        settings.position === "left" ? "left" : "",
        settings.icon === "whatsapp" ? "logo" : "",
        open ? "open" : "",
      ].filter(Boolean).join(" ");
      host.style.fontFamily = fonts[settings.font];
      host.style.setProperty("--hxw", colors[settings.color][0]);
      host.style.setProperty("--hxw-hover", colors[settings.color][1]);
      shadow.querySelector("h2").textContent = title;
      shadow.querySelector("p").textContent = settings.message;
      shadow.querySelectorAll("[data-icon]").forEach((node) => {
        node.innerHTML = settings.icon === "whatsapp" ? "" : icons[settings.icon];
        node.hidden = settings.icon === "whatsapp";
      });
      shadow.querySelectorAll("img").forEach((image) => {
        if (settings.icon === "whatsapp") {
          image.src = whatsappLogo;
          image.hidden = false;
        } else {
          image.hidden = true;
          image.removeAttribute("src");
        }
      });
    };
    const forcedScreen = String(script.getAttribute("data-force-screen") || "").toLowerCase();
    const choose = () => {
      if (forcedScreen === "mobile" && mobileSettings) return mobileSettings;
      if (forcedScreen === "desktop") return desktopSettings;
      return mobileSettings && window.matchMedia("(max-width: 640px)").matches ? mobileSettings : desktopSettings;
    };
    apply(choose());
    if (!forcedScreen) {
      const screenQuery = window.matchMedia("(max-width: 640px)");
      if (screenQuery.addEventListener) screenQuery.addEventListener("change", () => apply(choose()));
      else screenQuery.addListener(() => apply(choose()));
    }
    const link = shadow.querySelector("a");
    const prefillQuery = prefill ? `?text=${encodeURIComponent(prefill)}` : "";
    link.href = `https://wa.me/${phone}${prefillQuery}`;
    link.querySelector("span").textContent = buttonLabel;
    const panel = shadow.querySelector(".panel");
    const launcher = shadow.querySelector(".launcher");
    const setOpen = (open) => {
      panel.hidden = !open;
      host.classList.toggle("open", open);
      launcher.setAttribute("aria-expanded", open ? "true" : "false");
      launcher.setAttribute("aria-label", open ? "Close WhatsApp chat" : "Open WhatsApp chat");
    };
    launcher.addEventListener("click", () => setOpen(panel.hidden));
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") setOpen(false);
    });
    document.body.append(host);
    if (startOpen) setOpen(true);
  };

  if (document.body) mount();
  else document.addEventListener("DOMContentLoaded", mount);
})();
