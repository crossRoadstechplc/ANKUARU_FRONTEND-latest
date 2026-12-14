import type { MessageKey } from "@/shared/i18n/use-language";

/** What a Contact us message is about; staff filter their inbox by it. `label` is a message key. */
export const CONTACT_TOPICS = [
  { id: "general", label: "contact.topic.general" },
  { id: "support", label: "contact.topic.support" },
  { id: "verification", label: "contact.topic.verification" },
  { id: "partnership", label: "contact.topic.partnership" },
  { id: "advertising", label: "contact.topic.advertising" },
  { id: "feedback", label: "contact.topic.feedback" },
] as const satisfies readonly { id: string; label: MessageKey }[];

export type ContactTopic = (typeof CONTACT_TOPICS)[number]["id"];

export const isContactTopic = (value: unknown): value is ContactTopic =>
  CONTACT_TOPICS.some((topic) => topic.id === value);

/** The topic's message key, or the raw id for a topic this version does not know. */
export const topicLabel = (id: string): string =>
  CONTACT_TOPICS.find((topic) => topic.id === id)?.label ?? id;
