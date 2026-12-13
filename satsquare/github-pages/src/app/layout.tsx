import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Sat Square",
  description: "Live quiz rooms, Lightning rewards, and a solo practice round.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600&family=Syne:wght@600;700&display=swap"
          rel="stylesheet"
        />
        <meta name="theme-color" content="#301BAF" />
      </head>
      <body className="survey-main">{children}</body>
    </html>
  );
}
