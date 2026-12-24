import { useMutation } from "@tanstack/react-query";
import { ImagePlus, Loader2, RefreshCw, Trash2 } from "lucide-react";
import { useRef, useState } from "react";

import { useSession } from "@/features/auth/hooks/use-session";
import { openSignIn } from "@/features/auth/stores/sign-in-modal-store";
import { uploadListingImage } from "@/features/marketplace/api/marketplace.api";
import { resizeImage } from "@/features/marketplace/lib/resize-image";
import { cn } from "@/shared/lib/utils";

import {
  getProductsForCategory,
  displayOrNA,
  localName,
} from "@/features/marketplace/data/commodity-taxonomy";
import {
  categoryLabel,
  formatPrice,
  gradeDisplay,
  intentLabel,
  processLabel,
  regionLabel,
  transactionLabel,
} from "@/features/marketplace/lib/commodity-labels";
import {
  draftItems,
  formatQuantity,
  type ListingDraft,
} from "@/features/marketplace/schemas/listing.schema";

import { fieldClass, FormField, FormSection, StepHeader } from "../form-field";
import type { StepProps } from "./step-props";
import { useLanguage } from "@/shared/i18n/use-language";

export function ReviewStep({ draft, setField, error }: StepProps) {
  const { t } = useLanguage();
  const items = draftItems(draft);
  return (
    <div className="space-y-5">
      <StepHeader title={t("post.reviewSubmit")} />
      <FormSection title={t("post.photo")}>
        <PhotoField
          value={draft.imageUrl}
          invalid={Boolean(error && draft.imageUrl)}
          onChange={(url) => setField("imageUrl", url)}
        />
      </FormSection>

      <FormSection
        title={
          items.length > 1 ? t("post.summaryMany", { count: items.length }) : t("post.summary")
        }
      >
        <div className="space-y-3">
          {items.map((item, index) => (
            <div key={index} className="overflow-hidden rounded-lg border border-t-border">
              {items.length > 1 && (
                <p className="border-b border-t-border bg-t-bg px-4 py-2 text-xs font-semibold uppercase tracking-wide text-t-muted">
                  {t("post.productN", { n: index + 1 })}
                </p>
              )}
              <DraftSummary draft={item} showIntent={index === 0} />
            </div>
          ))}
        </div>
      </FormSection>
    </div>
  );
}

function DraftSummary({ draft, showIntent }: { draft: ListingDraft; showIntent: boolean }) {
  const { t } = useLanguage();
  const product = draft.categoryId
    ? getProductsForCategory(draft.categoryId).find((p) => p.id === draft.productId)
    : undefined;
  const notSet = t("post.notSet");
  const na = t("market.na");
  const rows: [string, string][] = [
    ...(showIntent
      ? [[t("post.intent"), draft.intent ? intentLabel(draft.intent) : notSet] as [string, string]]
      : []),
    [t("post.category"), draft.categoryId ? categoryLabel(draft.categoryId) : notSet],
    [t("post.product"), product ? localName(product) : notSet],
  ];
  if (draft.categoryId === "coffee") {
    rows.push(
      [t("post.region"), draft.region ? regionLabel(draft.region) : na],
      [t("post.grade"), gradeDisplay(draft.grade || undefined)],
      [t("post.process"), draft.process ? processLabel(draft.process) : na],
      [t("post.transaction"), draft.transaction ? transactionLabel(draft.transaction) : na],
    );
  }
  rows.push([t("post.quantity"), displayOrNA(formatQuantity(draft.quantity, draft.quantityUnit))]);
  rows.push([t("post.expiresAt"), draft.expiresAt || notSet]);

  return (
    <dl className="divide-y divide-t-border text-sm">
      {rows.map(([label, value]) => (
        <div key={label} className="grid grid-cols-[8rem_1fr] gap-3 px-4 py-2.5">
          <dt className="text-t-muted">{label}</dt>
          <dd className="font-medium text-t-ink">{value}</dd>
        </div>
      ))}
      <div className="grid grid-cols-[8rem_1fr] gap-3 bg-t-bg/60 px-4 py-2.5">
        <dt className="text-t-muted">{t("post.price")}</dt>
        <dd className="font-semibold text-t-ink">
          {draft.priceOnRequest
            ? t("post.priceOnRequest")
            : formatPrice(
                draft.priceAmount ? Number(draft.priceAmount) : null,
                draft.quantityUnit,
                draft.priceCurrency,
              )}
        </dd>
      </div>
    </dl>
  );
}

/**
 * Upload a photo (resized in the browser first), or paste a link to one.
 * Uploading needs an account; guests are asked to sign in.
 */
