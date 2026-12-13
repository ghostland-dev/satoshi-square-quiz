import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { ThemeModeScript } from "flowbite-react";
import Providers from "./providers";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "SATSQUARE App",
  description: "A quiz square for bitcoin, Lightning, and a game pot.",
};

export default function RootLayout({
  children,
  pageProps,
}: {
  children: React.ReactNode;
  pageProps: any;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600&family=Syne:wght@600;700&display=swap" rel="stylesheet" />
        <link rel="icon" href="/favicon.ico" />
        <link rel="shortcut icon" href="/favicon.ico"></link>
        <link rel="manifest" href="/manifest.json" />
        <link rel="apple-touch-icon" sizes="16x16." href="/apple-touch-icon.png" />
        <link rel="apple-touch-icon" sizes="512x512" href="/icon-512x512.png" />
        <meta name="theme-color" content="#000000" />
        <meta name="description" content="A quiz square for bitcoin, Lightning, and a game pot." />
        <title>Sat Square App</title>
      </head>
      <body className={`survey-main ${inter.className}`}>
        <Providers session={pageProps?.session}>
          <ThemeModeScript />
          {children}
        </Providers>
      </body>
    </html>
  );
}
