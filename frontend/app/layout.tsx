import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AuthProvider } from "@/lib/auth-context";
import "./globals.css";

export const metadata: Metadata = {
  title: "SplitWise Pro — Settle Up Smarter",
  description: "Split group expenses fairly and settle debts with the fewest possible payments.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-ink">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
