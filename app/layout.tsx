import type React from "react";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import SplineLoader from "@/components/ui/spline-loader";
import { CityProvider } from "@/context/city-context";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta-sans",
});

export const metadata = {
  title: "MetroMind AI - Multi-City Dual-Mode Fleet Intelligence (DMRC & KMRL)",
  description:
    "Mission-critical AI Operations & Real-time 3D Accessibility Engine for Delhi Metro & Kochi Metro",
  generator: "v0.app",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${plusJakartaSans.variable} font-sans bg-background text-foreground`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem={true}
          disableTransitionOnChange={false}
        >
          <CityProvider>
            <SplineLoader>{children}</SplineLoader>
          </CityProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
