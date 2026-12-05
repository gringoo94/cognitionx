// Shared public contacts for visible links and crawler-readable structured data.
export const BUSINESS_CONTACTS = {
  uk: { telephone: "+447599880865", display: "+44 7599 880865", whatsapp: "https://wa.me/447599880865" },
  moldova: { telephone: "+37378561081", display: "+373 785 61 081", href: "tel:+37378561081" },
};

export const businessContactPoints = [
  { "@type": "ContactPoint", telephone: BUSINESS_CONTACTS.uk.telephone, contactType: "WhatsApp", url: BUSINESS_CONTACTS.uk.whatsapp, availableLanguage: ["ru", "ro", "en"] },
  { "@type": "ContactPoint", telephone: BUSINESS_CONTACTS.moldova.telephone, contactType: "customer service", availableLanguage: ["ru", "ro", "en"] },
];