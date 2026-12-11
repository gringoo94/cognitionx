import { describe, it, expect } from "vitest";
import { extractBlogFaq, shouldShowWorkbook, relatedFromClusters, relatedPostsFor } from "./blogSeo";

describe("blog SEO rules", () => {
  it("builds FAQ only from visible markdown questions", () => {
    const faq = extractBlogFaq({
      content: [{ type: "markdown", text: "Intro\n## Частые вопросы\n\n### Вопрос один?\n\nОтвет один.\n\n### Вопрос два?\n\nОтвет два.\n\n## Источники\n- x" }],
    });
    expect(faq).toEqual([
      { question: "Вопрос один?", answer: "Ответ один." },
      { question: "Вопрос два?", answer: "Ответ два." },
    ]);
  });
  it("reads single-question FAQ blocks", () => {
    expect(extractBlogFaq({ content: [{ type: "faq", text: "Да.", headers: ["Можно?"] }] })).toEqual([{ question: "Можно?", answer: "Да." }]);
  });
  it("shows the workbook on anxiety articles but not on decision articles", () => {
    expect(shouldShowWorkbook({ title: "Тревога без причины", tags: [] })).toBe(true);
    expect(shouldShowWorkbook({ title: "Переезжать или остаться", tags: ["Выбор"] })).toBe(false);
  });
  it("links overlapping anxiety articles together", () => {
    expect(relatedFromClusters("trevoga-bez-prichiny")).toContain("kak-izbavitsya-ot-trevogi");
  });
});

describe("search titles", () => {
  it("keeps every blog search title within 65 characters without changing the visible heading", async () => {
    const { blogPosts } = await import("@/data/blogPosts");
    const tooLong = blogPosts
      .filter((p) => (p.seoTitle || p.title).length > 65)
      .map((p) => `${p.slug} (${(p.seoTitle || p.title).length})`);
    expect(tooLong).toEqual([]);
    const dolzhen = blogPosts.find((p) => p.slug === "lovushka-dolzhen");
    expect(dolzhen?.seoTitle).toBe("Мысли «я должен»: как долженствование вызывает вину и тревогу");
    expect(dolzhen?.title).toBe("Мысли «я должен»: как долженствование вызывает вину и тревогу и что с этим делать");
  });
});

describe("relatedPostsFor", () => {
  const posts = [
    { slug: "trevoga-bez-prichiny", tags: ["тревога"] },
    { slug: "kak-izbavitsya-ot-trevogi", tags: ["тревога"] },
    { slug: "a", tags: ["сон"] },
    { slug: "b", tags: ["сон"] },
    { slug: "c", tags: ["другое"] },
  ];
  it("uses the topic cluster when the article belongs to one", () => {
    const slugs = relatedPostsFor("trevoga-bez-prichiny", posts).map((p) => p.slug);
    expect(slugs).toContain("kak-izbavitsya-ot-trevogi");
    expect(slugs).not.toContain("trevoga-bez-prichiny");
  });
  it("falls back to shared tags and never links an article to itself", () => {
    expect(relatedPostsFor("a", posts).map((p) => p.slug)).toEqual(["b"]);
  });
});

describe("article and catalogue schema", () => {
  const post = {
    slug: "katastrofizaciya",
    title: "Катастрофизация",
    description: "Описание",
    date: "2026-11-01",
    updatedAt: "2026-12-01",
    tags: ["КПТ", "Тревога"],
    image: "/blog/cover.webp",
    content: [{ type: "text" as const, text: "<p>Раз два три</p>" }],
  };

  it("names the author with a profile link and keeps publication and update dates", async () => {
    const { buildArticleSchema } = await import("./blogSeo");
    const schema = buildArticleSchema(post);
    expect(schema["@type"]).toBe("BlogPosting");
    expect(schema.author).toMatchObject({
      "@type": "Person",
      "@id": "https://cognitionx.cloud/#person",
      name: "Дмитрий Яцко",
      url: "https://cognitionx.cloud/about",
    });
    expect(schema.datePublished).toBe("2026-11-01");
    expect(schema.dateModified).toBe("2026-12-01");
    expect(schema.wordCount).toBe(3);
    expect(schema.articleSection).toBe("КПТ");
    expect(schema.image.url).toBe("https://cognitionx.cloud/blog/cover.webp");
  });

  it("falls back to the publication date when the article was never updated", async () => {
    const { buildArticleSchema } = await import("./blogSeo");
    expect(buildArticleSchema({ ...post, updatedAt: undefined }).dateModified).toBe("2026-11-01");
  });

  it("ends the article breadcrumb trail on the article itself", async () => {
    const { blogBreadcrumbs } = await import("./blogSeo");
    const trail = blogBreadcrumbs(post);
    expect(trail.map((b) => b.name)).toEqual(["Главная", "Блог", "КПТ", "Катастрофизация"]);
    expect(trail[3].url).toBe("https://cognitionx.cloud/blog/katastrofizaciya");
  });

  it("describes a catalogue page with author, dates and its list", async () => {
    const { buildHubSchema } = await import("./hubSchema");
    const hub = buildHubSchema({
      path: "/tools/tests",
      name: "Тесты",
      description: "Описание",
      datePublished: "2026-05-10",
      dateModified: "2026-12-11",
      listName: "Список",
      items: [{ name: "PHQ-9", path: "/tools/tests/phq-9" }],
    });
    expect(hub["@type"]).toBe("CollectionPage");
    expect(hub.author.name).toBe("Дмитрий Яцко");
    expect(hub.datePublished).toBe("2026-05-10");
    expect(hub.dateModified).toBe("2026-12-11");
    expect(hub.mainEntity.itemListElement[0]).toMatchObject({ position: 1, url: "https://cognitionx.cloud/tools/tests/phq-9" });
  });
});
