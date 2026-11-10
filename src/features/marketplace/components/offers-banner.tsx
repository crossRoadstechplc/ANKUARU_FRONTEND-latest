import { useEffect, useState } from "react";

import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  type CarouselApi,
} from "@/shared/components/ui/carousel";
import { cn } from "@/shared/lib/utils";

const slides = [
  {
    id: "marketplace",
    label: "The commodity marketplace",
    title: "Trade agricultural commodities with trusted partners",
    description:
      "Discover buyers and sellers. Source or sell coffee and other commodities across Ethiopia.",
    image: "/hero/commodity-market.png",
  },
  {
    id: "sourcing",
    label: "For buyers",
    title: "Find the supply that fits your business",
    description:
      "Explore sell offers by commodity, origin, and grade. Compare the details that matter to your next purchase.",
    image: "/hero/buyer.jpg",
  },
  {
    id: "selling",
    label: "For sellers",
    title: "Discover demand for what you grow",
    description:
      "Browse buy requests and understand what buyers need, from product specifications to quantities and delivery.",
    image: "/hero/seller.jpg",
  },
];

export function OffersBanner() {
  const [api, setApi] = useState<CarouselApi>();
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    if (!api) return;
    const update = () => setCurrent(api.selectedScrollSnap());
    update();
    api.on("select", update);
    api.on("reInit", update);
    return () => {
      api.off("select", update);
      api.off("reInit", update);
    };
  }, [api]);

  return (
    <Carousel
      setApi={setApi}
      opts={{
        loop: true,
        align: "start",
        breakpoints: { "(prefers-reduced-motion: reduce)": { duration: 0 } },
      }}
      aria-label="Marketplace banner"
      className="relative overflow-hidden"
    >
      <CarouselContent className="ml-0 touch-pan-y">
        {slides.map((slide, index) => (
          <CarouselItem
            key={slide.id}
            id={`marketplace-banner-${slide.id}`}
            aria-label={`${index + 1} of ${slides.length}`}
            aria-hidden={current !== index}
            inert={current !== index}
            className="relative isolate flex pl-0"
          >
            <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden>
              <img
                src={slide.image}
                alt=""
                draggable={false}
                loading={index === 0 ? "eager" : "lazy"}
                fetchPriority={index === 0 ? "high" : "auto"}
                className="h-full w-full object-cover object-right"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-t-bg via-t-bg/90 to-t-bg/30" />
              <div className="absolute inset-0 bg-gradient-to-t from-t-bg via-transparent to-transparent" />
            </div>
            <div className="mx-auto flex min-h-[340px] w-full max-w-[1600px] flex-col justify-center px-4 pb-20 pt-7 sm:min-h-[300px] sm:px-6 sm:pt-8 lg:px-10">
              <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.16em] text-t-primary">
                {slide.label}
              </p>
              <h2 className="max-w-[620px] font-display text-3xl font-bold leading-[1.12] tracking-tight text-t-ink sm:text-4xl">
                {slide.title}
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-t-muted sm:text-base">
                {slide.description}
              </p>
            </div>
          </CarouselItem>
        ))}
      </CarouselContent>
      <div className="pointer-events-none absolute inset-x-0 bottom-3 mx-auto flex max-w-[1600px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
        <div
          className="pointer-events-auto flex gap-1"
          role="group"
          aria-label="Choose marketplace banner"
        >
          {slides.map((slide, index) => (
            <button
              key={slide.id}
              type="button"
              aria-label={`Show banner ${index + 1}: ${slide.label}`}
              aria-controls={`marketplace-banner-${slide.id}`}
              aria-current={current === index ? "true" : undefined}
              onClick={() => api?.scrollTo(index)}
              className="grid h-11 min-w-11 place-items-center rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-t-primary"
            >
              <span
                aria-hidden
                className={cn(
                  "h-1.5 rounded-full transition-all motion-reduce:transition-none",
                  current === index ? "w-8 bg-t-primary" : "w-2 bg-t-muted/40",
                )}
              />
            </button>
          ))}
        </div>
        <div className="pointer-events-auto flex items-center gap-2">
          <p
            className="mr-2 text-xs tabular-nums text-t-muted"
            aria-live="polite"
            aria-atomic="true"
          >
            <span className="sr-only">Banner </span>
            {current + 1} / {slides.length}
          </p>
          <CarouselPrevious
            aria-label="Previous marketplace banner"
            className="static h-11 w-11 translate-y-0 border-t-border bg-t-surface/90 text-t-ink hover:bg-t-surface hover:text-t-primary"
          />
          <CarouselNext
            aria-label="Next marketplace banner"
            className="static h-11 w-11 translate-y-0 border-t-border bg-t-surface/90 text-t-ink hover:bg-t-surface hover:text-t-primary"
          />
        </div>
      </div>
    </Carousel>
  );
}
