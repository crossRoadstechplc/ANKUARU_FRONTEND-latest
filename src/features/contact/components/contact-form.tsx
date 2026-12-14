import { useMutation } from "@tanstack/react-query";
import { CheckCircle2, Loader2, Send } from "lucide-react";
import { useState, type FormEvent } from "react";

import { useSession } from "@/features/auth/hooks/use-session";
import { FormAlert } from "@/features/auth/components/form-alert";
import { cn } from "@/shared/lib/utils";

import { sendContactMessage, type ContactMessageInput } from "../api/contact.api";
import { CONTACT_TOPICS, type ContactTopic } from "../data/topics";
import { useLanguage } from "@/shared/i18n/use-language";

const MAX_MESSAGE = 4000;
const field =
  "h-11 w-full rounded-lg border border-t-border bg-t-surface px-3.5 text-sm text-t-ink outline-none transition placeholder:text-t-muted/70 focus:border-t-primary focus:ring-2 focus:ring-t-primary/15";
const labelClass = "mb-1.5 block text-sm font-medium text-t-ink";

const empty = (topic: ContactTopic, name = "", phone = ""): ContactMessageInput => ({
  topic,
  name,
  email: "",
  phone,
  organisation: "",
  message: "",
  website: "",
});

/** The Contact us form: a topic, who is asking, how to reply, and the message. */
export function ContactForm({
  initialTopic = "general",
  className,
}: {
  initialTopic?: ContactTopic;
  /** Replaces the default card look (e.g. when the form sits inside another card). */
  className?: string;
}) {
  const { user } = useSession();
  const [values, setValues] = useState(() =>
    empty(initialTopic, user?.business_name || user?.display_name || "", user?.phone || ""),
  );
  const [problem, setProblem] = useState("");
  const send = useMutation({ mutationFn: sendContactMessage });
  const { t } = useLanguage();

  const set =
    <K extends keyof ContactMessageInput>(key: K) =>
    (value: ContactMessageInput[K]) =>
      setValues((current) => ({ ...current, [key]: value }));

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!values.email.trim() && !values.phone.trim()) {
      setProblem("contact.needReplyChannel");
      return;
    }
    setProblem("");
    send.mutate(values);
  };

  if (send.isSuccess) {
    return (
      <div
        className={cn(
          "grid place-items-center px-6 py-14 text-center",
          className ?? "rounded-3xl border border-t-border bg-t-surface",
        )}
      >
        <CheckCircle2 className="h-12 w-12 text-t-success" aria-hidden />
        <h2 className="mt-4 font-display text-2xl font-bold text-t-ink">{t("contact.messageSent")}</h2>
        <p role="status" className="mt-2 max-w-sm text-sm leading-6 text-t-muted">
          {values.email.trim()
            ? t("contact.thanksEmail", { name: values.name.split(" ")[0] ?? "" })
            : t("contact.thanksPhone", { name: values.name.split(" ")[0] ?? "" })}
        </p>
        <button
          type="button"
          onClick={() => {
            setValues(empty(values.topic, values.name, values.phone));
            send.reset();
          }}
          className="mt-6 inline-flex min-h-11 items-center rounded-full border border-t-border px-5 text-sm font-semibold text-t-ink transition hover:border-t-primary"
        >
          {t("contact.sendAnother")}
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={onSubmit}
      className={className ?? "rounded-3xl border border-t-border bg-t-surface p-6 sm:p-8"}
      aria-labelledby="contact-form-title"
    >
      <h2 id="contact-form-title" className="font-display text-xl font-bold text-t-ink">
        {t("contact.formTitle")}
      </h2>

      <div className="mt-5">
        <label htmlFor="contact-topic" className={labelClass}>
          {t("contact.topic")}
        </label>
        <select
          id="contact-topic"
          value={values.topic}
          onChange={(event) => set("topic")(event.target.value as ContactTopic)}
          className={field}
        >
          {CONTACT_TOPICS.map((topic) => (
            <option key={topic.id} value={topic.id}>
              {t(topic.label)}
            </option>
          ))}
        </select>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="contact-name" className={labelClass}>
            {t("common.name")}
          </label>
          <input
            id="contact-name"
            value={values.name}
            onChange={(event) => set("name")(event.target.value)}
            required
            minLength={2}
            maxLength={120}
            autoComplete="name"
            className={field}
          />
        </div>
        <div>
          <label htmlFor="contact-organisation" className={labelClass}>
            {t("contact.organisation")}
          </label>
          <input
            id="contact-organisation"
            value={values.organisation}
            onChange={(event) => set("organisation")(event.target.value)}
            maxLength={160}
            autoComplete="organization"
            className={field}
          />
        </div>
        <div>
          <label htmlFor="contact-email" className={labelClass}>
            {t("common.email")}
          </label>
          <input
            id="contact-email"
            type="email"
            value={values.email}
            onChange={(event) => set("email")(event.target.value)}
            maxLength={200}
            autoComplete="email"
            placeholder="name@company.com"
            className={field}
          />
        </div>
        <div>
          <label htmlFor="contact-phone" className={labelClass}>
            {t("common.phone")}
          </label>
          <input
            id="contact-phone"
            type="tel"
            value={values.phone}
            onChange={(event) => set("phone")(event.target.value)}
            maxLength={40}
            autoComplete="tel"
            placeholder="+251 9…"
            className={field}
          />
        </div>
      </div>

      <div className="mt-5">
        <label htmlFor="contact-message" className={labelClass}>
          {t("common.message")}
        </label>
        <textarea
          id="contact-message"
          value={values.message}
          onChange={(event) => set("message")(event.target.value)}
          required
          minLength={10}
          maxLength={MAX_MESSAGE}
          rows={5}
          placeholder={t("contact.messagePlaceholder")}
          className={cn(field, "h-auto resize-y py-2.5")}
        />
      </div>

      {/* Honeypot: hidden from people and screen readers; bots fill it in. */}
      <div aria-hidden className="absolute -left-[9999px] h-0 overflow-hidden">
        <label htmlFor="contact-website">Website</label>
        <input
          id="contact-website"
          tabIndex={-1}
          autoComplete="off"
          value={values.website}
          onChange={(event) => set("website")(event.target.value)}
        />
      </div>

      <div className="mt-4 space-y-4">
        <FormAlert message={problem || send.error?.message || ""} />
        <button
          type="submit"
          disabled={send.isPending}
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-t-primary px-6 text-sm font-semibold text-white transition hover:brightness-110 disabled:opacity-60 sm:w-auto"
        >
          {send.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
          ) : (
            <Send className="h-4 w-4" aria-hidden />
          )}
          {send.isPending ? t("common.sending") : t("contact.sendMessage")}
        </button>
      </div>
    </form>
  );
}
