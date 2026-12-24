import { useMutation } from "@tanstack/react-query";
import { ImageOff, ImagePlus, LoaderCircle, Trash2 } from "lucide-react";
import { useRef, useState } from "react";

import { Field, inputClass } from "@/features/admin/components/demo-ui";
import { btnGhost } from "@/features/admin/components/page/buttons";
import { uploadListingImage } from "@/features/marketplace/api/marketplace.api";
import { resizeImage } from "@/features/marketplace/lib/resize-image";

/**
 * An item's photo for the public cards: upload one (resized in the browser,
 * stored by the listing photo upload) or paste a link. Empty means the
 * group's icon is shown instead.
 */
export function ItemPhotoField({
  value,
  onChange,
}: {
  value: string;
  onChange: (url: string) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [broken, setBroken] = useState(false);
  const upload = useMutation({
    mutationFn: async (file: File) => uploadListingImage(await resizeImage(file)),
    onSuccess: (url) => {
      setBroken(false);
      onChange(url);
    },
  });

  return (
    <Field
      label="Photo (optional)"
      hint="A clear photo of the product on a plain background. Without one, the group's icon shows."
    >
      {(fieldId, hint) => (
        <div className="flex items-start gap-3">
          <span className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-xl border border-t-border bg-t-bg">
            {value && !broken ? (
              <img
                src={value}
                alt=""
                className="h-full w-full object-contain"
                onError={() => setBroken(true)}
              />
            ) : (
              <ImageOff className="h-5 w-5 text-t-muted" aria-hidden />
            )}
          </span>
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap gap-1">
              <input
                ref={input}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                tabIndex={-1}
                aria-hidden
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = "";
                  if (file) upload.mutate(file);
                }}
              />
              <button
                type="button"
                onClick={() => input.current?.click()}
                disabled={upload.isPending}
                className={btnGhost}
              >
                {upload.isPending ? (
                  <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden />
                ) : (
                  <ImagePlus className="h-4 w-4" aria-hidden />
                )}
                {upload.isPending ? "Uploading…" : "Upload photo"}
              </button>
              {value && (
                <button type="button" onClick={() => onChange("")} className={btnGhost}>
                  <Trash2 className="h-4 w-4" aria-hidden /> Remove
                </button>
              )}
            </div>
            <input
              id={fieldId}
              type="url"
              aria-describedby={hint}
              maxLength={500}
              placeholder="or paste an image link (https://…)"
              value={value}
              onChange={(event) => {
                setBroken(false);
                onChange(event.target.value);
              }}
              className={inputClass}
            />
            {upload.isError && (
              <p role="alert" className="text-xs font-medium text-red-700">
                {upload.error.message}
              </p>
            )}
            {broken && value && (
              <p className="text-xs font-medium text-amber-800">
                This link does not open as an image.
              </p>
            )}
          </div>
        </div>
      )}
    </Field>
  );
}
