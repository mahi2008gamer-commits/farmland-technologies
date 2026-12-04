 
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Farmland Technologies | Land Intelligence",
  description:
    "Agricultural land intelligence and underwriting dossier prototype."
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
