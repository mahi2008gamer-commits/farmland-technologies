import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Live Location Hierarchy | Farmland Technologies",
  description:
    "Build a structured agricultural parcel location profile with administrative hierarchy and optional device coordinates."
};

export default function LiveLocationHierarchyLayout({
  children
}: Readonly<{ children: React.ReactNode }>) {
  return children;
}
