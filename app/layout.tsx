import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Farmland Technologies | Land Intelligence",
  description: "Source-first land intelligence and agricultural finance workflows for institutional teams.",
  applicationName: "Farmland Technologies"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
