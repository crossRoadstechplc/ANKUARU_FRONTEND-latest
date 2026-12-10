/** What a Contact us message is about; staff filter their inbox by it. */
export const CONTACT_TOPICS = [
  { id: "general", label: "General question" },
  { id: "support", label: "Help with my account" },
  { id: "verification", label: "Verification (KYC)" },
  { id: "partnership", label: "Partnership" },
  { id: "advertising", label: "Advertising" },
  { id: "feedback", label: "Feedback" },
] as const;

export type ContactTopic = (typeof CONTACT_TOPICS)[number]["id"];

export const isContactTopic = (value: unknown): value is ContactTopic =>
  CONTACT_TOPICS.some((topic) => topic.id === value);

export const topicLabel = (id: string) =>
  CONTACT_TOPICS.find((topic) => topic.id === id)?.label ?? id;
