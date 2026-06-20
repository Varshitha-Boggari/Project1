import heroImage from "@/assets/hero-farm.jpg";
import { Button } from "@/components/ui/button";
import { Search } from "lucide-react";
import { Link } from "react-router-dom";

export function HeroSection() {
  return (
    <section className="relative overflow-hidden">
      {/* Mobile Hero */}
      <div className="md:hidden">
        {/* Hero Image */}
        <div className="relative h-48 overflow-hidden">
          <img
            src={heroImage}
            alt="Fresh farm produce"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-foreground/60 to-transparent" />
          <div className="absolute bottom-4 left-4 right-4">
            <h1 className="text-2xl font-bold text-card mb-1">
              Farm Fresh to Your Door
            </h1>
            <p className="text-card/90 text-sm">
              Local produce, delivered with care
            </p>
          </div>
        </div>

        {/* Search Bar */}
        <div className="px-4 -mt-5 relative z-10">
          <div className="flex items-center gap-3 bg-card rounded-2xl shadow-card px-4 py-3">
            <Search className="h-5 w-5 text-muted-foreground" />
            <input
              type="text"
              placeholder="I'm looking for..."
              className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
          </div>
        </div>
      </div>

      {/* Desktop Hero */}
      <div className="hidden md:block relative">
        <div className="relative h-[500px] overflow-hidden">
          <img
            src={heroImage}
            alt="Fresh farm produce"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-foreground/70 via-foreground/40 to-transparent" />
          <div className="absolute inset-0 flex items-center">
            <div className="container mx-auto px-4">
              <div className="max-w-xl">
                <h1 className="text-5xl font-bold text-card mb-4 leading-tight">
                  Fresh From Farm
                  <br />
                  <span className="text-accent">To Your Home</span>
                </h1>
                <p className="text-lg text-card/90 mb-8">
                  Connect directly with local farmers. Get the freshest organic
                  produce delivered to your doorstep. No middlemen, just pure
                  farm goodness.
                </p>
                <div className="flex items-center gap-4">
                  <Link to="/products">
                    <Button variant="hero" size="xl">
                      Explore Fresh Produce
                    </Button>
                  </Link>
                  <Link to="/farmers">
                    <Button
                      variant="outline"
                      size="xl"
                      className="bg-card/10 border-card text-card hover:bg-card hover:text-foreground"
                    >
                      Meet Our Farmers
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Desktop Search */}
        <div className="container mx-auto px-4 -mt-8 relative z-10">
          <div className="max-w-2xl mx-auto">
            <div className="flex items-center gap-4 bg-card rounded-2xl shadow-elevated px-6 py-4">
              <Search className="h-6 w-6 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search for vegetables, fruits, dairy..."
                className="flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
              />
              <Button variant="default">Search</Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
