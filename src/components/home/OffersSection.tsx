import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowRight, Leaf, Truck, Shield, Heart } from "lucide-react";
import { Link } from "react-router-dom";

export function OffersSection() {
  return (
    <section className="py-6 md:py-12">
      <div className="container mx-auto px-4">
        {/* Partner Offers Card */}
        <Card variant="offer" className="p-5 md:p-8">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="flex-1">
              <h3 className="text-xl md:text-2xl font-bold text-primary-foreground">
                Partner Offers
              </h3>
              <p className="text-primary-foreground/90 mt-2 text-sm md:text-base max-w-lg">
                Discover exclusive deals from our partners for a healthy and
                sustainable lifestyle. Get up to 40% off on your first order!
              </p>
              <Link to="/products">
                <Button
                  variant="secondary"
                  className="mt-4 bg-card text-primary hover:bg-card/90"
                >
                  Explore Now
                  <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
              </Link>
            </div>
            <div className="hidden md:flex items-center gap-4">
              <div className="w-24 h-24 rounded-full bg-primary-foreground/10 flex items-center justify-center">
                <span className="text-4xl font-bold text-primary-foreground">40%</span>
              </div>
            </div>
          </div>
        </Card>

        {/* Value Propositions */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6 md:mt-8">
          {[
            {
              icon: Leaf,
              title: "100% Organic",
              desc: "Fresh from local farms",
            },
            {
              icon: Truck,
              title: "Same Day Delivery",
              desc: "Get it fresh, fast",
            },
            {
              icon: Shield,
              title: "Quality Guaranteed",
              desc: "Satisfaction promised",
            },
            {
              icon: Heart,
              title: "Support Farmers",
              desc: "Direct farm-to-table",
            },
          ].map((item) => (
            <Card key={item.title} className="p-4 text-center">
              <div className="w-12 h-12 mx-auto rounded-xl bg-primary/10 flex items-center justify-center mb-3">
                <item.icon className="h-6 w-6 text-primary" />
              </div>
              <h4 className="font-semibold text-sm text-foreground">
                {item.title}
              </h4>
              <p className="text-xs text-muted-foreground mt-1">{item.desc}</p>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
