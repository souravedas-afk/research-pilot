
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Research Pilot | AI Research Workspace",
  description:
    "Discover academic papers, understand research with AI, explore citations and manage your research projects.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
