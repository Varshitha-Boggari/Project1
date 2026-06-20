import { createContext, useContext, useState, useEffect, ReactNode } from "react";

interface ThemeContextType {
  isDark: boolean;
  toggleDark: () => void;
  fontSize: "normal" | "large" | "xlarge";
  setFontSize: (size: "normal" | "large" | "xlarge") => void;
  reducedMotion: boolean;
  toggleReducedMotion: () => void;
  highContrast: boolean;
  toggleHighContrast: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [isDark, setIsDark] = useState(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("theme-dark");
      if (saved !== null) return saved === "true";
      // Default to light mode
      return false;
    }
    return false;
  });

  const [fontSize, setFontSize] = useState<"normal" | "large" | "xlarge">(() => {
    if (typeof window !== "undefined") {
      return (localStorage.getItem("font-size") as "normal" | "large" | "xlarge") || "normal";
    }
    return "normal";
  });

  const [reducedMotion, setReducedMotion] = useState(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("reduced-motion");
      if (saved !== null) return saved === "true";
      return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    }
    return false;
  });

  const [highContrast, setHighContrast] = useState(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("high-contrast") === "true";
    }
    return false;
  });

  useEffect(() => {
    const root = document.documentElement;
    
    // Dark mode
    if (isDark) {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    localStorage.setItem("theme-dark", String(isDark));

    // Font size
    root.classList.remove("text-normal", "text-large", "text-xlarge");
    root.classList.add(`text-${fontSize}`);
    localStorage.setItem("font-size", fontSize);

    // Reduced motion
    if (reducedMotion) {
      root.classList.add("reduce-motion");
    } else {
      root.classList.remove("reduce-motion");
    }
    localStorage.setItem("reduced-motion", String(reducedMotion));

    // High contrast
    if (highContrast) {
      root.classList.add("high-contrast");
    } else {
      root.classList.remove("high-contrast");
    }
    localStorage.setItem("high-contrast", String(highContrast));
  }, [isDark, fontSize, reducedMotion, highContrast]);

  const toggleDark = () => setIsDark((prev) => !prev);
  const toggleReducedMotion = () => setReducedMotion((prev) => !prev);
  const toggleHighContrast = () => setHighContrast((prev) => !prev);

  return (
    <ThemeContext.Provider
      value={{
        isDark,
        toggleDark,
        fontSize,
        setFontSize,
        reducedMotion,
        toggleReducedMotion,
        highContrast,
        toggleHighContrast,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
}
