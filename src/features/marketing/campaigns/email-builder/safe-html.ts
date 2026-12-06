const ALLOWED = new Set([
  "P",
  "BR",
  "STRONG",
  "B",
  "EM",
  "I",
  "U",
  "S",
  "A",
  "H1",
  "H2",
  "H3",
  "UL",
  "OL",
  "LI",
  "SPAN",
]);

/** #abc, #aabbcc or rgb(…) as #aabbcc; null for anything else. */
export function toHex(value: string | null | undefined): string | null {
  const v = (value ?? "").trim().toLowerCase();
  if (/^#[0-9a-f]{6}$/.test(v)) return v;
  if (/^#[0-9a-f]{3}$/.test(v)) {
    return `#${[...v.slice(1)].map((c) => c + c).join("")}`;
  }
  const m = v.match(
    /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*(?:,\s*[\d.]+\s*)?\)$/,
  );
  if (!m) return null;
  return `#${m
    .slice(1, 4)
    .map((n) => Math.min(255, Number(n)).toString(16).padStart(2, "0"))
    .join("")}`;
}

/**
 * Rich text for showing on the canvas: only the tags the text editor
 * makes, links only to web, mail or phone addresses, text colour, no
 * other attributes. The backend cleans it again before anything is sent.
 */
export function toSafeHtml(html: string): string {
  if (typeof window === "undefined" || !html) return "";
  const doc = new DOMParser().parseFromString(
    `<div>${html}</div>`,
    "text/html",
  );
  const root = doc.body.firstElementChild;
  if (!root) return "";

  const clean = (node: Element) => {
    for (const child of Array.from(node.children)) {
      if (!ALLOWED.has(child.tagName)) {
        // Keep the words of anything else, drop the element.
        if (child.tagName === "SCRIPT" || child.tagName === "STYLE") {
          child.remove();
          continue;
        }
        const span = doc.createElement("span");
        span.textContent = child.textContent;
        child.replaceWith(span);
        continue;
      }
      const href = child.getAttribute("href");
      const color = toHex((child as HTMLElement).style.color);
      for (const attr of Array.from(child.attributes)) {
        child.removeAttribute(attr.name);
      }
      if (color) child.setAttribute("style", `color: ${color}`);
      if (
        child.tagName === "A" &&
        href &&
        /^(https?:|mailto:|tel:)/i.test(href)
      ) {
        child.setAttribute("href", href);
      }
      clean(child);
    }
  };
  clean(root);
  return root.innerHTML;
}
