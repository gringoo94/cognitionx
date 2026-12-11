import { Plugin } from "vite";
import { seoRoutes } from "./seo-routes";
import { concreteRedirects } from "./src/lib/redirects";
import * as fs from "fs";
import * as path from "path";
import { pathToFileURL } from "url";
import { marked } from "marked";
import { writeIndexNowManifest } from "./indexnow-manifest";
import { relatedPostsFor, buildArticleSchema, buildFaqSchema, blogBreadcrumbs, extractBlogFaq } from "./src/lib/blogSeo";
import { breadcrumbListSchema } from "./src/lib/globalSchema";

const SITE_URL = "https://cognitionx.cloud";
const OG_IMAGE = `${SITE_URL}/og-default.webp`;

/**
 * Regional hreflang targeting for geo landings. The site is single-language
 * (ru), so every alternate is self-referencing: the same URL is declared for
 * ru, the regional ru-<CC> variants and x-default. Must mirror the runtime
 * alternates rendered by SEOHead / src/lib/geoAlternates.ts.
 */
const GEO_REGIONS: Record<string, string[]> = {
  "/psiholog-berlin": ["DE"],
  "/psiholog-myunhen": ["DE"],
  "/psiholog-gamburg": ["DE"],
  "/psiholog-germaniya": ["DE"],
  "/psiholog-amsterdam": ["NL"],
  "/psiholog-rotterdam": ["NL"],
  "/psiholog-niderlandy": ["NL"],
  "/psiholog-lissabon": ["PT"],
  "/psiholog-porto": ["PT"],
  "/psiholog-portugaliya": ["PT"],
  "/psiholog-tbilisi": ["GE"],
  "/psiholog-gruziya": ["GE"],
  "/psiholog-london": ["GB"],
  "/psiholog-velikobritaniya": ["GB"],
  "/psiholog-varshava": ["PL"],
  "/psiholog-krakov": ["PL"],
  "/psiholog-vroclav": ["PL"],
  "/psiholog-polsha": ["PL"],
  "/psiholog-riga": ["LV"],
  "/psiholog-latviya": ["LV"],
  "/psiholog-vilnyus": ["LT"],
  "/psiholog-litva": ["LT"],
  "/psiholog-belgrad": ["RS"],
  "/psiholog-serbiya": ["RS"],
  "/psiholog-kishinev": ["MD"],
  "/psiholog-moldova": ["MD"],
  "/psiholog-europa": ["RU", "DE", "IT"],
  "/psiholog-aziya": ["ID", "TH", "VN"],
  "/psiholog-usa": ["US"],
  "/psiholog-moskva": ["RU"],
  "/psiholog-dlya-it": ["DE", "NL", "PT", "GE"],
};

/**
 * Marks the tags react-helmet-async also renders as Helmet-owned, so on mount
 * Helmet reuses or replaces them in one step instead of adding a second copy.
 */
function markHelmetOwned(tag: string): string {
  const owned =
    /^<meta\s+(?:name="(?:description|robots|twitter:[^"]*)"|property="og:[^"]*")/i.test(tag) ||
    /^<link\s+rel="(?:canonical"|alternate"\s+hreflang=)/i.test(tag);
  return owned ? tag.replace(/\s*\/>$/, ' data-rh="true" />') : tag;
}

function alternateTags(routePath: string, canonicalUrl: string): string[] {
  const key = routePath.replace(/\/$/, "") || "/";
  const codes = ["ru", ...(GEO_REGIONS[key] || []).map((c) => `ru-${c}`), "x-default"];
  return codes.map(
    (hl) => `<link rel="alternate" hreflang="${hl}" href="${canonicalUrl}" />`
  );
}


/**
 * Pre-renders per-route HTML files with static SEO meta tags.
 * For each route in seoRoutes, creates a copy of index.html at the
 * corresponding path (e.g. /about → dist/about/index.html) with
 * baked-in <title>, <meta description>, OG tags, and canonical link.
 *
 * This gives crawlers that don't execute JS all the SEO signals they need.
 */
/**
 * Builds src/entry-server.tsx with Vite in SSR mode (separate, plugin-free
 * config so this plugin doesn't recurse) and returns its render(url).
 * Returns null on failure — the build then falls back to meta-only HTML.
 */
