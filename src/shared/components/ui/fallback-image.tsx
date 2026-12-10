import { useState, type ImgHTMLAttributes } from "react";

/**
 * An <img> that shows `fallback` when `src` is missing or fails to load (and
 * renders nothing if the fallback fails too). `fallbackAlt` labels the fallback,
 * which is decorative by default. Loads lazily unless told otherwise: pass
 * loading="eager" for an image at the top of the page.
 */
export function FallbackImage({
  src,
  fallback,
  alt,
  fallbackAlt = "",
  loading = "lazy",
  decoding = "async",
  ...props
}: Omit<ImgHTMLAttributes<HTMLImageElement>, "src" | "onError"> & {
  src: string | null | undefined;
  fallback: string;
  alt: string;
  fallbackAlt?: string;
}) {
  const [failed, setFailed] = useState<string[]>([]);
  const own = src && !failed.includes(src) ? src : undefined;
  const current = own ?? (failed.includes(fallback) ? undefined : fallback);
  if (!current) return null;
  return (
    <img
      key={current}
      {...props}
      loading={loading}
      decoding={decoding}
      src={current}
      alt={own ? alt : fallbackAlt}
      ref={(element) => {
        // An image that failed before hydration never fires onError.
        if (element?.complete && element.naturalWidth === 0) {
          setFailed((list) => (list.includes(current) ? list : [...list, current]));
        }
      }}
      onError={() => setFailed((list) => (list.includes(current) ? list : [...list, current]))}
    />
  );
}
