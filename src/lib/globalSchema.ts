// Global structured data shared across all pages.
// Provides Person (the practitioner), Organization (the brand), and
// WebSite (with SearchAction for Google sitelinks search box).

import { BUSINESS_CONTACTS, businessContactPoints } from "./businessContacts";

export const SITE_URL = "https://cognitionx.cloud";

const SAME_AS = [
  "https://t.me/gringoo94",
  "https://www.instagram.com/gringo.journal",
  "https://www.linkedin.com/in/dmitrii-iatco/",
  "https://www.b17.ru/dumitru_iatco/",
];

export const personSchema = {
  "@context": "https://schema.org",
  "@type": "Person",
  "@id": `${SITE_URL}/#person`,
  name: "Дмитрий Яцко",
  alternateName: "Dmitrii Iatco",
  jobTitle: "Психолог, КПТ и схема-терапевт",
  description:
    "Психолог, специалист по когнитивно-поведенческой и схема-терапии. Работаю онлайн с русскоязычными клиентами по всему миру.",
  url: `${SITE_URL}/about`,
  mainEntityOfPage: { "@id": `${SITE_URL}/about#profile` },
  image: `${SITE_URL}/og-default.webp`,
  email: "digitalgringoo@gmail.com",
  telephone: [BUSINESS_CONTACTS.moldova.telephone, BUSINESS_CONTACTS.uk.telephone],
  knowsLanguage: ["ru", "ro", "en"],
  knowsAbout: [
    "Когнитивно-поведенческая терапия",
    "Схема-терапия",
    "Депрессия",
    "Тревожные расстройства",
    "Панические атаки",
    "Выгорание",
    "Созависимость",
    "Низкая самооценка",
    "Синдром самозванца",
  ],
  alumniOf: {
    "@type": "CollegeOrUniversity",
    name: "Молдавский государственный университет",
  },
  hasCredential: [
    {
      "@type": "EducationalOccupationalCredential",
      credentialCategory: "degree",
      educationalLevel: "Master's degree",
      name: "Магистр клинической психологии",
      recognizedBy: { "@type": "CollegeOrUniversity", name: "Молдавский государственный университет" },
    },
    {
      "@type": "EducationalOccupationalCredential",
      credentialCategory: "certificate",
      name: "Когнитивно-поведенческая терапия (базовый курс + специализация по депрессии)",
      recognizedBy: { "@type": "Organization", name: "CBTLAB" },
    },
    {
      "@type": "EducationalOccupationalCredential",
      credentialCategory: "certificate",
      name: "Схема-терапия",
    },
  ],
  memberOf: {
    "@type": "Organization",
    name: "EABCT — European Association for Behavioural and Cognitive Therapies",
  },
  worksFor: { "@id": `${SITE_URL}/#organization` },
  sameAs: SAME_AS,
};

export const organizationSchema = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": `${SITE_URL}/#organization`,
  name: "CognitionX",
  alternateName: "Психолог Дмитрий Яцко",
  url: SITE_URL,
  logo: {
    "@type": "ImageObject",
    url: `${SITE_URL}/favicon.png`,
  },
  image: `${SITE_URL}/og-default.webp`,
  email: "digitalgringoo@gmail.com",
  founder: { "@id": `${SITE_URL}/#person` },
  telephone: BUSINESS_CONTACTS.moldova.telephone,
  contactPoint: businessContactPoints,
  sameAs: SAME_AS,
};

export const websiteSchema = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": `${SITE_URL}/#website`,
  url: SITE_URL,
  name: "CognitionX — Психолог Дмитрий Яцко",
  description:
    "Когнитивно-поведенческая и схема-терапия онлайн на русском языке.",
  inLanguage: "ru-RU",
  publisher: { "@id": `${SITE_URL}/#organization` },
  potentialAction: {
    "@type": "SearchAction",
    target: {
      "@type": "EntryPoint",
      urlTemplate: `${SITE_URL}/blog?q={search_term_string}`,
    },
    "query-input": "required name=search_term_string",
  },
};

export const globalSchema = [personSchema, organizationSchema, websiteSchema];

/** Author and publisher nodes for page-level schema: same @id as the global graph,
 *  with name and profile URL inline for crawlers that do not resolve references. */
export const authorNode = {
  "@type": "Person",
  "@id": `${SITE_URL}/#person`,
  name: personSchema.name,
  jobTitle: personSchema.jobTitle,
  url: `${SITE_URL}/about`,
};

export const publisherNode = {
  "@type": "Organization",
  "@id": `${SITE_URL}/#organization`,
  name: organizationSchema.name,
  url: SITE_URL,
  logo: organizationSchema.logo,
};

export interface BreadcrumbItem {
  name: string;
  url: string;
}

export function breadcrumbListSchema(items: BreadcrumbItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "@id": `${items[items.length - 1].url}#breadcrumb`,
    itemListElement: items.map((b, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: b.name,
      item: b.url,
    })),
  };
}