async function loadSsrRenderer(_distDir: string): Promise<((url: string) => Promise<string>) | null> {
  if (process.env.SEO_SSR_DISABLE === "1") return null;
  const outDir = path.resolve(process.cwd(), "node_modules/.seo-ssr");
  try {
    const { build } = await import("vite");
    const react = (await import("@vitejs/plugin-react-swc")).default;
    await build({
      configFile: false,
      logLevel: "warn",
      mode: "production",
      plugins: [react()],
      resolve: {
        alias: { "@": path.resolve(process.cwd(), "src") },
        dedupe: ["react", "react-dom"],
      },
      ssr: { noExternal: true },
      build: {
        ssr: path.resolve(process.cwd(), "src/entry-server.tsx"),
        outDir,
        emptyOutDir: true,
        copyPublicDir: false,
        minify: false,
        rollupOptions: { output: { format: "esm", entryFileNames: "entry-server.mjs", inlineDynamicImports: true } },
      },
    });
    const g = globalThis as any;
    // Minimal browser-ish globals some modules touch at import time.
    if (!g.localStorage) {
      const mem = new Map<string, string>();
      g.localStorage = g.sessionStorage = {
        getItem: (k: string) => mem.get(k) ?? null,
        setItem: (k: string, v: string) => void mem.set(k, String(v)),
        removeItem: (k: string) => void mem.delete(k),
        clear: () => mem.clear(),
        key: () => null,
        length: 0,
      };
    }
    const mod = await import(pathToFileURL(path.join(outDir, "entry-server.mjs")).href + `?t=${Date.now()}`);
    return mod.render as (url: string) => Promise<string>;
  } catch (err) {
    console.warn("[seo-plugin] SSR prerender unavailable, using meta-only HTML:", err);
    return null;
  }
}

/** Make prerendered markup visible without JS: framer-motion writes its
 *  `initial` state (opacity:0, translate) inline, which would hide text. */
function cleanSsrHtml(html: string): string {
  return html.replace(/style="([^"]*)"/g, (_m, css: string) => {
    const kept = css
      .split(";")
      .filter((d) => d.trim() && !/^\s*(opacity|transform|filter)\s*:/i.test(d))
      .join(";");
    return kept ? `style="${kept}"` : "";
  });
}

