import { useEffect, useState, type FocusEvent } from "react";

import type { CarouselApi } from "@/shared/components/ui/carousel";

/**
 * Advances one scroll snap at a time, pausing while the user interacts, when reduced motion
 * is preferred, or when `paused` is set (e.g. from a visible pause button).
 */
export function useCarouselAutoplay(delayMs = 4000, { paused = false } = {}) {
  const [api, setApi] = useState<CarouselApi>();
  const [snapCount, setSnapCount] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(true);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!api) return;
    const update = () => setSnapCount(api.scrollSnapList().length);
    const onPointerDown = () => setDragging(true);
    const onPointerUp = () => setDragging(false);
    update();
    api.on("reInit", update);
    api.on("pointerDown", onPointerDown);
    api.on("pointerUp", onPointerUp);
    return () => {
      api.off("reInit", update);
      api.off("pointerDown", onPointerDown);
      api.off("pointerUp", onPointerUp);
    };
  }, [api]);

  const playing = !paused && !hovered && !focused && !dragging && !reducedMotion;

  useEffect(() => {
    if (!api || !playing || snapCount <= 1) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === "hidden") return;
      if (api.canScrollNext()) api.scrollNext();
      else api.scrollTo(0);
    }, delayMs);
    return () => window.clearInterval(timer);
  }, [api, playing, snapCount, delayMs]);

  return {
    api,
    playing,
    reducedMotion,
    setApi,
    onMouseEnter: () => setHovered(true),
    onMouseLeave: () => setHovered(false),
    onFocusCapture: () => setFocused(true),
    onBlurCapture: (event: FocusEvent<HTMLDivElement>) => {
      if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
    },
  };
}
