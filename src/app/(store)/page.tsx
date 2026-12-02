import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

/**
 * The storefront homepage is intentionally banner-only.
 * Only an enabled HERO section and its admin-managed images are shown.
 * Sports, Polo, campaigns, and automatic product rails are not rendered here.
 * Other shop pages and their product visibility remain unchanged.
 */
export default async function Home() {
  const hero = await db.homepageSection.findFirst({
    where: { type: "HERO", enabled: true },
    orderBy: { sortOrder: "asc" },
    include: {
      slides: {
        where: { enabled: true },
        orderBy: { sortOrder: "asc" },
      },
    },
  });

  if (!hero) {
    return null;
  }

  // Use the first enabled hero image selected in the Homepage Builder.
  // Section-level images remain supported when no hero slide is configured.
  const slide = hero.slides.find((item) => item.image.trim().length > 0);
  const image = slide?.image || hero.image;
  const mobileImage = slide?.mobileImage || hero.mobileImage || image;

  if (!image) {
    return null;
  }

  return (
    <div className="home-page kingdropp-home">
      <section aria-label="KINGDROPP homepage banner">
        <picture>
          <source media="(max-width: 700px)" srcSet={mobileImage || image} />
          <img
            src={image}
            alt="KINGDROPP homepage banner"
            className="block h-auto w-full"
            decoding="async"
            fetchPriority="high"
          />
        </picture>
      </section>
    </div>
  );
}