export function seoPlugin(): Plugin {
  return {
    name: "vite-plugin-seo-prerender",
    apply: "build",
    async closeBundle() {
      const distDir = path.resolve(process.cwd(), "dist");
      const indexPath = path.join(distDir, "index.html");
      if (!fs.existsSync(indexPath)) {
        console.warn("[seo-plugin] dist/index.html not found, skipping SEO pre-render");
        return;
      }
      const baseHtml = fs.readFileSync(indexPath, "utf-8");

      // Load blog posts so we can inline article HTML into prerendered /blog/:slug pages.
      // main.tsx uses createRoot (not hydrateRoot), so injected children inside #root are
      // safely discarded on first client render — no hydration mismatch.
      let blogPostsBySlug = new Map<string, any>();
      try {
        const mod: any = await import("./src/data/blogPosts");
        for (const p of mod.blogPosts) blogPostsBySlug.set(p.slug, p);
      } catch (err) {
        console.warn("[seo-plugin] could not load blogPosts for article prerender:", err);
      }

      // Build the effective route list: seoRoutes + auto-generated entries for
      // any published blog post that lacks an explicit seo-routes.ts row. This
      // makes new .md posts fully self-serve — no need to hand-edit seo-routes
      // or sitemap.xml.
      const explicitPaths = new Set(seoRoutes.map((r) => r.path.replace(/\/$/, "") || "/"));
      const autoBlogRoutes: typeof seoRoutes = [];
      for (const [slug, post] of blogPostsBySlug) {
        const p = `/blog/${slug}`;
        if (!explicitPaths.has(p)) {
          autoBlogRoutes.push({
            path: p,
            title: post.title,
            description: post.description || post.title,
            ogType: "article",
          });
        }
      }
      if (autoBlogRoutes.length) {
        console.log(`[seo-plugin] Auto-registered ${autoBlogRoutes.length} blog routes missing from seo-routes.ts`);
      }
      const effectiveRoutes = [...seoRoutes, ...autoBlogRoutes];

      let count = 0;
      let blogCount = 0;
      const ssrRender = await loadSsrRenderer(distDir);
      let ssrCount = 0;
      const ssrFailures: string[] = [];

      let overrideCount = 0;
      for (const route of effectiveRoutes) {
        const routePath = route.path;
        const canonicalUrl = `${SITE_URL}${route.canonicalPath || routePath}`;
        const url = `${SITE_URL}${routePath}`;

        // Soft redirect: when canonicalPath differs from path (legacy URL
        // consolidating onto a new target), emit a <meta http-equiv=refresh>
        // so browsers navigate to the destination without JS. Combined with
        // noindex + canonical-to-target this behaves like a static 301 for
        // crawlers on plain static hosting.
        const isSoftRedirect = !!route.canonicalPath && route.canonicalPath !== route.path;

        // Phase 5: for any /blog/<slug> route (non-redirect), the unified
        // registry (blogPosts.ts merges MD + legacy JSON + DB) is the source
        // of truth for title/description/ogType. Overrides seo-routes.ts so
        // stale hand-edited metadata cannot drift from the actual post.
        let effTitle = route.title;
        let effDescription = route.description;
        let effOgType: string = route.ogType || "website";
        const blogSlugMatch = !isSoftRedirect && routePath.match(/^\/blog\/([^/]+)$/);
        if (blogSlugMatch) {
          const post = blogPostsBySlug.get(blogSlugMatch[1]);
          if (post) {
            if (post.title && post.title !== effTitle) overrideCount++;
            effTitle = post.seoTitle || post.title;
            effDescription = post.description || post.title;
            effOgType = "article";
          }
        }
        const ogImage = route.ogImage || OG_IMAGE;

        // Build static meta tags
        const metaTags = [
          `<title>${escapeHtml(effTitle)}</title>`,
          `<meta name="description" content="${escapeAttr(effDescription)}" />`,
          `<link rel="canonical" href="${canonicalUrl}" />`,
          ...alternateTags(route.path, canonicalUrl),

          `<meta name="robots" content="${route.noindex ? "noindex, nofollow" : "index, follow"}" />`,
          `<meta name="theme-color" content="#0F172A" />`,
          `<meta property="og:type" content="${effOgType}" />`,
          `<meta property="og:url" content="${canonicalUrl}" />`,
          `<meta property="og:title" content="${escapeAttr(effTitle)}" />`,
          `<meta property="og:description" content="${escapeAttr(effDescription)}" />`,
          `<meta property="og:image" content="${ogImage}" />`,
          `<meta property="og:image:width" content="1200" />`,
          `<meta property="og:image:height" content="630" />`,
          `<meta property="og:locale" content="ru_RU" />`,
          `<meta property="og:site_name" content="Психолог Дмитрий Яцко" />`,
          `<meta name="twitter:card" content="summary_large_image" />`,
          `<meta name="twitter:title" content="${escapeAttr(effTitle)}" />`,
          `<meta name="twitter:description" content="${escapeAttr(effDescription)}" />`,
          `<meta name="twitter:image" content="${ogImage}" />`,
        ];
        if (isSoftRedirect) {
          metaTags.push(
            `<meta http-equiv="refresh" content="0; url=${canonicalUrl}" />`,
            `<link rel="preload" as="fetch" href="${canonicalUrl}" />`
          );
        }

        let html = baseHtml;

        // Strip every tag we re-emit so we don't end up with duplicates
        // from the static index.html fallback head.
        const stripPatterns: RegExp[] = [
          /<title>[\s\S]*?<\/title>\s*/gi,
          /<meta\s+name="description"[^>]*>\s*/gi,
          /<link\s+rel="canonical"[^>]*>\s*/gi,
          /<link\s+rel="alternate"\s+hreflang="[^"]*"[^>]*>\s*/gi,
          /<meta\s+name="robots"[^>]*>\s*/gi,
          /<meta\s+name="theme-color"[^>]*>\s*/gi,
          /<meta\s+property="og:(?:type|url|title|description|image|image:width|image:height|locale|site_name)"[^>]*>\s*/gi,
          /<meta\s+name="twitter:(?:card|title|description|image)"[^>]*>\s*/gi,
        ];
        for (const re of stripPatterns) html = html.replace(re, "");

        // Append BlogPosting JSON-LD for blog post routes.
        if (route.path.startsWith("/blog/") && route.path !== "/blog/") {
          const slug = route.path.replace(/^\/blog\//, "").replace(/\/$/, "");
          const post = blogPostsBySlug.get(slug);
          if (post) {
            // Same nodes the article page renders: BlogPosting (author, dates),
            // breadcrumbs and, when the article has a visible FAQ, FAQPage.
            const faq = extractBlogFaq(post);
            const blogPosting = [
              buildArticleSchema(post),
              breadcrumbListSchema(blogBreadcrumbs(post)),
              ...(faq.length >= 2 ? [buildFaqSchema(faq)] : []),
            ];
            metaTags.push(
              `<script type="application/ld+json">${JSON.stringify(blogPosting).replace(/</g, "\\u003c")}</script>`
            );
          }
        }

        const metaBlock = metaTags.map(markHelmetOwned).join("\n    ");

        // Inject full meta block after <head> opening + charset + viewport
        html = html.replace(
          /(<meta\s+name="viewport"[^>]*>)/,
          `$1\n    ${metaBlock}`
        );

        // For blog post routes, inline the article body into #root so crawlers
        // that don't execute JS see the full content (not just meta tags).
        let ssrHtml: string | null = null;
        let ssrSchema = "";
        if (ssrRender && !isSoftRedirect && !route.noindex) {
          try {
            const [markup, schemaScripts = ""] = (await ssrRender(routePath)).split("<!--seo-schema-->");
            ssrHtml = cleanSsrHtml(markup);
            ssrSchema = schemaScripts.replace(/\sdata-rh="true"/g, "").trim();
            if (!/<h1[\s>]/i.test(ssrHtml)) {
              // Blog pages load the post client-side; use the inlined article instead.
              if (/^\/blog\/[^/]+$/.test(routePath)) ssrHtml = null;
              else ssrFailures.push(`${routePath} (no <h1>)`);
            }
          } catch (err) {
            ssrFailures.push(`${routePath} (${(err as Error)?.message?.slice(0, 120)})`);
            ssrHtml = null;
          }
        }
        const slugMatch = routePath.match(/^\/blog\/([^/]+)$/);
        // The catalogue loads its posts client-side, so its prerender lists none:
        // give crawlers a plain link to every article.
        if (ssrHtml && routePath === "/blog") {
          const list = renderBlogIndexList([...blogPostsBySlug.values()]);
          const at = ssrHtml.lastIndexOf("</main>");
          if (at >= 0) ssrHtml = ssrHtml.slice(0, at) + list + ssrHtml.slice(at);
          else ssrFailures.push("/blog (no </main> for the article list)");
        }
        if (ssrHtml) {
          html = html.replace(/<div id="root"><\/div>/, () => `<div id="root">${ssrHtml}</div>`);
          // Page JSON-LD from SEOHead (already includes the global Person/Org/WebSite),
          // replacing the static fallback block so crawlers see one consistent graph.
          if (ssrSchema.includes("application/ld+json")) {
            if (!routePath.startsWith("/blog/") || !ssrSchema.includes('"BlogPosting"')) {
              html = html.replace(/<script type="application\/ld\+json">\s*[{[][\s\S]*?<\/script>\s*/, "");
              html = html.replace("</head>", () => `    ${ssrSchema}\n  </head>`);
            }
          }
          ssrCount++;
        } else if (slugMatch) {
          const post = blogPostsBySlug.get(slugMatch[1]);
          if (post) {
            const articleHtml = renderArticleHtml(post, url, [...blogPostsBySlug.values()]);
            html = html.replace(
              /<div id="root"><\/div>/,
              `<div id="root">${articleHtml}</div>`
            );
            blogCount++;
          }
        }

        // Determine output path
        if (routePath === "/") {
          // Overwrite the root index.html
          fs.writeFileSync(indexPath, html);
        } else {
          // Create dist/about/index.html, dist/blog/post/index.html, etc.
          const dir = path.join(distDir, routePath);
          fs.mkdirSync(dir, { recursive: true });
          fs.writeFileSync(path.join(dir, "index.html"), html);
        }
        count++;
      }

      console.log(`[seo-plugin] SSR content rendered for ${ssrCount} routes`);
      if (ssrFailures.length) {
        console.warn(`[seo-plugin] SSR issues on ${ssrFailures.length} routes (kept meta-only HTML):\n  ` + ssrFailures.join("\n  "));
      }
      fs.rmSync(path.resolve(process.cwd(), "node_modules/.seo-ssr"), { recursive: true, force: true });
      console.log(`[seo-plugin] Generated ${count} pre-rendered HTML files (${blogCount} with inlined blog article body; ${overrideCount} blog metadata overridden from registry)`);

      // Emit soft-redirect/410 pages from the unified redirects registry.
      const redirectPaths = new Set<string>();
      const routePaths = new Set(effectiveRoutes.map((r) => r.path));
      let redirectCount = 0;
      for (const entry of concreteRedirects()) {
        if (routePaths.has(entry.from)) continue; // a real route wins
        const targetUrl = entry.type === "301" ? `${SITE_URL}${entry.to}` : "";
        const html = renderRedirectHtml(baseHtml, entry, targetUrl);
        const dir = path.join(distDir, entry.from);
        fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(path.join(dir, "index.html"), html);
        redirectPaths.add(entry.from);
        redirectCount++;
      }
      console.log(`[seo-plugin] Generated ${redirectCount} redirect/gone pre-rendered HTML files`);

      // Regenerate dist/sitemap.xml from the effective route list so newly added
      // .md posts appear automatically and lastmod tracks each post's updatedAt.
      writeSitemap(distDir, effectiveRoutes, blogPostsBySlug, redirectPaths);
    },
  };
}

function renderRedirectHtml(
  baseHtml: string,
  entry: { from: string; to?: string; type: "301" | "410" },
  targetUrl: string
): string {
  let html = baseHtml;
  const stripPatterns: RegExp[] = [
    /<title>[\s\S]*?<\/title>\s*/gi,
    /<meta\s+name="description"[^>]*>\s*/gi,
    /<link\s+rel="canonical"[^>]*>\s*/gi,
    /<link\s+rel="alternate"\s+hreflang="[^"]*"[^>]*>\s*/gi,
    /<meta\s+name="robots"[^>]*>\s*/gi,
    /<meta\s+property="og:(?:type|url|title|description|image|image:width|image:height|locale|site_name)"[^>]*>\s*/gi,
    /<meta\s+name="twitter:(?:card|title|description|image)"[^>]*>\s*/gi,
  ];
  for (const re of stripPatterns) html = html.replace(re, "");

  const isGone = entry.type === "410";
  const title = isGone ? "Страница удалена" : "Перенаправление…";
  const description = isGone
    ? "Эта страница больше не доступна."
    : `Эта страница переехала на ${entry.to}.`;
  const canonical = isGone ? `${SITE_URL}${entry.from}` : targetUrl;

  const meta = [
    `<title>${escapeHtml(title)}</title>`,
    `<meta name="description" content="${escapeAttr(description)}" />`,
    `<link rel="canonical" href="${canonical}" />`,
    `<meta name="robots" content="${isGone ? "noindex, nofollow" : "noindex, follow"}" />`,
    isGone
      ? ``
      : `<meta http-equiv="refresh" content="0; url=${targetUrl}" />`,
    isGone ? `` : `<link rel="preload" as="fetch" href="${targetUrl}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:url" content="${canonical}" />`,
    `<meta property="og:title" content="${escapeAttr(title)}" />`,
    `<meta property="og:description" content="${escapeAttr(description)}" />`,
  ]
    .filter(Boolean)
    .map(markHelmetOwned)
    .join("\n    ");

  html = html.replace(/(<meta\s+name="viewport"[^>]*>)/, `$1\n    ${meta}`);

  // Visible fallback body for crawlers that ignore meta refresh and for humans
  // hitting the URL with JS disabled.
  const body = isGone
    ? `<main><h1>Страница удалена (410 Gone)</h1><p>Эта публикация больше не поддерживается. Возможно, вам подойдёт <a href="/blog">блог</a>.</p></main>`
    : `<main><h1>Страница переехала</h1><p>Открываем новую страницу: <a href="${entry.to}">${escapeHtml(entry.to || "")}</a></p></main>`;
  html = html.replace(/<div id="root"><\/div>/, `<div id="root">${body}</div>`);

  return html;
}

function writeSitemap(
  distDir: string,
  routes: { path: string; noindex?: boolean; canonicalPath?: string }[],
  blogPostsBySlug: Map<string, any>,
  redirectPaths: Set<string>
) {
  const seen = new Set<string>();
  const urls: string[] = [];
  for (const r of routes) {
    if (r.noindex) continue;
    const p = r.canonicalPath || r.path;
    if (seen.has(p)) continue;
    if (redirectPaths.has(p)) continue; // never advertise a redirected URL
    seen.add(p);
    const isBlogPost = /^\/blog\/[^/]+$/.test(p);
    const slug = isBlogPost ? p.replace(/^\/blog\//, "") : "";
    const post = slug ? blogPostsBySlug.get(slug) : null;
    // Only blog posts have an authoritative, page-specific timestamp.
    // Static routes get NO <lastmod> — stamping them with the build date
    // would rewrite every entry on each deploy and devalue the signal.
    const lastmod = post?.updatedAt || post?.date || null;
    // Geo landings (/psiholog-*) are primary commercial entry points and are
    // ranked above generic static pages so crawlers revisit them first.
    const isGeoPage = /^\/psiholog-[^/]+$/.test(p);
    const priority = p === "/" ? "1.0" : isGeoPage ? "0.8" : isBlogPost ? "0.7" : "0.6";
    const changefreq = p === "/" || p === "/blog" ? "weekly" : "monthly";
    urls.push(
      [
        "  <url>",
        `    <loc>${SITE_URL}${p}</loc>`,
        lastmod ? `    <lastmod>${lastmod}</lastmod>` : null,
        `    <changefreq>${changefreq}</changefreq>`,
        `    <priority>${priority}</priority>`,
        "  </url>",
      ]
        .filter(Boolean)
        .join("\n")
    );
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`;
  fs.writeFileSync(path.join(distDir, "sitemap.xml"), xml);
  // Keep the served copy (public/) identical to the built one, so dev preview,
  // robots.txt and llms.txt always point at the same, current URL set.
  fs.writeFileSync(path.resolve("public/sitemap.xml"), xml);
  console.log(`[seo-plugin] Wrote sitemap.xml (${urls.length} URLs)`);

  // IndexNow: fingerprint exactly the URLs the sitemap advertises, plus the
  // redirect/gone pages. A failure here must never fail the build.
  try {
    writeIndexNowManifest(distDir, SITE_URL, [...seen], [...redirectPaths]);
  } catch (err) {
    console.warn("[indexnow] manifest skipped:", (err as Error)?.message);
  }

  // robots.txt is generated by vite-plugin-llm-assets during buildEnd, i.e.
  // after public/ was copied into dist/. Re-copy so dist ships the fresh one.
  const robotsSrc = path.resolve("public/robots.txt");
  if (fs.existsSync(robotsSrc)) {
    let robots = fs.readFileSync(robotsSrc, "utf-8");
    robots = robots.replace(/^# sitemap\.xml: \d+ URL$/m, `# sitemap.xml: ${urls.length} URL`);
    fs.writeFileSync(robotsSrc, robots);
    fs.writeFileSync(path.join(distDir, "robots.txt"), robots);
    console.log("[seo-plugin] Synced robots.txt into dist/");
  }
  for (const f of ["llms.txt", "llms-full.txt", "llms-geo.txt"]) {
    const src = path.resolve(`public/${f}`);
    if (fs.existsSync(src)) fs.copyFileSync(src, path.join(distDir, f));
  }
}


/**
 * Render a blog post into static HTML for crawler-visible prerender.
 * Uses semantic tags so Google, GPTBot, ClaudeBot, PerplexityBot can ingest
 * the article without executing JavaScript. Content is replaced on hydration
 * since main.tsx uses createRoot (no hydration mismatch).
 */
/** Static list of every article for the /blog prerender, newest first. */
function renderBlogIndexList(posts: any[]): string {
  const items = [...posts]
    .sort((a, b) => String(b.date).localeCompare(String(a.date)))
    .map((p) => `<li><a href="/blog/${p.slug}">${escapeHtml(p.title)}</a></li>`)
    .join("");
  return `<section aria-label="Все статьи"><h2>Все статьи</h2><ul>${items}</ul></section>`;
}

/** Site links for the article prerender, mirroring Navbar and Footer. */
const ARTICLE_NAV: [string, string][] = [
  ["/", "Главная"],
  ["/about", "Обо мне"],
  ["/blog", "Блог"],
  ["/tools", "Инструменты"],
  ["/contact", "Контакты"],
  ["/booking", "Записаться"],
];
const ARTICLE_FOOTER: [string, string][] = [
  ["/cbt-therapy", "КПТ"],
  ["/schema-therapy", "Схема-терапия"],
  ["/online-therapy", "Онлайн-терапия"],
  ["/specialists", "Специалисты"],
  ["/privacy", "Конфиденциальность"],
  ["/informed-consent", "Информированное согласие"],
];
const linkList = (links: [string, string][]) =>
  links.map(([href, label]) => `<a href="${href}">${escapeHtml(label)}</a>`).join(" · ");

function renderArticleHtml(post: any, url: string, allPosts: any[] = []): string {
  const dateIso = post.date;
  const dateLabel = new Date(post.date).toLocaleDateString("ru", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const updated =
    post.updatedAt && post.updatedAt !== post.date
      ? ` · обновлено <time datetime="${post.updatedAt}">${new Date(post.updatedAt).toLocaleDateString("ru", { day: "numeric", month: "long", year: "numeric" })}</time>`
      : "";

  const blocks: string[] = [];
  for (const block of post.content || []) {
    if (block.type === "preface") {
      blocks.push(`<p data-speakable>${block.text}</p>`);
    } else if (block.type === "heading") {
      const tag = block.level === 2 ? "h2" : "h3";
      blocks.push(`<${tag}>${block.text}</${tag}>`);
    } else if (block.type === "quote") {
      blocks.push(`<blockquote>${block.text}</blockquote>`);
    } else if (block.type === "text") {
      blocks.push(`<div>${block.text}</div>`);
    } else if (block.type === "markdown") {
      // Strip custom directives (:::preface, ::component{#id}) so marked
      // renders plain markdown for crawlers; the interactive React path
      // handles them at runtime.
      const cleaned = String(block.text || "")
        .replace(/^::[a-zA-Z][\w-]*\{[^}]*\}\s*$/gm, "")
        .replace(/^:::\s*[a-zA-Z][\w-]*\s*$/gm, "")
        .replace(/^:::\s*$/gm, "");
      blocks.push(marked.parse(cleaned, { async: false }) as string);
    }
    // "component" blocks are interactive — skipped in static prerender.
  }

  const tags = (post.tags || [])
    .map((t: string) => `<span>${escapeHtml(t)}</span>`)
    .join(" ");

  const related = relatedPostsFor(post.slug, allPosts)
    .map((rp: any) => `<li><a href="/blog/${rp.slug}">${escapeHtml(rp.title)}</a></li>`)
    .join("");

  return [
    `<header><nav aria-label="Основная навигация">${linkList(ARTICLE_NAV)}</nav></header>`,
    `<main>`,
    `<nav aria-label="Хлебные крошки"><a href="/">Главная</a> › <a href="/blog">Блог</a> › <span>${escapeHtml(post.title)}</span></nav>`,
    `<article>`,
    `<header>`,
    `<p>Автор: <a href="/about" rel="author">Дмитрий Яцко</a>, клинический психолог · <time datetime="${dateIso}">${dateLabel}</time>${updated}</p>`,
    `<h1>${escapeHtml(post.title)}</h1>`,
    `<p>${escapeHtml(post.description)}</p>`,
    tags ? `<div>${tags}</div>` : ``,
    `</header>`,
    blocks.join(""),
    `<footer><p><a href="${url}">${url}</a></p></footer>`,
    `</article>`,
    related ? `<aside><h2>Читайте также</h2><ul>${related}</ul></aside>` : ``,
    `<p><a href="/blog">Все статьи блога</a> · <a href="/booking">Записаться на консультацию</a></p>`,
    `</main>`,
    `<footer><nav aria-label="Разделы сайта">${linkList(ARTICLE_FOOTER)}</nav></footer>`,
  ].join("");
}

function escapeHtml(str: string): string {
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function escapeAttr(str: string): string {
  return str.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
