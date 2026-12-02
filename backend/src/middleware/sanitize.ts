const HTML_ESCAPE: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
  "/": "&#x2F;",
  "`": "&#x60;",
  "=": "&#x3D;",
};

export function escapeHtml(str: string): string {
  return String(str).replace(/[&<>"'`=/]/g, (c) => HTML_ESCAPE[c] ?? c);
}

export function stripHtml(str: string): string {
  return String(str).replace(/<[^>]*>/g, "").trim();
}

export function sanitizeForHtml(str: string): string {
  return escapeHtml(stripHtml(str));
}
