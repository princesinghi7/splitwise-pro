import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SplitWise Pro — Settle Up Smarter",
  description: "Minimum-transaction debt settlement for group expenses.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-ink">{children}</body>
    </html>
  );
}
