
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Research Pilot | Intelligent Research Workspace",
  description:
    "Discover academic papers, organize research literature and explore knowledge with Research Pilot.",
  applicationName: "Research Pilot",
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
