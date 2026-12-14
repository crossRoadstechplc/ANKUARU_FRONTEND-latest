import { MarketplaceShell } from "@/features/marketplace/components/shell/marketplace-shell";

import {
  CompanyFacts,
  ContactHero,
  ContactInfoPanel,
  DepartmentContacts,
  OfficeLocations,
} from "../components/contact-details";
import { ContactForm } from "../components/contact-form";
import type { ContactTopic } from "../data/topics";
import { useLanguage } from "@/shared/i18n/use-language";

/**
 * Contact us, top to bottom: a header with one-tap call / email / WhatsApp; the
 * message form and, beside it, every direct channel; each department; the offices on a
 * map; the registered company details. Everything comes from
 * shared/data/contact.ts; a detail not filled in yet reads "Coming soon".
 */
export function ContactPage({ topic }: { topic?: ContactTopic | undefined }) {
  const { t } = useLanguage();
  return (
    <MarketplaceShell>
      <main id="main-content" className="pb-20">
        <div className="page-container pt-6 sm:pt-8">
          <ContactHero />
        </div>

        <section
          id="enquiry-form"
          aria-label={t("contact.sendMessage")}
          className="page-container mt-10 scroll-mt-24"
        >
          <div className="flex flex-col gap-6 lg:flex-row lg:items-stretch">
            {/* Remounts when a department's link is followed, so the form opens on that topic. */}
            <ContactForm
              key={topic ?? "general"}
              initialTopic={topic ?? "general"}
              className="flex-1 rounded-3xl border border-t-border bg-t-surface p-6 sm:p-8"
            />
            <div className="lg:w-96 lg:shrink-0">
              <ContactInfoPanel />
            </div>
          </div>
        </section>

        <div className="page-container mt-16 space-y-16">
          <DepartmentContacts />
          <OfficeLocations />
          <CompanyFacts />
        </div>
      </main>
    </MarketplaceShell>
  );
}
