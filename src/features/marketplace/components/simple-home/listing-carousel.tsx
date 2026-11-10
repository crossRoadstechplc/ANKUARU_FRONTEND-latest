import { ListingPhotoCard } from "@/features/marketplace/components/simple-home/listing-photo-card";
import type { MarketPost } from "@/features/marketplace/types/commodity";
import { Carousel, CarouselContent, CarouselItem } from "@/shared/components/ui/carousel";

/**
 * Listings in a sideways carousel of full-size cards: three in view on wide screens,
 * with part of the next card peeking in so it's clear there is more to swipe or drag to.
 */
export function ListingCarousel({
  posts,
  showPrices,
  savedIds,
  onToggleSave,
}: {
  posts: MarketPost[];
  showPrices: boolean;
  savedIds: string[];
  onToggleSave: (id: string) => void;
}) {
  return (
    <Carousel
      opts={{ align: "start", containScroll: "trimSnaps", dragFree: true }}
      aria-label="Listings"
      // Sideways swipes belong to the carousel; vertical ones still scroll the page.
      className="cursor-grab touch-pan-y active:cursor-grabbing"
    >
      <CarouselContent className="-ml-5 py-2">
        {posts.map((post) => (
          <CarouselItem
            key={post.id}
            className="basis-[85%] pl-5 sm:basis-[60%] md:basis-[46%] lg:basis-[31.5%]"
          >
            <ListingPhotoCard
              post={post}
              showPrices={showPrices}
              saved={savedIds.includes(post.id)}
              onToggleSave={onToggleSave}
            />
          </CarouselItem>
        ))}
      </CarouselContent>
    </Carousel>
  );
}
