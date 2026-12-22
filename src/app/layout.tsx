import type { Metadata } from "next";
import { Suspense } from "react";
import { Inter, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import { NativeAnchorHistory } from "@/components/shared/native-anchor-history";
import { ThemeProvider } from "@/components/theme/theme-provider";
import "./globals.css";

const display = Space_Grotesk({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const body = Inter({
  variable: "--font-body",
  subsets: ["latin"],
});

const mono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "500", "700"],
});

export const metadata: Metadata = {
  title: "Corentin Lanaud — Développeur full-stack",
  description: "Portfolio de Corentin Lanaud, développeur full-stack.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // next-themes pose la classe du thème sur <html> avant l'hydratation.
    <html
      lang="fr"
      suppressHydrationWarning
      // Défilement fluide (globals.css) suspendu par Next pendant les changements de route.
      data-scroll-behavior="smooth"
      className={`${display.variable} ${body.variable} ${mono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <ThemeProvider>
          {children}
          {/* usePathname : donnée d'URL, à isoler sous Suspense (cacheComponents). */}
          <Suspense fallback={null}>
            <NativeAnchorHistory />
          </Suspense>
        </ThemeProvider>
      </body>
    </html>
  );
}
