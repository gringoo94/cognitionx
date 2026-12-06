import { describe, it, expect } from "vitest";
import {
  computeChanges,
  isEligibleUrl,
  isSuspiciousRemoval,
  normalizeEntries,
} from "../../supabase/functions/indexnow-sync/diff";
import { pageFingerprint } from "../../indexnow-manifest";

const HOST = "cognitionx.cloud";
const u = (p: string) => `https://${HOST}${p}`;
const page = (p: string, hash: string) => ({ url: u(p), hash, kind: "page" as const });
const known = (p: string, hash: string, status = "active", kind = "page") => ({
  url: u(p), content_hash: hash, kind, status,
});

describe("IndexNow eligibility", () => {
  it("accepts only canonical public production URLs", () => {
    expect(isEligibleUrl(u("/blog/katastrofizaciya"), HOST)).toBe(true);
    expect(isEligibleUrl(u("/admin"), HOST)).toBe(false);
    expect(isEligibleUrl(u("/admin/login"), HOST)).toBe(false);
    expect(isEligibleUrl(u("/thank-you"), HOST)).toBe(false);
    expect(isEligibleUrl(u("/blog?page=2"), HOST)).toBe(false);
    expect(isEligibleUrl(u("/blog#top"), HOST)).toBe(false);
    expect(isEligibleUrl("http://cognitionx.cloud/blog", HOST)).toBe(false);
    expect(isEligibleUrl("https://id-preview--x.lovable.app/blog", HOST)).toBe(false);
    expect(isEligibleUrl("https://cognitionx.lovable.app/blog", HOST)).toBe(false);
  });

  it("drops ineligible and duplicate manifest entries", () => {
    const entries = normalizeEntries(
      [{ url: u("/a"), hash: "1" }, { url: u("/a"), hash: "2" }, { url: u("/admin"), hash: "3" }],
      [{ url: u("/a"), hash: "9" }, { url: u("/old"), hash: "4" }],
      HOST,
    );
    expect(entries).toEqual([page("/a", "1"), { url: u("/old"), hash: "4", kind: "redirect" }]);
  });
});

describe("IndexNow change detection", () => {
  it("submits every URL on the initial run", () => {
    const c = computeChanges([page("/", "1"), page("/blog", "2")], []);
    expect(c.added.map((e) => e.url)).toEqual([u("/"), u("/blog")]);
    expect(c.updated).toEqual([]);
    expect(c.removed).toEqual([]);
  });

  it("submits new, updated and deleted articles but not unchanged pages", () => {
    const c = computeChanges(
      [page("/", "1"), page("/blog/new", "n"), page("/blog/edited", "v2")],
      [known("/", "1"), known("/blog/edited", "v1"), known("/blog/deleted", "d")],
    );
    expect(c.added.map((e) => e.url)).toEqual([u("/blog/new")]);
    expect(c.updated.map((e) => e.url)).toEqual([u("/blog/edited")]);
    expect(c.removed).toEqual([u("/blog/deleted")]);
    expect(c.unchanged).toBe(1);
  });

  it("does not resubmit an already removed URL and re-adds it when it returns", () => {
    expect(computeChanges([page("/", "1")], [known("/", "1"), known("/gone", "g", "removed")]).removed).toEqual([]);
    expect(computeChanges([page("/gone", "g")], [known("/gone", "g", "removed")]).added).toHaveLength(1);
  });

  it("submits a page that became a redirect", () => {
    const c = computeChanges([{ url: u("/old"), hash: "same", kind: "redirect" }], [known("/old", "same")]);
    expect(c.updated.map((e) => e.url)).toEqual([u("/old")]);
  });

  it("resubmits everything in full mode", () => {
    const c = computeChanges([page("/", "1")], [known("/", "1")], { full: true });
    expect(c.updated).toHaveLength(1);
  });

  it("blocks a manifest that would remove most of the site", () => {
    expect(isSuspiciousRemoval(3, 200)).toBe(false);
    expect(isSuspiciousRemoval(100, 200)).toBe(true);
  });
});

describe("IndexNow page fingerprint", () => {
  const html = (assets: string, text: string) =>
    `<html><head><title>T</title><meta name="description" content="D" /><script src="/assets/${assets}.js"></script></head>` +
    `<body><div id="root"><main class="x-${assets}"><h1>${text}</h1><img src="/assets/${assets}.webp"></main></div></body></html>`;

  it("ignores asset file names and markup, reacts to text", () => {
    expect(pageFingerprint(html("a1", "Заголовок"))).toBe(pageFingerprint(html("b2", "Заголовок")));
    expect(pageFingerprint(html("a1", "Заголовок"))).not.toBe(pageFingerprint(html("a1", "Другой заголовок")));
  });
});
