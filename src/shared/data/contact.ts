/**
 * How to reach the company: shown on the Contact us page (and the footer's
 * social links). Fill `COMPANY_CONTACT` in with the real details; until then a
 * detail reads "Coming soon". Names, "about" lines and hours may be message keys
 * (shared/i18n/messages/contact.ts) so they show in the visitor's language; plain
 * text is shown as written. With sample data on (`VITE_DEMO_DATA=true`) and no
 * real details yet, `DEMO_CONTACT` fills the page so the layout can be seen.
 */
import { DEMO_DATA_ENABLED } from "@/shared/lib/demo-mode";

export type Office = {
  /** e.g. "contact.office.head", "contact.office.akakiWarehouse". */
  name: string;
  /** One line: building, street, sub-city, city. */
  address: string;
  /** A Google Maps link to the exact spot (more precise than the address). */
  mapUrl?: string;
  phone?: string;
  /** e.g. "Mon–Fri, 8:30 AM – 5:30 PM (EAT)". */
  hours?: string;
};

export type Department = {
  /** e.g. "Customer support". */
  name: string;
  /** What to contact them about, a few words. */
  about?: string;
  /** The Contact form topic their messages go under (see features/contact/data/topics). */
  topic?: "support" | "verification" | "partnership" | "advertising" | "general" | "feedback";
  email?: string;
  phone?: string;
};

export type SocialNetwork =
  "telegram" | "facebook" | "x" | "linkedin" | "instagram" | "youtube" | "tiktok";

/** The real details. */
const COMPANY_CONTACT = {
  company: {
    /** As registered, e.g. "ANKUARU Trading PLC". */
    legalName: "",
    /** Trade licence or TIN, if you want it shown. */
    registration: "",
    /** e.g. "P.O. Box 1234, Addis Ababa". */
    poBox: "",
    /** e.g. "2024". */
    founded: "",
  },

  /** The main ways to reach the team. */
  email: "",
  phone: "",
  /** A second line, e.g. a mobile or toll-free number. */
  phoneAlt: "",
  /** WhatsApp number, e.g. "+251 9…". */
  whatsapp: "",
  /** Telegram username ("@ankuaru") or link. */
  telegram: "",
  /** Office hours, e.g. "Mon–Fri, 8:30 AM – 5:30 PM (EAT)". */
  hours: "",

  /** The first office is the main one: it goes on the map beside the form. */
  offices: [{ name: "contact.office.head", address: "", mapUrl: "", phone: "", hours: "" }] as Office[],

  /** Who to contact for what; a department with no email or phone is not shown. */
  departments: [
    {
      name: "contact.dept.support",
      topic: "support",
      about: "contact.dept.supportAbout",
      email: "",
      phone: "",
    },
    {
      name: "contact.dept.verification",
      topic: "verification",
      about: "contact.dept.verificationAbout",
      email: "",
      phone: "",
    },
    {
      name: "contact.dept.partnership",
      topic: "partnership",
      about: "contact.dept.partnershipAbout",
      email: "",
      phone: "",
    },
    {
      name: "contact.dept.advertising",
      topic: "advertising",
      about: "contact.dept.advertisingAbout",
      email: "",
      phone: "",
    },
  ] as Department[],

  /** Full profile links, e.g. "https://www.linkedin.com/company/ankuaru". */
  social: {
    telegram: "",
    facebook: "",
    x: "",
    linkedin: "",
    instagram: "",
    youtube: "",
    tiktok: "",
  } satisfies Record<SocialNetwork, string>,
};

/** Sample details for development and demos only: never the live site's real contacts. */
const DEMO_CONTACT: typeof COMPANY_CONTACT = {
  company: {
    legalName: "ANKUARU Trading PLC (demo)",
    registration: "TIN 0000000000 (demo)",
    poBox: "P.O. Box 0000, Addis Ababa",
    founded: "2024",
  },
  email: "info@example.com",
  phone: "+251 11 000 0000",
  phoneAlt: "+251 900 000 000",
  whatsapp: "+251 900 000 000",
  telegram: "@ankuaru_demo",
  hours: "contact.hoursWeekdays",
  offices: [
    {
      name: "contact.office.head",
      address: "Bole Road, Bole Sub-city, Addis Ababa",
      mapUrl: "",
      phone: "+251 11 000 0000",
      hours: "contact.hoursWeekdays",
    },
    {
      name: "contact.office.akakiWarehouse",
      address: "Akaki Kality Sub-city, Addis Ababa",
      mapUrl: "",
      phone: "+251 11 000 0001",
    },
  ],
  departments: [
    {
      name: "contact.dept.support",
      topic: "support",
      about: "contact.dept.supportAbout",
      email: "support@example.com",
      phone: "+251 11 000 0002",
    },
    {
      name: "contact.dept.verification",
      topic: "verification",
      about: "contact.dept.verificationAbout",
      email: "kyc@example.com",
      phone: "+251 11 000 0003",
    },
    {
      name: "contact.dept.partnership",
      topic: "partnership",
      about: "contact.dept.partnershipAbout",
      email: "partners@example.com",
      phone: "+251 11 000 0004",
    },
    {
      name: "contact.dept.advertising",
      topic: "advertising",
      about: "contact.dept.advertisingAbout",
      email: "ads@example.com",
      phone: "+251 11 000 0005",
    },
  ],
  social: {
    telegram: "https://t.me/",
    facebook: "https://www.facebook.com/",
    x: "https://x.com/",
    linkedin: "https://www.linkedin.com/",
    instagram: "https://www.instagram.com/",
    youtube: "https://www.youtube.com/",
    tiktok: "https://www.tiktok.com/",
  },
};

const hasRealDetails = Boolean(
  COMPANY_CONTACT.email || COMPANY_CONTACT.phone || COMPANY_CONTACT.offices[0]?.address,
);

/** What the site shows: the real details, or the sample ones in demo mode until those exist. */
export const CONTACT = DEMO_DATA_ENABLED && !hasRealDetails ? DEMO_CONTACT : COMPANY_CONTACT;

/** Offices with an address. */
export const OFFICES = CONTACT.offices.filter((office) => office.address.trim());
