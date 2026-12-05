import { describe, expect, it } from "vitest";
import { BUSINESS_CONTACTS, businessContactPoints } from "./businessContacts";
import { personSchema, organizationSchema } from "./globalSchema";
import { buildGeoBusinessSchema } from "./geoSchema";

describe("public business contacts", () => {
  it("keeps Google's Moldovan number in callable international format", () => {
    expect(BUSINESS_CONTACTS.moldova.telephone).toBe("+37378561081");
    expect(BUSINESS_CONTACTS.moldova.href).toBe("tel:+37378561081");
    expect(organizationSchema.telephone).toBe("+37378561081");
  });
  it("retains the UK WhatsApp number as an additional contact", () => {
    expect(BUSINESS_CONTACTS.uk.whatsapp).toBe("https://wa.me/447599880865");
    expect(personSchema.telephone).toEqual(["+37378561081", "+447599880865"]);
    expect(businessContactPoints.map(point => point.telephone)).toEqual(["+447599880865", "+37378561081"]);
  });
  it("uses the same contacts on online geography pages without inventing an office", () => {
    const schema = buildGeoBusinessSchema({ url: "https://cognitionx.cloud/psiholog-kishinev", name: "Онлайн-психолог", description: "Онлайн-консультации", city: "Кишинёв" });
    expect(schema.telephone).toBe("+37378561081");
    expect(schema.contactPoint).toEqual(businessContactPoints);
    expect(schema).not.toHaveProperty("address");
    expect(schema).not.toHaveProperty("hasMap");
  });
});