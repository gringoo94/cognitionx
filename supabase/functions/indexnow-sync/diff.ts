// Pure change detection for IndexNow. No runtime-specific APIs, so the same
// file is exercised by the project's unit tests.

export type EntryKind = "page" | "redirect";
export interface ManifestEntry { url: string; hash: string; kind: EntryKind }
export interface KnownUrl { url: string; content_hash: string; kind: string; status: string }
export interface Changes {
  added: ManifestEntry[];
  updated: ManifestEntry[];
  removed: string[];
  unchanged: number;
}

const PRIVATE_PREFIXES = ["/admin", "/thank-you", "/api", "/~"];

/** Only canonical public URLs of the production host may be submitted. */
export function isEligibleUrl(url: string, host: string): boolean {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }
  if (parsed.protocol !== "https:" || parsed.host !== host) return false;
  if (parsed.search || parsed.hash || url.includes("?") || url.includes("#")) return false;
  const path = parsed.pathname;
  return !PRIVATE_PREFIXES.some((p) => path === p || path.startsWith(`${p}/`));
}

export function normalizeEntries(
  pages: { url: string; hash: string }[],
  redirects: { url: string; hash: string }[],
  host: string,
): ManifestEntry[] {
  const byUrl = new Map<string, ManifestEntry>();
  const add = (list: { url: string; hash: string }[], kind: EntryKind) => {
    for (const e of list ?? []) {
      if (!e || typeof e.url !== "string" || typeof e.hash !== "string" || !e.hash) continue;
      if (!isEligibleUrl(e.url, host) || byUrl.has(e.url)) continue;
      byUrl.set(e.url, { url: e.url, hash: e.hash, kind });
    }
  };
  add(pages, "page"); // a real page wins over a redirect with the same URL
  add(redirects, "redirect");
  return [...byUrl.values()];
}

export function computeChanges(
  manifest: ManifestEntry[],
  known: KnownUrl[],
  opts: { full?: boolean } = {},
): Changes {
  const knownByUrl = new Map(known.map((k) => [k.url, k]));
  const inManifest = new Set(manifest.map((m) => m.url));
  const changes: Changes = { added: [], updated: [], removed: [], unchanged: 0 };

  for (const entry of manifest) {
    const prev = knownByUrl.get(entry.url);
    if (!prev || prev.status !== "active") changes.added.push(entry);
    else if (opts.full || prev.content_hash !== entry.hash || prev.kind !== entry.kind) changes.updated.push(entry);
    else changes.unchanged++;
  }
  for (const k of known) {
    if (k.status === "active" && !inManifest.has(k.url)) changes.removed.push(k.url);
  }
  return changes;
}

/** A broken or partial manifest must not announce the whole site as deleted. */
export function isSuspiciousRemoval(removed: number, activeKnown: number): boolean {
  return removed > Math.max(10, Math.floor(activeKnown * 0.3));
}
