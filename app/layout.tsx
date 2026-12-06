import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Farmland Technologies | Agricultural Credit Underwriting",
  description:
    "Geospatial evidence assembly and preliminary agricultural land verification workflows for rural credit institutions."
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
