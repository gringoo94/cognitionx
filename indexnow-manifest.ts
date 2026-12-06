// Build-time IndexNow manifest: one stable content fingerprint per indexable
// URL, written to dist/indexnow-manifest.json. The `indexnow-sync` backend
// function reads the copy served by the production domain, compares it with
// what it submitted before and notifies IndexNow only about changed URLs.
import * as fs from "fs";
import * as path from "path";
import { createHash } from "crypto";

/** Public by design: IndexNow verifies ownership through /<key>.txt. */
export const INDEXNOW_KEY = "725e94b875dde08629b68d4a9675441c";

function decode(text: string): string {
  return text
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

/**
 * Fingerprint of what a reader or crawler sees: title, description, robots,
 * canonical and the visible text of #root. Asset file names, inline scripts
 * and markup-only changes are ignored, so a rebuild without a content change
 * keeps the same value.
 */
export function pageFingerprint(html: string): string {
  const pick = (re: RegExp) => decode((html.match(re)?.[1] ?? "").trim());
  const title = pick(/<title>([\s\S]*?)<\/title>/i);
  const description = pick(/<meta\s+name="description"\s+content="([^"]*)"/i);
  const robots = pick(/<meta\s+name="robots"\s+content="([^"]*)"/i);
  const canonical = pick(/<link\s+rel="canonical"\s+href="([^"]*)"/i);
  const refresh = pick(/<meta\s+http-equiv="refresh"\s+content="([^"]*)"/i);
  const rootStart = html.search(/<div id="root">/i);
  const rootEnd = html.search(/<\/body>/i);
  const root = rootStart >= 0 ? html.slice(rootStart, rootEnd >= 0 ? rootEnd : undefined) : "";
  const text = decode(
    root
      .replace(/<(script|style|noscript|svg)\b[\s\S]*?<\/\1>/gi, " ")
      .replace(/<[^>]+>/g, " "),
  )
    .replace(/\s+/g, " ")
    .trim();
  return createHash("sha256")
    .update([title, description, robots, canonical, refresh, text].join("\n"))
    .digest("hex")
    .slice(0, 32);
}

export interface IndexNowManifest {
  version: 1;
  host: string;
  key: string;
  keyLocation: string;
  pages: { url: string; hash: string }[];
  redirects: { url: string; hash: string }[];
}

export function writeIndexNowManifest(
  distDir: string,
  siteUrl: string,
  pagePaths: string[],
  redirectPaths: string[],
): IndexNowManifest {
  const read = (p: string) => {
    const file = p === "/" ? path.join(distDir, "index.html") : path.join(distDir, p, "index.html");
    return fs.existsSync(file) ? fs.readFileSync(file, "utf-8") : null;
  };
  const collect = (paths: string[]) =>
    [...new Set(paths)]
      .filter((p) => p.startsWith("/") && !/[?#]/.test(p))
      .map((p) => ({ p, html: read(p) }))
      .filter((e): e is { p: string; html: string } => e.html !== null)
      .map((e) => ({ url: `${siteUrl}${encodeURI(decodeURI(e.p))}`, hash: pageFingerprint(e.html) }))
      .sort((a, b) => a.url.localeCompare(b.url));

  const manifest: IndexNowManifest = {
    version: 1,
    host: new URL(siteUrl).host,
    key: INDEXNOW_KEY,
    keyLocation: `${siteUrl}/${INDEXNOW_KEY}.txt`,
    pages: collect(pagePaths),
    redirects: collect(redirectPaths),
  };
  fs.writeFileSync(path.join(distDir, "indexnow-manifest.json"), JSON.stringify(manifest));
  console.log(
    `[indexnow] manifest written: ${manifest.pages.length} pages, ${manifest.redirects.length} redirects`,
  );
  return manifest;
}
