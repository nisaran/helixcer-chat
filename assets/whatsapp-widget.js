(() => {
  const script = document.currentScript || document.querySelector("script[data-phone][src*='whatsapp-widget.js']");
  if (!script || document.getElementById("hx-whatsapp-widget")) return;
  const phone = String(script.getAttribute("data-phone") || "").replace(/\D/g, "");
  if (phone.length < 8) return;
  const position = script.getAttribute("data-position") === "left" ? "left" : "right";
  const title = script.getAttribute("data-title") || "Hi there!";
  const message = script.getAttribute("data-message") || "We are here to help you! Chat with us on WhatsApp for any queries.";
  const buttonLabel = script.getAttribute("data-label") || "Start chat";

  const mount = () => {
    if (!document.body || document.getElementById("hx-whatsapp-widget")) return;
    const host = document.createElement("div");
    host.id = "hx-whatsapp-widget";
    if (position === "left") host.className = "left";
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
        h2 { margin: 0; font-size: 26px; font-weight: 800; letter-spacing: .02em; text-transform: uppercase; }
        p { margin: 12px 0 0; color: #3d4946; font-size: 16px; line-height: 1.45; }
        a {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          margin-top: 18px;
          min-height: 48px;
          border-radius: 999px;
          background: #22c15e;
          color: #fff;
          font-size: 16px;
          font-weight: 800;
          letter-spacing: .04em;
          text-decoration: none;
          text-transform: uppercase;
        }
        a svg { width: 22px; height: 22px; flex: 0 0 22px; fill: currentColor; }
        a:hover { background: #1aaf52; }
        small { display: block; margin-top: 12px; color: #5d6a66; font-size: 12px; }
        .launcher {
          display: grid;
          place-items: center;
          width: 56px;
          height: 56px;
          border: 0;
          border-radius: 50%;
          background: #22c15e;
          color: #fff;
          box-shadow: 0 8px 20px rgba(24, 140, 70, .35);
          cursor: pointer;
          padding: 0;
        }
        .launcher:hover { background: #1aaf52; }
        .launcher svg { width: 30px; height: 30px; fill: currentColor; }
        .launcher .close { display: none; width: 22px; height: 22px; }
        :host(.open) .launcher .mark { display: none; }
        :host(.open) .launcher .close { display: block; }
      </style>
      <div class="panel" hidden>
        <h2></h2>
        <p></p>
        <a target="_blank" rel="noopener noreferrer">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 0 0-7.8 13.5L3 21l4.7-1.2A9 9 0 1 0 12 3Zm4.8 12.8c-.2.6-1.2 1.1-2 1.2-.5.1-1.2.2-3.5-.7-2.8-1.2-4.6-4.1-4.7-4.3-.2-.2-1.2-1.6-1.2-3s.8-2.1 1.1-2.4c.2-.2.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 1.9c.1.2.1.4 0 .6l-.4.7c-.1.2-.2.3-.1.5.4.7 1.1 1.5 1.8 2 .8.5 1.4.7 1.6.8.2.1.4.1.5-.1l.8-.9c.2-.2.4-.2.6-.1l1.8.8c.2.1.4.2.4.4 0 .1 0 .6-.2 1.2Z"/></svg>
          <span></span>
        </a>
        <small>Powered by Helixcer</small>
      </div>
      <button class="launcher" type="button" aria-expanded="false" aria-label="Open WhatsApp chat">
        <svg class="mark" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 0 0-7.8 13.5L3 21l4.7-1.2A9 9 0 1 0 12 3Zm4.8 12.8c-.2.6-1.2 1.1-2 1.2-.5.1-1.2.2-3.5-.7-2.8-1.2-4.6-4.1-4.7-4.3-.2-.2-1.2-1.6-1.2-3s.8-2.1 1.1-2.4c.2-.2.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 1.9c.1.2.1.4 0 .6l-.4.7c-.1.2-.2.3-.1.5.4.7 1.1 1.5 1.8 2 .8.5 1.4.7 1.6.8.2.1.4.1.5-.1l.8-.9c.2-.2.4-.2.6-.1l1.8.8c.2.1.4.2.4.4 0 .1 0 .6-.2 1.2Z"/></svg>
        <svg class="close" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>
      </button>
    `;
    shadow.querySelector("h2").textContent = title;
    shadow.querySelector("p").textContent = message;
    const link = shadow.querySelector("a");
    link.href = `https://wa.me/${phone}`;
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
  };

  if (document.body) mount();
  else document.addEventListener("DOMContentLoaded", mount);
})();
