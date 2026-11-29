import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";

import { QueryProvider, ThemeProvider, Toaster } from "@/providers";
import { OverlayScrollbars } from "@/shared/components/OverlayScrollbars";
import { SURFACE_COLORS_BOOT_SCRIPT } from "@/shared/lib/surfaceColors";

import "./globals.css";

// next/font downloads and self-hosts the files at build time — no runtime
// request to a font CDN, so no external origin is needed in the CSP.
const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Automation Agent",
    template: "%s | Automation Agent",
  },
  description: "Multi-model chat, knowledge bases and automation workflows.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // suppressHydrationWarning: next-themes sets the .dark class on <html> at
    // runtime, so the server and client markup legitimately differ here.
    // It also covers the --user-* colors the boot script below sets on <html>.
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Paints the signed-in user's cached page/card colors before React
            loads (src/shared/lib/surfaceColors.ts), so there is no flash. */}
        <script dangerouslySetInnerHTML={{ __html: SURFACE_COLORS_BOOT_SCRIPT }} />
      </head>
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <QueryProvider>
            {children}
            <Toaster />
            {/* Thin overlay scrollbars app-wide (src/styles/scrollbars.css). */}
            <OverlayScrollbars />
          </QueryProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
