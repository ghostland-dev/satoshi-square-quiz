import type { Metadata, Viewport } from "next";
import { Outfit, Syne } from "next/font/google";
import { asset } from "@/lib/env";
import "./globals.css";
import "./game.css";
import "./admin.css";
import Providers from "./providers";

const body = Outfit({ subsets: ["latin"], variable: "--font-body" });
const title = Syne({ subsets: ["latin"], variable: "--font-title" });

export const metadata: Metadata = {
  title: "Sat Square",
  description: "A live bitcoin quiz with Lightning prizes paid through LNbits.",
  manifest: asset("/manifest.json"),
  icons: { icon: asset("/favicon-32x32.png"), apple: asset("/apple-touch-icon.png") },
};

export const viewport: Viewport = { themeColor: "#1d1263" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${body.variable} ${title.variable}`}>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
