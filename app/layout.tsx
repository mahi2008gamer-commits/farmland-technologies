import type { Metadata } from "next";
import "./globals.css";

const siteUrl = "https://farmland-technologies.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Farmland Technologies | Land Intelligence",
    template: "%s | Farmland Technologies"
  },
  description: "Land review tools for agricultural finance. Map a selected area, follow official record links and review available Sentinel-2 observations.",
  applicationName: "Farmland Technologies",
  openGraph: {
    type: "website",
    url: siteUrl,
    siteName: "Farmland Technologies",
    title: "Farmland Technologies | Land Intelligence",
    description: "A source-aware workspace for agricultural land review and spatial evidence."
  },
  twitter: {
    card: "summary_large_image",
    title: "Farmland Technologies | Land Intelligence",
    description: "A source-aware workspace for agricultural land review and spatial evidence."
  },
  robots: {
    index: true,
    follow: true
  }
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
