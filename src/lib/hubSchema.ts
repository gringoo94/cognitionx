// JSON-LD for catalogue pages («Инструменты», «Тесты»): a CollectionPage with
// its author, dates and the list of items it links to.
import { SITE_URL, authorNode, publisherNode } from "./globalSchema";

export interface HubSchemaInput {
  /** root-relative path, e.g. "/tools/tests" */
  path: string;
  name: string;
  description: string;
  /** ISO dates (YYYY-MM-DD): first publication and last visible content change. */
  datePublished: string;
  dateModified: string;
  listName: string;
  items: { name: string; path: string }[];
}

export function buildHubSchema(input: HubSchemaInput) {
  const url = `${SITE_URL}${input.path}`;
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${url}#webpage`,
    url,
    name: input.name,
    description: input.description,
    inLanguage: "ru-RU",
    isAccessibleForFree: true,
    isPartOf: { "@id": `${SITE_URL}/#website` },
    author: authorNode,
    publisher: publisherNode,
    datePublished: input.datePublished,
    dateModified: input.dateModified,
    mainEntity: {
      "@type": "ItemList",
      name: input.listName,
      numberOfItems: input.items.length,
      itemListElement: input.items.map((it, i) => ({
        "@type": "ListItem",
        position: i + 1,
        url: `${SITE_URL}${it.path}`,
        name: it.name,
      })),
    },
  };
}
