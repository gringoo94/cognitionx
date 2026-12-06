// Notifies IndexNow (Bing, Yandex and others) about pages that were added,
// changed or removed on the published site.
//
// Source of truth is https://cognitionx.cloud/indexnow-manifest.json, emitted
// by the production build. Preview builds are never read, so they can never
// trigger a submission. State lives in public.indexnow_urls; every submission
// or failure is logged to public.indexnow_submissions.
//
// Callers: the daily managed schedule, or a signed-in admin.
// Body: { dryRun?: boolean, mode?: "diff" | "full", allowMassRemoval?: boolean }

import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";
import { authenticateCronRequest } from "../_shared/cron-auth.ts";
import { computeChanges, isSuspiciousRemoval, normalizeEntries } from "./diff.ts";

const SITE = "https://cognitionx.cloud";
const HOST = "cognitionx.cloud";
const MANIFEST_URL = `${SITE}/indexnow-manifest.json`;
const ENDPOINT = "https://api.indexnow.org/indexnow";
const MAX_ATTEMPTS = 3;
const MAX_WAIT_MS = 15_000;
const BATCH = 10_000;

const BodySchema = z.object({
  dryRun: z.boolean().optional(),
  mode: z.enum(["diff", "full"]).optional(),
  allowMassRemoval: z.boolean().optional(),
}).strict();

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function submit(payload: Record<string, unknown>) {
  let status = 0;
  let detail = "";
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    let retryAfter = 0;
    try {
      const res = await fetch(ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json; charset=utf-8" },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(20_000),
      });
      status = res.status;
      detail = (await res.text()).slice(0, 300);
      if (status === 200 || status === 202) return { ok: true, status, attempts: attempt, detail };
      // 400/403/422 are permanent (bad request, key not verified, wrong host).
      if (status !== 429 && status < 500) return { ok: false, status, attempts: attempt, detail };
      retryAfter = Number(res.headers.get("retry-after")) * 1000 || 0;
    } catch (err) {
      status = 0;
      detail = String((err as Error)?.message ?? err).slice(0, 300);
    }
    if (attempt < MAX_ATTEMPTS) {
      await sleep(Math.min(MAX_WAIT_MS, Math.max(retryAfter, 2000 * 2 ** (attempt - 1))));
    }
  }
  return { ok: false, status, attempts: MAX_ATTEMPTS, detail };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
  const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!SUPABASE_URL || !SERVICE_KEY) return json({ error: "Server misconfigured" }, 500);
  const sb = createClient(SUPABASE_URL, SERVICE_KEY);

  // Caller: managed schedule, otherwise a signed-in admin.
  let trigger = "schedule";
  if (authenticateCronRequest(req) !== null) {
    trigger = "admin";
    const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
    if (!token) return json({ error: "Unauthorized" }, 401);
    const { data: userData, error: userErr } = await sb.auth.getUser(token);
    if (userErr || !userData?.user) return json({ error: "Unauthorized" }, 401);
    const { data: roles } = await sb
      .from("user_roles").select("role").eq("user_id", userData.user.id).eq("role", "admin");
    if (!roles?.length) return json({ error: "Forbidden" }, 403);
  }

  let raw: unknown = {};
  try { raw = (await req.json()) ?? {}; } catch { /* empty body is fine */ }
  const parsed = BodySchema.safeParse(raw);
  if (!parsed.success) return json({ error: parsed.error.flatten().fieldErrors }, 400);
  const dryRun = parsed.data.dryRun === true;
  const full = parsed.data.mode === "full";
  const allowMassRemoval = parsed.data.allowMassRemoval === true;

  const log = async (row: Record<string, unknown>) => {
    const { error } = await sb.from("indexnow_submissions").insert({ trigger, dry_run: dryRun, mode: full ? "full" : "diff", ...row });
    if (error) console.error("indexnow log failed", error.message);
  };

  try {
    // 1. Manifest of the *published* site.
    const mRes = await fetch(MANIFEST_URL, { headers: { "Cache-Control": "no-cache" }, signal: AbortSignal.timeout(20_000) });
    let manifest: any = null;
    if (mRes.ok) { try { manifest = await mRes.json(); } catch { manifest = null; } } else await mRes.body?.cancel();
    if (!manifest || manifest.version !== 1 || manifest.host !== HOST || !Array.isArray(manifest.pages) ||
        typeof manifest.key !== "string" || !/^[a-zA-Z0-9-]{8,128}$/.test(manifest.key)) {
      return json({ status: "skipped", reason: "manifest_unavailable", httpStatus: mRes.status });
    }
    const key: string = manifest.key;
    const keyLocation = `${SITE}/${key}.txt`;

    // 2. Diff against what was submitted before.
    const entries = normalizeEntries(manifest.pages, manifest.redirects ?? [], HOST);
    if (entries.length === 0) return json({ status: "skipped", reason: "empty_manifest" });
    const { data: known, error: knownErr } = await sb
      .from("indexnow_urls").select("url, content_hash, kind, status").limit(20000);
    if (knownErr) throw new Error(`state read failed: ${knownErr.message}`);

    const changes = computeChanges(entries, known ?? [], { full });
    const urls = [...new Set([...changes.added, ...changes.updated].map((e) => e.url).concat(changes.removed))];
    const summary = {
      added: changes.added.length, updated: changes.updated.length,
      removed: changes.removed.length, unchanged: changes.unchanged,
    };
    if (urls.length === 0) return json({ status: "no_changes", ...summary });

    const activeKnown = (known ?? []).filter((k) => k.status === "active").length;
    if (!allowMassRemoval && isSuspiciousRemoval(changes.removed.length, activeKnown)) {
      await log({ ...summary, urls_count: urls.length, urls, success: false, error: "mass removal blocked: manifest looks incomplete" });
      return json({ status: "blocked", reason: "mass_removal", ...summary });
    }

    if (dryRun) return json({ status: "dry_run", ...summary, urls });

    // 3. The key file must be live, otherwise IndexNow rejects the batch.
    const kRes = await fetch(keyLocation, { signal: AbortSignal.timeout(15_000) });
    const kText = kRes.ok ? (await kRes.text()).trim() : (await kRes.body?.cancel(), "");
    if (kText !== key) {
      await log({ ...summary, urls_count: urls.length, urls, success: false, error: `key file not reachable (${kRes.status})` });
      return json({ status: "failed", reason: "key_file_unavailable", ...summary });
    }

    // 4. Submit, then record only what was accepted — failures retry next run.
    const now = new Date().toISOString();
    let attempts = 0, httpStatus = 0, accepted = 0, error: string | null = null;
    for (let i = 0; i < urls.length; i += BATCH) {
      const chunk = urls.slice(i, i + BATCH);
      const r = await submit({ host: HOST, key, keyLocation, urlList: chunk });
      attempts += r.attempts; httpStatus = r.status;
      if (!r.ok) { error = `IndexNow ${r.status || "network"}: ${r.detail}`; break; }
      accepted += chunk.length;
      const sent = new Set(chunk);
      const upserts = [...changes.added, ...changes.updated].filter((e) => sent.has(e.url)).map((e) => ({
        url: e.url, kind: e.kind, content_hash: e.hash, status: "active", last_submitted_at: now, updated_at: now,
      }));
      const gone = changes.removed.filter((u) => sent.has(u));
      if (upserts.length) {
        const { error: uErr } = await sb.from("indexnow_urls").upsert(upserts, { onConflict: "url" });
        if (uErr) { error = `state write failed: ${uErr.message}`; break; }
      }
      if (gone.length) {
        const { error: gErr } = await sb.from("indexnow_urls")
          .update({ status: "removed", last_submitted_at: now, updated_at: now }).in("url", gone);
        if (gErr) { error = `state write failed: ${gErr.message}`; break; }
      }
    }

    await log({ ...summary, urls_count: accepted, urls, http_status: httpStatus, attempts, success: !error, error });
    return json({ status: error ? "failed" : "submitted", ...summary, submitted: accepted, httpStatus, attempts, error });
  } catch (err) {
    const message = String((err as Error)?.message ?? err).slice(0, 500);
    console.error("indexnow-sync error", message);
    await log({ success: false, error: message });
    return json({ status: "failed", error: message });
  }
});
