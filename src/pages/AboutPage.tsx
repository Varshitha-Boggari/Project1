import { motion } from "framer-motion";
import { Layout } from "@/components/layout/Layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ScrollReveal, StaggerContainer, StaggerItem } from "@/components/ui/motion";
import { Sprout, ShieldCheck, Truck, Heart, Award, TrendingUp, Users, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

export default function AboutPage() {
  return (
    <Layout>
      <div className="min-h-screen bg-gradient-to-br from-emerald-50/40 via-background to-amber-50/30 dark:from-emerald-950/10 dark:to-amber-950/5 py-12 px-4 md:px-8">
        <div className="max-w-5xl mx-auto space-y-16">
          
          {/* Hero Section */}
          <ScrollReveal>
            <div className="text-center space-y-4">
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.5 }}
                className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-100 dark:bg-emerald-900/30 text-emerald-800 dark:text-emerald-300 text-xs font-semibold"
              >
                <Sprout className="h-3.5 w-3.5" /> Direct Farm to Home Connections
              </motion.div>
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold text-foreground tracking-tight leading-tight">
                Connecting <span className="bg-gradient-to-r from-emerald-600 to-green-500 bg-clip-text text-transparent">Farms to Homes</span>, Directly.
              </h1>
              <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto font-normal">
                Farm2Home is an open marketplace dedicated to eliminating middlemen, ensuring fair earnings for local farmers, and delivering 100% fresh, organic produce to your doorstep.
              </p>
            </div>
          </ScrollReveal>

          {/* Core Values / Mission Cards */}
          <StaggerContainer className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <StaggerItem>
              <Card className="p-6 h-full flex flex-col justify-between hover:shadow-elevated transition-shadow duration-300 border border-emerald-100 dark:border-emerald-900/20 bg-card/80 backdrop-blur-sm">
                <div className="space-y-4">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                    <Award className="h-6 w-6" />
                  </div>
                  <h3 className="text-xl font-bold text-foreground">100% Fair Trade</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    By removing the chain of brokers, we channel all profits directly back to the farmers. We believe that hard work deserves its full reward.
                  </p>
                </div>
              </Card>
            </StaggerItem>

            <StaggerItem>
              <Card className="p-6 h-full flex flex-col justify-between hover:shadow-elevated transition-shadow duration-300 border border-emerald-100 dark:border-emerald-900/20 bg-card/80 backdrop-blur-sm">
                <div className="space-y-4">
                  <div className="w-12 h-12 rounded-2xl bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center text-amber-600 dark:text-amber-400">
                    <Sprout className="h-6 w-6" />
                  </div>
                  <h3 className="text-xl font-bold text-foreground">Fresh &amp; Organic Sourcing</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    Enjoy organic vegetables, pesticide-free fruits, and pure dairy products. Our farmers pick crops at dawn so they arrive at your home fresh.
                  </p>
                </div>
              </Card>
            </StaggerItem>

            <StaggerItem>
              <Card className="p-6 h-full flex flex-col justify-between hover:shadow-elevated transition-shadow duration-300 border border-emerald-100 dark:border-emerald-900/20 bg-card/80 backdrop-blur-sm">
                <div className="space-y-4">
                  <div className="w-12 h-12 rounded-2xl bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center text-blue-600 dark:text-blue-400">
                    <ShieldCheck className="h-6 w-6" />
                  </div>
                  <h3 className="text-xl font-bold text-foreground">Verified KYC Audits</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    Every farmer on our platform undergoes rigorous identity verification and farm quality checks. You can buy with absolute peace of mind.
                  </p>
                </div>
              </Card>
            </StaggerItem>
          </StaggerContainer>

          {/* How It Works Roadmaps */}
          <ScrollReveal>
            <div className="bg-card/50 backdrop-blur-md rounded-3xl p-8 border border-border space-y-12">
              <div className="text-center space-y-2">
                <h2 className="text-2xl md:text-3xl font-bold text-foreground">How the Platform Works</h2>
                <p className="text-sm text-muted-foreground">Connecting two ends of the ecosystem together seamlessly.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-12 divider-x divider-border">
                {/* For Customers */}
                <div className="space-y-6">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-emerald-500 text-white flex items-center justify-center font-bold text-sm">
                      1
                    </div>
                    <h3 className="text-lg font-bold text-foreground">For Customers</h3>
                  </div>
                  
                  <ul className="space-y-4 relative pl-4 border-l-2 border-emerald-500/20">
                    <li className="space-y-1">
                      <h4 className="font-semibold text-sm text-foreground">1. Browse &amp; Locate</h4>
                      <p className="text-xs text-muted-foreground">Search for organic items or locate verified farmers near you using our map.</p>
                    </li>
                    <li className="space-y-1">
                      <h4 className="font-semibold text-sm text-foreground">2. Place Secure Orders</h4>
                      <p className="text-xs text-muted-foreground">Login safely with email OTP (no passwords required) and checkout seamlessly.</p>
                    </li>
                    <li className="space-y-1">
                      <h4 className="font-semibold text-sm text-foreground">3. Farm Fresh Delivery</h4>
                      <p className="text-xs text-muted-foreground">Track order statuses in real-time as farmers harvest and ship directly.</p>
                    </li>
                  </ul>
                </div>

                {/* For Farmers */}
                <div className="space-y-6">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-amber-500 text-white flex items-center justify-center font-bold text-sm">
                      2
                    </div>
                    <h3 className="text-lg font-bold text-foreground">For Farmers</h3>
                  </div>
                  
                  <ul className="space-y-4 relative pl-4 border-l-2 border-amber-500/20">
                    <li className="space-y-1">
                      <h4 className="font-semibold text-sm text-foreground">1. Onboarding &amp; KYC Verification</h4>
                      <p className="text-xs text-muted-foreground">Register your farm, enter credentials, and upload PAN/Aadhaar details for review.</p>
                    </li>
                    <li className="space-y-1">
                      <h4 className="font-semibold text-sm text-foreground">2. Catalog Management</h4>
                      <p className="text-xs text-muted-foreground">Add products, set pricing, list stock, and upload beautiful pictures to Cloudinary.</p>
                    </li>
                    <li className="space-y-1">
                      <h4 className="font-semibold text-sm text-foreground">3. Fulfillment &amp; Metrics</h4>
                      <p className="text-xs text-muted-foreground">Fulfill orders (confirmed → packed → shipped), and check sales analytics on your dashboard.</p>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </ScrollReveal>

          {/* Quick Statistics Section */}
          <StaggerContainer className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
            <StaggerItem>
              <div className="p-4 bg-emerald-500/5 dark:bg-emerald-500/10 rounded-2xl border border-emerald-500/10">
                <div className="text-2xl md:text-3xl font-extrabold text-emerald-600 dark:text-emerald-400">100%</div>
                <div className="text-xs text-muted-foreground mt-1">Direct Profit to Farmers</div>
              </div>
            </StaggerItem>
            <StaggerItem>
              <div className="p-4 bg-emerald-500/5 dark:bg-emerald-500/10 rounded-2xl border border-emerald-500/10">
                <div className="text-2xl md:text-3xl font-extrabold text-emerald-600 dark:text-emerald-400">KYC</div>
                <div className="text-xs text-muted-foreground mt-1">Verified Farm Audits</div>
              </div>
            </StaggerItem>
            <StaggerItem>
              <div className="p-4 bg-emerald-500/5 dark:bg-emerald-500/10 rounded-2xl border border-emerald-500/10">
                <div className="text-2xl md:text-3xl font-extrabold text-emerald-600 dark:text-emerald-400">OTP</div>
                <div className="text-xs text-muted-foreground mt-1">Secure Passwordless Login</div>
              </div>
            </StaggerItem>
            <StaggerItem>
              <div className="p-4 bg-emerald-500/5 dark:bg-emerald-500/10 rounded-2xl border border-emerald-500/10">
                <div className="text-2xl md:text-3xl font-extrabold text-emerald-600 dark:text-emerald-400">Real-Time</div>
                <div className="text-xs text-muted-foreground mt-1">Order Status Tracking</div>
              </div>
            </StaggerItem>
          </StaggerContainer>

          {/* Call to Action */}
          <ScrollReveal>
            <div className="text-center space-y-6 max-w-xl mx-auto pt-8 border-t border-border">
              <h2 className="text-2xl md:text-3xl font-bold text-foreground">Ready to taste absolute freshness?</h2>
              <p className="text-sm text-muted-foreground">
                Browse our selection of farm-fresh organic vegetables, juicy fruits, pure dairy, and hearty grains sourced directly from local verified farmers.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Button size="lg" className="gap-2" asChild>
                  <Link to="/products">
                    Shop Products <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <Button variant="outline" size="lg" className="gap-2" asChild>
                  <Link to="/auth">
                    Join as a Farmer <Users className="h-4 w-4" />
                  </Link>
                </Button>
              </div>
            </div>
          </ScrollReveal>

        </div>
      </div>
    </Layout>
  );
}
