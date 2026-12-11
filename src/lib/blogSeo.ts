import type { BlogPost } from "../data/blogPosts";
import { SITE_URL, authorNode, publisherNode, type BreadcrumbItem } from "./globalSchema";

export interface FaqItem {
  question: string;
  answer: string;
}

const clean = (s: string) =>
  s
    .replace(/<[^>]+>/g, " ")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[*_`>]+/g, "")
    .replace(/\s+/g, " ")
    .trim();

/** FAQ schema is built only from questions visible on the page. */
export function extractBlogFaq(post: Pick<BlogPost, "content">): FaqItem[] {
  const items: FaqItem[] = [];
  for (const block of post.content) {
    if (block.type === "faq") {
      if (block.headers?.[0]) {
        items.push({ question: clean(block.headers[0]), answer: clean(block.text) });
        continue;
      }
      try {
        const arr = JSON.parse(block.text);
        if (Array.isArray(arr)) {
          for (const it of arr) if (it?.q && it?.a) items.push({ question: clean(it.q), answer: clean(it.a) });
        }
      } catch {
        /* not JSON */
      }
    }
    if (block.type === "markdown") {
      const m = block.text.match(/\n##\s*(Частые вопросы|FAQ|Вопросы и ответы)[^\n]*\n([\s\S]*?)(?=\n##\s|$)/i);
      if (!m) continue;
      const parts = m[2].split(/\n###\s+/).slice(1);
      for (const part of parts) {
        const [q, ...rest] = part.split("\n");
        const answer = clean(rest.join(" "));
        if (q.trim() && answer) items.push({ question: clean(q), answer });
      }
    }
  }
  return items.filter((i) => i.question && i.answer);
}

const WORKBOOK_RE =
  /(КПТ|депресс|тревог|тревож|паник|руминац|мысл|искажен|ярлык|поведенческ|апати|ничего не хочется|нет сил|самокрит|избегани|выгоран)/i;

/** Show the CBT Workbook block on articles about CBT, mood, anxiety and thinking patterns. */
export function shouldShowWorkbook(post: Pick<BlogPost, "title" | "tags">): boolean {
  return WORKBOOK_RE.test([post.title, ...(post.tags || [])].join(" "));
}

/** Overlapping topics link to each other so search engines see one main page per intent. */
export const RELATED_CLUSTERS: string[][] = [
  ["kak-izbavitsya-ot-trevogi", "povyshennaya-trevozhnost", "trevoga-bez-prichiny", "trevozhnost-simptomy-proverka", "kpt-pri-trevoge"],
  ["panicheskaya-ataka-chto-delat", "pristup-trevogi-chto-delat", "kak-uspokoitsya", "somaticheskie-simptomy-trevogi"],
  ["kak-ponyat-chto-u-menya-depressiya", "kpt-pri-depressii", "shkala-beka-bdi", "depressiya-ili-vygoranie", "kogda-nichego-ne-hochetsya"],
  ["vygoranie-simptomy-vosstanovlenie", "depressiya-ili-vygoranie", "utrom-net-sil-zhit"],
  ["kpt-polnyj-gajd", "5-principov-kpt", "dokazatelnaya-baza-kpt", "10-mifov-o-kpt", "skolko-dlitsya-kpt"],
  ["kpt-vs-psihoanaliz", "ontologiya-psihoterapii", "kpt-polnyj-gajd"],
  ["sotsialnaya-trevozhnost", "malenkie-pobedy-ekspozicii", "trevoga-pered-vstrechej"],
  ["kak-vybrat-psihologa", "pervaya-sessiya-u-psihologa", "granicy-samopomoshchi"],
  ["lovushka-yarlykov", "kognitivnyj-barjer-vera-v-istinnost", "kto-tebe-eto-skazal", "lovushka-dolzhen"],
];

export function relatedFromClusters(slug: string, limit = 3): string[] {
  const out: string[] = [];
  for (const c of RELATED_CLUSTERS) {
    if (!c.includes(slug)) continue;
    for (const s of c) if (s !== slug && !out.includes(s)) out.push(s);
  }
  return out.slice(0, limit);
}

/** Per-slug related-post overrides; replace the cluster and tag-based picks. */
const RELATED_OVERRIDES: Record<string, string[]> = {
  "shema-terapiya-polnyj-gajd": [
    "8-prepyatstvij-na-puti-k-peremenam",
    "emocionalnaya-vera",
    "izbeganie-pobeg-ot-lovushki",
  ],
};

/**
 * Related posts for an article: override, then topic cluster, then shared tags.
 * Shared by the article page and the crawler prerender so both link the same posts.
 */
export function relatedPostsFor<T extends { slug: string; tags?: string[] }>(
  slug: string,
  posts: T[],
  limit = 3,
): T[] {
  const cluster = relatedFromClusters(slug, limit);
  const picked = RELATED_OVERRIDES[slug] ?? (cluster.length ? cluster : undefined);
  if (picked) {
    return picked
      .map((s) => posts.find((p) => p.slug === s))
      .filter((p): p is T => Boolean(p));
  }
  const tags = posts.find((p) => p.slug === slug)?.tags ?? [];
  return posts
    .filter((p) => p.slug !== slug && tags.some((t) => (p.tags ?? []).includes(t)))
    .slice(0, limit);
}

type SchemaPost = Pick<BlogPost, "slug" | "title" | "description" | "date" | "tags" | "content"> &
  Partial<Pick<BlogPost, "image" | "updatedAt">>;

const absoluteImage = (image?: string) =>
  image?.startsWith("http") ? image : `${SITE_URL}${image?.startsWith("/") ? "" : "/"}${image || "og-default.webp"}`;

export function blogWordCount(post: Pick<BlogPost, "content">): number {
  return post.content
    .filter((b) => typeof b.text === "string")
    .reduce((sum, b) => sum + clean(b.text).split(/\s+/).filter(Boolean).length, 0);
}

/** Breadcrumb trail of an article; shared by the page and the crawler prerender. */
export function blogBreadcrumbs(post: Pick<BlogPost, "slug" | "title" | "tags">): BreadcrumbItem[] {
  const section = post.tags?.[0];
  return [
    { name: "Главная", url: `${SITE_URL}/` },
    { name: "Блог", url: `${SITE_URL}/blog` },
    ...(section ? [{ name: section, url: `${SITE_URL}/blog?tag=${encodeURIComponent(section)}` }] : []),
    { name: post.title, url: `${SITE_URL}/blog/${post.slug}` },
  ];
}

/**
 * BlogPosting schema of an article: structure, author and dates.
 * Shared by the article page and the crawler prerender so both emit the same node.
 */
export function buildArticleSchema(post: SchemaPost) {
  const url = `${SITE_URL}/blog/${post.slug}`;
  const section = post.tags?.[0];
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    "@id": `${url}#article`,
    url,
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    isPartOf: { "@id": `${SITE_URL}/#website` },
    headline: post.title,
    description: post.description || post.title,
    image: { "@type": "ImageObject", url: absoluteImage(post.image), width: 1200, height: 630 },
    datePublished: post.date,
    dateModified: post.updatedAt || post.date,
    inLanguage: "ru-RU",
    isAccessibleForFree: true,
    wordCount: blogWordCount(post),
    ...(section ? { articleSection: section } : {}),
    ...(post.tags?.length ? { keywords: post.tags.join(", "), about: post.tags.map((t) => ({ "@type": "Thing", name: t })) } : {}),
    author: authorNode,
    publisher: publisherNode,
    speakable: { "@type": "SpeakableSpecification", cssSelector: ["h1", "[data-speakable]"] },
  };
}

export function buildFaqSchema(items: FaqItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((q) => ({
      "@type": "Question",
      name: q.question,
      acceptedAnswer: { "@type": "Answer", text: q.answer },
    })),
  };
}
