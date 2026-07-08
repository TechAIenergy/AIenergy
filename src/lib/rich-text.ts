const BLOCK_TAGS = /<\/?(p|div|h1|h2|h3|h4|h5|h6|li|ul|ol)[^>]*>/gi;

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function hasHtmlMarkup(value: string) {
  return /<[^>]+>/.test(value);
}

function sanitizeTag(tag: string) {
  const match = tag.match(/^<\s*(\/?)\s*([a-z0-9]+)([^>]*)>/i);
  if (!match) return "";

  const [, slash, rawName, rawAttributes] = match;
  const name = rawName.toLowerCase();
  const isClosing = slash === "/";
  const allowedTags = new Set(["p", "div", "br", "strong", "b", "em", "i", "u", "ul", "ol", "li", "font"]);

  if (!allowedTags.has(name)) return "";
  if (isClosing) return `</${name}>`;
  if (name === "br") return "<br>";

  if (name === "font") {
    const sizeMatch = rawAttributes.match(/size\s*=\s*["']?([1-7])["']?/i);
    return sizeMatch ? `<font size="${sizeMatch[1]}">` : "<font>";
  }

  return `<${name}>`;
}

export function plainTextToRichTextHtml(input: string) {
  return input
    .trim()
    .split(/\n{2,}/)
    .map((paragraph) => `<p>${escapeHtml(paragraph).replace(/\n/g, "<br>")}</p>`)
    .join("");
}

export function sanitizeRichTextHtml(input: string | null | undefined) {
  const value = String(input || "").trim();
  if (!value) return "";

  if (!hasHtmlMarkup(value)) {
    return plainTextToRichTextHtml(value);
  }

  let sanitized = value
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<(script|style|iframe|object|embed|link|meta)[^>]*>[\s\S]*?<\/\1>/gi, "")
    .replace(/\son[a-z]+\s*=\s*(['"]).*?\1/gi, "")
    .replace(/\son[a-z]+\s*=\s*[^\s>]+/gi, "")
    .replace(/javascript:/gi, "")
    .replace(/<[^>]+>/g, sanitizeTag);

  sanitized = sanitized.replace(/<(p|div)>\s*<\/(p|div)>/gi, "");

  return sanitized.trim();
}

export function richTextToPlainText(input: string | null | undefined) {
  return String(input || "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(BLOCK_TAGS, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function prepareRichTextForEditor(input: string | null | undefined) {
  const value = String(input || "").trim();
  if (!value) return "<p><br></p>";

  return hasHtmlMarkup(value) ? sanitizeRichTextHtml(value) : plainTextToRichTextHtml(value);
}
