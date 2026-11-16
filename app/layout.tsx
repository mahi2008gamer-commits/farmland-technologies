import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Farmland Technologies | Agricultural Land Intelligence",
  description: "A clearer view of agricultural land. Explore parcel context, satellite insights and decision-ready reporting with Farmland Technologies.",
  applicationName: "Farmland Technologies"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
