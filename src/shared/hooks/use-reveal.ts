import { useEffect, useRef, useState } from "react";

/** Reveals an element once it enters the viewport. Respects reduced motion. */
export function useReveal<T extends HTMLElement = HTMLDivElement>(options?: {
  rootMargin?: string;
  threshold?: number;
  /** Skip observer — animate in on mount (hero / above fold). */
  eager?: boolean;
}) {
  const ref = useRef<T | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setVisible(true);
      return;
    }

    if (options?.eager) {
      // Next frame so CSS transition runs from the initial state.
      const id = requestAnimationFrame(() => setVisible(true));
      return () => cancelAnimationFrame(id);
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      {
        rootMargin: options?.rootMargin ?? "0px 0px -6% 0px",
        threshold: options?.threshold ?? 0.1,
      },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [options?.rootMargin, options?.threshold, options?.eager]);

  return {
    ref,
    visible,
    className: `ank-reveal${visible ? " is-visible" : ""}`,
  };
}
