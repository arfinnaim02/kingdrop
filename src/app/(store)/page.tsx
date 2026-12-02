import Link from "next/link";
import { HomeReviewRail } from "@/components/reviews/home-review-rail";
import { serializePublicReview } from "@/lib/reviews";
import { HomeProductRail } from "@/components/home/home-product-rail";
import { Section } from "@/components/home/section";
import { getProducts } from "@/lib/catalog";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

/**
 * Only the hero image is sourced from the active Homepage Builder banner.
 * Product rails are independently controlled by each ACTIVE product's
 * New Arrival / Trending flags in Admin > Products.
 * Other homepage campaign banners remain hidden.
 */
export default async function Home() {
  const [hero, newArrivals, trending, reviews] = await Promise.all([
    db.homepageSection.findFirst({
      where: { type: "HERO", enabled: true },
      orderBy: { sortOrder: "asc" },
      include: {
        slides: {
          where: { enabled: true },
          orderBy: { sortOrder: "asc" },
        },
      },
    }),
    getProducts({ newArrival: true, take: 12 }),
    getProducts({ trending: true, take: 12 }),
    db.review.findMany({
      where: { approved: true, status: "APPROVED", featured: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
      take: 12,
      include: {
        product: { select: { name: true, slug: true } },
        images: { orderBy: { sortOrder: "asc" }, select: { id: true, url: true } },
      },
    }).catch(() => []),
  ]);

  const activeSlide = hero?.slides.find(
    (slide) => slide.image.trim().length > 0,
  );
  const image = activeSlide?.image || hero?.image;
  const mobileImage =
    activeSlide?.mobileImage || hero?.mobileImage || image;

  return (
    <div className="home-page kingdropp-home">
      {image ? (
        <section className="kingdropp-hero-banner" aria-label="KINGDROPP homepage banner">
          <picture>
            <source media="(max-width: 700px)" srcSet={mobileImage || image} />
            <img
              src={image}
              alt="KINGDROPP homepage banner"
              className="kingdropp-hero-image"
              decoding="async"
              fetchPriority="high"
            />
          </picture>
        </section>
      ) : null}

      {newArrivals.length > 0 ? (
        <Section
          title="New Arrivals"
          eyebrow="Just Landed"
          action={<Link href="/shop?sort=newest">Shop All</Link>}
        >
          <HomeProductRail
            products={newArrivals}
            direction="right-to-left"
            label="New Arrivals"
          />
        </Section>
      ) : null}

      {trending.length > 0 ? (
        <Section
          title="Trending Now"
          eyebrow="Most Wanted"
          action={<Link href="/shop?sort=featured">Shop All</Link>}
        >
          <HomeProductRail
            products={trending}
            direction="left-to-right"
            label="Trending Now"
          />
        </Section>
      ) : null}

      <section className="home-reviews-section" aria-label="Customer reviews">
        <div className="container">
          <div className="home-reviews-heading">
            <div><span className="eyebrow">Customer Stories</span><h2 className="section-title">Loved by Our Customers</h2></div>
            <Link href="/reviews" className="home-view-all">{reviews.length ? "Read All Reviews" : "Write a Review"}</Link>
          </div>
          {reviews.length ? (
            <HomeReviewRail reviews={reviews.map(serializePublicReview)} />
          ) : (
            <div className="home-reviews-empty"><strong>Your experience matters.</strong><p>Be the first to share a KINGDROPP customer story.</p></div>
          )}
        </div>
      </section>
    </div>
  );
}
