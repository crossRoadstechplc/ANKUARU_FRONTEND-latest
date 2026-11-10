import { Link } from "@tanstack/react-router";
import { CategoryBadge } from "@/features/marketplace/components/category-icon";
import { CATEGORIES } from "@/features/marketplace/data/commodity-taxonomy";
import { useMarketPosts } from "@/features/marketplace/hooks/use-market-posts";
import { Carousel, CarouselContent, CarouselItem } from "@/shared/components/ui/carousel";
import { discoveryIntent, type MarketplaceMode } from "@/features/marketplace/lib/marketplace-mode";
import type { CategoryId, MarketPost, PostIntent } from "@/features/marketplace/types/commodity";

function listingCountLabel(posts: MarketPost[], categoryId: CategoryId, intent: PostIntent) {
  const count = posts.filter(
    (post) =>
      post.categoryId === categoryId &&
      post.intent === intent &&
      (post.status === "Active" || post.status === "Closing Soon"),
  ).length;
  if (count === 0) return "Browse";
  return `${count} ${count === 1 ? "listing" : "listings"}`;
}

export function HomeCategories({ mode }: { mode: MarketplaceMode }) {
  const intent = discoveryIntent(mode);
  const { posts } = useMarketPosts();

  return (
    <section
      id="categories"
      className="mx-auto max-w-7xl scroll-mt-24 px-4 pb-8 sm:px-6 sm:pb-10"
      aria-label="Browse categories"
    >
      {/* Swipe-only: auto-advancing rows make it hard to find a category. */}
      <Carousel
        opts={{
          align: "start",
          slidesToScroll: 1,
          breakpoints: { "(prefers-reduced-motion: reduce)": { duration: 0 } },
        }}
        aria-label="Commodity categories"
      >
        <CarouselContent className="-ml-4 py-2">
          {CATEGORIES.filter((category) => category.id !== "building-materials").map(
            (category, index) => {
              return (
                <CarouselItem
                  key={category.id}
                  className="basis-[38%] pl-4 sm:basis-[22%] lg:basis-[12.5%]"
                  aria-label={`${index + 1} of ${CATEGORIES.length - 1}`}
                >
                  <Link
                    to="/explore/offers"
                    search={{ category: category.id, intent }}
                    aria-label={`${mode === "buy" ? "Browse sell offers" : "Browse buy requests"}: ${category.name}`}
                    aria-describedby={`category-description-${category.id}`}
                    className="group flex h-full flex-col items-center rounded-xl px-1 py-2 text-center focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-t-primary"
                  >
                    <CategoryBadge
                      id={category.id}
                      className="h-[62px] w-[62px] text-[30px] transition-transform duration-200 group-hover:scale-105 group-active:scale-95 sm:h-[72px] sm:w-[72px] sm:text-[34px]"
                    />
                    <span className="mt-2 text-xs font-bold leading-snug text-t-ink group-hover:text-t-primary group-hover:underline group-focus-visible:underline sm:text-sm">
                      {category.name}
                    </span>
                    <span
                      id={`category-description-${category.id}`}
                      className="mt-1 text-xs leading-relaxed text-t-muted"
                    >
                      {listingCountLabel(posts, category.id, intent)}
                    </span>
                  </Link>
                </CarouselItem>
              );
            },
          )}
        </CarouselContent>
      </Carousel>
    </section>
  );
}
