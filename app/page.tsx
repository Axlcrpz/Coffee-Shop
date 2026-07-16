import { Navbar } from "@/components/site/Navbar";
import { Footer } from "@/components/site/Footer";
import { Hero } from "@/components/sections/Hero";
import { Experience } from "@/components/sections/Experience";
import { MenuHighlights } from "@/components/sections/MenuHighlights";
import { Loyalty } from "@/components/sections/Loyalty";
import { Reviews } from "@/components/sections/Reviews";
import { Visit } from "@/components/sections/Visit";
import { getSiteContent } from "@/lib/site-content";
import { getApprovedReviews, getReviewStats } from "@/lib/reviews";

// ISR: regenerate at most every 5 min. Admin saves also revalidate "/" instantly.
export const revalidate = 300;

export default async function Home() {
  const [content, reviews, reviewStats] = await Promise.all([
    getSiteContent(),
    getApprovedReviews(),
    getReviewStats(),
  ]);
  const addressLines = content.address
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  return (
    <>
      <Navbar />
      <main>
        <Hero
          eyebrow={content.heroEyebrow}
          title={content.heroTitle}
          subtitle={content.heroSubtitle}
          openToday={content.hours[0]?.time ?? ""}
          location={addressLines.join(" · ")}
        />
        <Experience heading={content.aboutHeading} body={content.aboutBody} />
        <MenuHighlights />
        <Loyalty />
        <Reviews reviews={reviews} average={reviewStats.average} count={reviewStats.count} />
        <Visit
          phone={content.phone}
          email={content.email}
          addressLines={addressLines}
          mapsUrl={content.mapsUrl}
          hours={content.hours}
        />
      </main>
      <Footer phone={content.phone} email={content.email} addressLines={addressLines} />
    </>
  );
}
