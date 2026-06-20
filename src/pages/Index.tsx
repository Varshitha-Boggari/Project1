import { Layout } from "@/components/layout/Layout";
import { HeroSection } from "@/components/home/HeroSection";
import { CategoriesSection } from "@/components/home/CategoriesSection";
import { PopularProductsSection } from "@/components/home/PopularProductsSection";
import { NearbyFarmersSection } from "@/components/home/NearbyFarmersSection";
import { OffersSection } from "@/components/home/OffersSection";
import { TimeBanner } from "@/components/ui/time-banner";
import { RecentlyViewedSection } from "@/components/home/RecentlyViewedSection";
import { ScrollReveal } from "@/components/ui/motion";

const Index = () => {
  return (
    <Layout>
      <HeroSection />
      
      {/* Time-based banner */}
      <div className="container mx-auto px-4 py-4">
        <ScrollReveal>
          <TimeBanner />
        </ScrollReveal>
      </div>
      
      <CategoriesSection />
      <PopularProductsSection />
      <RecentlyViewedSection />
      <OffersSection />
      <NearbyFarmersSection />
    </Layout>
  );
};

export default Index;
