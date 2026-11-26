import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";

export const metadata: Metadata = {
  title: "FintechCore — Enterprise Double-Entry Ledger & Payment Engine",
  description:
    "Institutional-grade Double-Entry Ledger, Multi-Currency Wallets, FX Swap, Virtual Cards, Payouts & Reconciliation Dashboard",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#04070f] text-slate-100 font-sans antialiased selection:bg-blue-500/30 selection:text-blue-100">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
