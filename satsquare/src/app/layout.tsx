import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { asset } from "@/lib/env";
import "./globals.css";
import "./game.css";
import { ThemeModeScript } from "flowbite-react";
import Providers from "./providers";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Sat Square",
  description: "A live bitcoin quiz with Lightning prizes paid through LNbits.",
  manifest: asset("/manifest.json"),
  icons: { icon: asset("/favicon-32x32.png"), apple: asset("/apple-touch-icon.png") },
};

export const viewport: Viewport = { themeColor: "#301BAF" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600&family=Syne:wght@600;700&display=swap" rel="stylesheet" />
        <ThemeModeScript />
      </head>
      <body className={`survey-main ${inter.className}`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
