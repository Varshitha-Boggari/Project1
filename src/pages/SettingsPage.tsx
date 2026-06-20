import { Layout } from "@/components/layout/Layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { ScrollReveal } from "@/components/ui/motion";
import { useTheme } from "@/contexts/ThemeContext";
import {
  Moon,
  Sun,
  Type,
  Eye,
  Zap,
  ChevronLeft,
} from "lucide-react";
import { Link } from "react-router-dom";

export default function SettingsPage() {
  const { isDark, toggleDark, fontSize, setFontSize, reducedMotion, toggleReducedMotion, highContrast, toggleHighContrast } = useTheme();

  return (
    <Layout>
      <div className="container mx-auto px-4 py-6">
        {/* Header with back button */}
        <ScrollReveal>
          <div className="mb-6">
            <Link to="/profile" className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors mb-4">
              <ChevronLeft className="h-5 w-5" />
              <span>Back to Profile</span>
            </Link>
            <h1 className="text-2xl md:text-3xl font-bold text-foreground">
              Settings
            </h1>
            <p className="text-muted-foreground mt-1">
              Customize your app experience
            </p>
          </div>
        </ScrollReveal>

        {/* Display & Accessibility Settings */}
        <ScrollReveal delay={0.1}>
          <h2 className="text-lg font-semibold text-foreground mb-3 flex items-center gap-2">
            <Eye className="h-5 w-5" />
            Display & Accessibility
          </h2>
          <Card className="mb-6 divide-y divide-border">
            {/* Dark Mode */}
            <div className="p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                {isDark ? (
                  <Moon className="h-5 w-5 text-primary" />
                ) : (
                  <Sun className="h-5 w-5 text-primary" />
                )}
                <div>
                  <h3 className="font-medium text-foreground">Dark Mode</h3>
                  <p className="text-sm text-muted-foreground">
                    {isDark ? "Currently on" : "Currently off"}
                  </p>
                </div>
              </div>
              <Switch checked={isDark} onCheckedChange={toggleDark} />
            </div>

            {/* Font Size */}
            <div className="p-4">
              <div className="flex items-center gap-3 mb-3">
                <Type className="h-5 w-5 text-primary" />
                <div>
                  <h3 className="font-medium text-foreground">Font Size</h3>
                  <p className="text-sm text-muted-foreground">
                    Adjust text size for readability
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                {(["normal", "large", "xlarge"] as const).map((size) => (
                  <Button
                    key={size}
                    variant={fontSize === size ? "default" : "outline"}
                    size="sm"
                    onClick={() => setFontSize(size)}
                    className="flex-1 capitalize"
                  >
                    {size === "normal" ? "A" : size === "large" ? "A+" : "A++"}
                  </Button>
                ))}
              </div>
            </div>

            {/* Reduced Motion */}
            <div className="p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Zap className="h-5 w-5 text-primary" />
                <div>
                  <h3 className="font-medium text-foreground">Reduced Motion</h3>
                  <p className="text-sm text-muted-foreground">
                    Minimize animations
                  </p>
                </div>
              </div>
              <Switch checked={reducedMotion} onCheckedChange={toggleReducedMotion} />
            </div>

            {/* High Contrast */}
            <div className="p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Eye className="h-5 w-5 text-primary" />
                <div>
                  <h3 className="font-medium text-foreground">High Contrast</h3>
                  <p className="text-sm text-muted-foreground">
                    Enhanced color contrast
                  </p>
                </div>
              </div>
              <Switch checked={highContrast} onCheckedChange={toggleHighContrast} />
            </div>
          </Card>
        </ScrollReveal>

        {/* App Info */}
        <div className="mt-8 text-center">
          <p className="text-sm text-muted-foreground">Farm2Home v1.0.0</p>
          <p className="text-xs text-muted-foreground mt-1">
            © 2026 Farm2Home. All rights reserved.
          </p>
        </div>
      </div>
    </Layout>
  );
}
