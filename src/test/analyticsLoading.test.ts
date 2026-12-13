import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { runInNewContext } from "node:vm";
import { describe, expect, it, vi } from "vitest";

const html = readFileSync(`${process.cwd()}/index.html`, "utf8");
const loader = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)]
  .map((match) => match[1])
  .find((body) => body.includes("function loadAnalytics()"))!;

function setup(readyState = "loading") {
  const listeners = new Map<string, () => void>();
  const timers: { callback: () => void; delay: number }[] = [];
  const insertBefore = vi.fn();
  const window: Record<string, any> = {
    addEventListener: (name: string, callback: () => void) => listeners.set(name, callback),
    removeEventListener: (name: string) => listeners.delete(name),
  };
  const document = {
    readyState, referrer: "",
    createElement: () => ({}),
    getElementsByTagName: () => [{ parentNode: { insertBefore } }],
  };
  runInNewContext(loader, {
    window, document, location: { href: "https://cognitionx.cloud/" },
    setTimeout: (callback: () => void, delay: number) => {
      timers.push({ callback, delay }); return timers.length;
    },
    clearTimeout: vi.fn(),
    requestIdleCallback: (callback: () => void) => callback(),
  });
  return { listeners, timers, insertBefore, window };
}

describe("optional analytics loading", () => {
  it("waits for page load and a real four-second delay, even when the browser is idle", () => {
    const state = setup();
    expect(state.insertBefore).not.toHaveBeenCalled();
    expect(state.timers).toHaveLength(0);
    state.listeners.get("load")!();
    expect(state.timers[0].delay).toBe(4000);
    expect(state.insertBefore).not.toHaveBeenCalled();
    state.timers[0].callback();
    expect(state.insertBefore).toHaveBeenCalledTimes(2);
  });

  it("loads on first interaction without downloading providers twice", () => {
    const state = setup("complete");
    state.listeners.get("click")!();
    expect(state.insertBefore).toHaveBeenCalledTimes(2);
    state.timers[0].callback();
    state.window.loadAnalytics();
    expect(state.insertBefore).toHaveBeenCalledTimes(2);
    expect(state.listeners.size).toBe(0);
  });

  it("allows the exact loader under the existing Content Security Policy", () => {
    const hash = createHash("sha256").update(loader).digest("base64");
    expect(html).toContain(`'sha256-${hash}'`);
  });
});