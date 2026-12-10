import type { AlertStatus } from "@/features/dashboard/api/alerts.api";
import {
  AlertSummary,
  MatchingNow,
} from "@/features/dashboard/components/listing-alerts/alert-summary";
import { Field, Options } from "@/features/dashboard/components/listing-alerts/form-controls";
import type { AlertDraft } from "@/features/dashboard/hooks/use-alert-draft";
import { suggestedName } from "@/features/dashboard/lib/listing-alert-options";
import { fieldClass, FormField } from "@/features/marketplace/components/posting-form/form-field";

/** Step 4: name, when to notify, a review of every choice and what matches now. */
export function ReviewStep({ form, onEdit }: { form: AlertDraft; onEdit: (step: number) => void }) {
  const { draft, set, toggleStatus, payload, preview } = form;
  return (
    <div className="space-y-4">
      <FormField label="Alert name">
        <input
          maxLength={80}
          value={draft.name}
          onChange={(event) => set("name", event.target.value)}
          placeholder={suggestedName(draft)}
          className={fieldClass}
        />
      </FormField>

      <Field label="Notify me when a listing">
        <Options
          options={[
            { id: "Active", label: "Is posted" },
            { id: "Closing Soon", label: "Is closing soon" },
          ]}
          selected={draft.statuses}
          onToggle={(id) => toggleStatus(id as AlertStatus)}
        />
      </Field>

      <div className="rounded-xl border border-t-border bg-t-bg p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-t-muted">Review</p>
        <AlertSummary alert={payload} onEdit={onEdit} />
      </div>

      <MatchingNow total={preview.total} items={preview.items} />
    </div>
  );
}
