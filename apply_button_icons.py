#!/usr/bin/env python3
"""Adds icons before template button labels. Run from the repo root: python3 apply_button_icons.py"""
import sys

def edit(path, pairs):
    s = open(path, encoding="utf-8").read()
    for old, new in pairs:
        if s.count(old) != 1:
            sys.exit(f"STOP: expected exactly one match in {path} for:\n{old[:90]}...\nNothing was written for this file.")
        s = s.replace(old, new, 1)
    open(path, "w", encoding="utf-8").write(s)
    print("updated", path)

HELPER = '''  // Icons shown before template button labels (link / phone / reply), matching WhatsApp's style.
  const TEMPLATE_BUTTON_ICONS = {
    url: "M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5",
    phone_number: "M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z",
    quick_reply: "M9 14 4 9l5-5M4 9h10a6 6 0 0 1 6 6v3"
  };

  function templateButtonIcon(type) {
    const key = String(type || "").toLocaleLowerCase();
    const path = TEMPLATE_BUTTON_ICONS[key === "phone" ? "phone_number" : key];
    if (!path) return null;
    const svgNs = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNs, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("class", "template-button-icon");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    const shape = document.createElementNS(svgNs, "path");
    shape.setAttribute("d", path);
    svg.append(shape);
    return svg;
  }

  function renderTemplateMessageActions(buttons) {'''

edit("assets/app.js", [
 ('  function renderTemplateMessageActions(buttons) {', HELPER),
 ('''        action.textContent = label;
        action.title = href;''',
  '''        const linkIcon = templateButtonIcon(type);
        if (linkIcon) action.append(linkIcon);
        action.append(element("span", "template-button-label", label));
        action.title = href;'''),
 ('''        action = element("span", "message-template-action", label);
        action.setAttribute("role", "button");''',
  '''        action = element("span", "message-template-action");
        const actionIcon = templateButtonIcon(type);
        if (actionIcon) action.append(actionIcon);
        action.append(element("span", "template-button-label", label));
        action.setAttribute("role", "button");'''),
 ('''    item.append(element("span", "template-preview-button-label", String(button?.text || button?.type || "Action")));''',
  '''    const previewLabel = element("span", "template-preview-button-label");
    const previewIcon = templateButtonIcon(button?.type);
    if (previewIcon) previewLabel.append(previewIcon);
    previewLabel.append(document.createTextNode(String(button?.text || button?.type || "Action")));
    item.append(previewLabel);'''),
 ('''          text: String(button.text || button.type || `Button ${index + 1}`),
          url: replaceTemplatePlaceholders(button.url, "button", descriptors, values, index)''',
  '''          text: String(button.text || button.type || `Button ${index + 1}`),
          type: String(button.type || ""),
          url: replaceTemplatePlaceholders(button.url, "button", descriptors, values, index)'''),
 ('''      action.append(element("strong", "", button.text));
      if (button.url) action.append(element("small", "", button.url));''',
  '''      const modelIcon = templateButtonIcon(button.type);
      const modelLabel = element("strong", "");
      if (modelIcon) modelLabel.append(modelIcon);
      modelLabel.append(document.createTextNode(button.text));
      action.append(modelLabel);
      if (button.url) action.append(element("small", "", button.url));'''),
])

edit("assets/styles.css", [
 ('.message-template-action + .message-template-action { border-top: 0; }',
  '''.message-template-action + .message-template-action { border-top: 0; }
.message-template-action { gap: 8px; }
.template-button-icon { flex: 0 0 auto; width: 1.15em; height: 1.15em; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
.template-button-label { min-width: 0; overflow-wrap: anywhere; }
.template-preview-button-label { display: inline-flex; align-items: center; justify-content: center; gap: 4px; }
.template-preview-action strong { display: inline-flex; align-items: center; gap: 4px; }'''),
])

for page in ("index.html", "404.html"):
    edit(page, [
     ("styles.css?v=20261212-hash-guard", "styles.css?v=20261214-button-icons"),
     ("app.js?v=20261212-plan-ends-on", "app.js?v=20261214-button-icons"),
    ])
print("Done. Now: git commit -am 'Add icons to template buttons' && git push")
