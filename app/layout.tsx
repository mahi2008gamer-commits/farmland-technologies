import type { Metadata } from "next";
import "./globals.css";

const siteUrl = "https://farmland-technologies.vercel.app";
const siteName = "Farmland Technologies";

const websiteStructuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${siteUrl}/#website`,
      name: siteName,
      url: `${siteUrl}/`
    },
    {
      "@type": "Organization",
      "@id": `${siteUrl}/#organization`,
      name: siteName,
      url: `${siteUrl}/`,
      description:
        "Agricultural land intelligence, parcel mapping and geospatial assessment workflows.",
      areaServed: {
        "@type": "AdministrativeArea",
        name: "Andhra Pradesh, India"
      }
    }
  ]
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Farmland Technologies | Agricultural Land Intelligence",
    template: "%s | Farmland Technologies"
  },
  description:
    "Farmland Technologies provides agricultural land intelligence, parcel mapping and geospatial assessment workflows for banks and agricultural businesses in Andhra Pradesh.",
  applicationName: siteName,
  alternates: {
    canonical: "/"
  },
  openGraph: {
    type: "website",
    url: siteUrl,
    siteName,
    title: "Farmland Technologies | Agricultural Land Intelligence",
    description:
      "Agricultural land intelligence, parcel mapping and geospatial assessment workflows for Andhra Pradesh.",
    locale: "en_IN"
  },
  twitter: {
    card: "summary",
    title: "Farmland Technologies | Agricultural Land Intelligence",
    description:
      "Agricultural land intelligence, parcel mapping and geospatial assessment workflows for Andhra Pradesh."
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1
    }
  }
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(websiteStructuredData).replace(/</g, "\\u003c")
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
