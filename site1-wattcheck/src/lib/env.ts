/**
 * Sanitizes verification tokens so users can paste either a raw token
 * OR a full `<meta name="..." content="TOKEN" />` HTML tag.
 */
export function sanitizeMetaToken(raw?: string): string {
  if (!raw) return "";
  const trimmed = raw.trim();
  if (!trimmed) return "";
  const match = trimmed.match(/content\s*=\s*["']([^"']+)["']/i);
  if (match && match[1]) {
    return match[1].trim();
  }
  return trimmed.replace(/^["']|["']$/g, "").trim();
}

/**
 * Normalizes AdSense publisher ID strictly to `ca-pub-XXXXXXXXXXXXXXXX` (16 digits).
 * Returns empty string for any invalid or incomplete input.
 */
export function normalizeAdsenseClientId(raw?: string): string {
  const cleaned = sanitizeMetaToken(raw);
  if (!cleaned) return "";
  const pubMatch = cleaned.match(/^(?:ca-)?pub-(\d{16})$/i);
  if (pubMatch?.[1]) {
    return `ca-pub-${pubMatch[1]}`;
  }
  if (/^\d{16}$/.test(cleaned)) {
    return `ca-pub-${cleaned}`;
  }
  return "";
}

/**
 * Validates a manual AdSense display ad slot ID strictly as a 10-digit numeric string.
 */
export function normalizeAdsenseSlotId(raw?: string): string {
  if (!raw) return "";
  const trimmed = raw.trim();
  return /^\d{10}$/.test(trimmed) ? trimmed : "";
}

/**
 * Extracts `src` URL if user pasted a full `<iframe src="..."></iframe>` snippet
 * and strictly requires an `https://` URL.
 */
export function sanitizeIframeUrl(raw?: string): string {
  if (!raw) return "";
  const trimmed = raw.trim();
  if (!trimmed) return "";
  const srcMatch = trimmed.match(/src\s*=\s*["']([^"']+)["']/i);
  const candidate = (srcMatch?.[1] ?? trimmed).replace(/^["']|["']$/g, "").trim();
  return /^https:\/\//i.test(candidate) ? candidate : "";
}