export function PhotoField({
  value,
  invalid,
  onChange,
  fallback,
}: {
  value: string;
  invalid: boolean;
  onChange: (url: string) => void;
  /** The stock picture the market shows while there is no photo; previewed until one is added. */
  fallback?: string;
}) {
  const { t, tx } = useLanguage();
  const { user } = useSession();
  const inputRef = useRef<HTMLInputElement>(null);
  const [broken, setBroken] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [problem, setProblem] = useState("");
  const [showLink, setShowLink] = useState(false);
  const upload = useMutation({
    mutationFn: async (file: File) => uploadListingImage(await resizeImage(file)),
    onSuccess: (url) => {
      setBroken(false);
      setProblem("");
      onChange(url);
    },
    onError: (failure) => setProblem(failure.message || "post.uploadFailed"),
  });

  const url = value.trim();
  const hasPhoto = /^https?:\/\//i.test(url) && !broken;

  const choose = () => {
    if (!user) {
      setProblem("post.signInToUpload");
      openSignIn("post_listing", null);
      return;
    }
    inputRef.current?.click();
  };
  const take = (file: File | undefined) => {
    if (!file) return;
    if (!user) return choose();
    setProblem("");
    upload.mutate(file);
  };

  return (
    <div className="space-y-3">
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        tabIndex={-1}
        onChange={(event) => {
          take(event.target.files?.[0]);
          event.target.value = "";
        }}
      />
      {hasPhoto ? (
        <div className="overflow-hidden rounded-lg border border-t-border">
          {/* A large preview, as buyers will see it on the listing. */}
          <div className="relative aspect-video w-full bg-t-bg">
            <img
              src={url}
              alt={t("post.listingPhoto")}
              className="absolute inset-0 h-full w-full object-cover"
              onError={() => setBroken(true)}
            />
            {upload.isPending && (
              <div className="absolute inset-0 grid place-items-center bg-black/40">
                <Loader2 className="h-6 w-6 animate-spin text-white" aria-hidden />
              </div>
            )}
          </div>
          <div className="flex items-center gap-3 p-3">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-t-ink">{t("post.photoAdded")}</p>
              <p className="truncate text-xs text-t-muted">{url.split("/").pop()}</p>
            </div>
            <div className="flex shrink-0 gap-2">
              <button
                type="button"
                onClick={choose}
                disabled={upload.isPending}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-t-border px-3 text-sm font-medium text-t-ink transition hover:bg-t-bg disabled:opacity-60"
              >
                {upload.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                ) : (
                  <RefreshCw className="h-4 w-4" aria-hidden />
                )}
                {t("post.replace")}
              </button>
              <button
                type="button"
                onClick={() => onChange("")}
                aria-label={t("post.removePhoto")}
                className="inline-flex size-9 items-center justify-center rounded-lg border border-t-border text-t-muted transition hover:bg-red-50 hover:text-red-700"
              >
                <Trash2 className="h-4 w-4" aria-hidden />
              </button>
            </div>
          </div>
        </div>
      ) : (
        <>
          {fallback && (
            <div className="overflow-hidden rounded-lg border border-t-border">
              <div className="relative aspect-video w-full bg-t-bg">
                <img
                  src={fallback}
                  alt=""
                  className="absolute inset-0 h-full w-full object-cover opacity-80"
                />
              </div>
              <p className="px-3 py-2 text-xs text-t-muted">{t("post.defaultPhoto")}</p>
            </div>
          )}
          <button
            type="button"
            onClick={choose}
            disabled={upload.isPending}
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(event) => {
              event.preventDefault();
              setDragging(false);
              take(event.dataTransfer.files[0]);
            }}
            className={cn(
              "flex w-full flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed px-4 py-8 text-center transition disabled:cursor-wait",
              dragging
                ? "border-t-primary bg-t-primary/5"
                : "border-t-border hover:border-t-primary/60 hover:bg-t-bg",
            )}
          >
            {upload.isPending ? (
              <>
                <Loader2 className="h-6 w-6 animate-spin text-t-primary" aria-hidden />
                <span className="text-sm font-medium text-t-ink">{t("post.uploading")}</span>
              </>
            ) : (
              <>
                <span className="grid size-10 place-items-center rounded-full bg-t-primary/10 text-t-primary">
                  <ImagePlus className="h-5 w-5" aria-hidden />
                </span>
                <span className="text-sm font-medium text-t-ink">
                  <span className="text-t-primary">{t("post.uploadPhoto")}</span>
                  {t("post.orDrag")}
                </span>
                <span className="text-xs text-t-muted">{t("post.photoFormats")}</span>
              </>
            )}
          </button>
        </>
      )}

      {problem && (
        <p role="alert" className="text-sm text-red-600">
          {tx(problem)}
        </p>
      )}

      {!hasPhoto &&
        (showLink || url ? (
          <FormField label={t("post.orPasteLink")}>
            <input
              value={value}
              aria-invalid={invalid}
              onChange={(event) => {
                setBroken(false);
                onChange(event.target.value);
              }}
              placeholder="https://…"
              className={fieldClass}
            />
          </FormField>
        ) : (
          <button
            type="button"
            onClick={() => setShowLink(true)}
            className="text-sm font-medium text-t-primary hover:underline"
          >
            {t("post.pasteLinkInstead")}
          </button>
        ))}
    </div>
  );
}
