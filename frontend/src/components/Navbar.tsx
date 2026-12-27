"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import {
  ShieldCheck,
  Wallet,
  ArrowLeftRight,
  Landmark,
  FileCheck2,
  LogOut,
  ShieldAlert,
  Menu,
  X,
  CreditCard,
  Globe2,
  Building2,
  CalendarClock,
  Receipt,
  Sparkles,
  PiggyBank,
} from "lucide-react";
import { useState } from "react";

export function Navbar() {
  const pathname = usePathname();
  const { user, logout, isDemoMode } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (!user) return null;

  const isAdmin = user.role === "ROLE_ADMIN";

  const navLinks = [
    { href: "/dashboard", label: "Overview", icon: Wallet },
    { href: "/virtual-accounts", label: "Virtual Accounts", icon: Building2 },
    { href: "/transfers", label: "P2P Transfers", icon: ArrowLeftRight },
    { href: "/exchange", label: "FX Swap", icon: Globe2 },
    { href: "/cards", label: "Cards", icon: CreditCard },
    { href: "/payouts", label: "Payouts", icon: Landmark },
    { href: "/recurring", label: "Standing Orders", icon: CalendarClock },
    { href: "/requests", label: "Requests", icon: Receipt },
    { href: "/vaults", label: "Vaults", icon: PiggyBank },
    { href: "/kyc", label: "KYC Center", icon: FileCheck2 },
    ...(isAdmin ? [{ href: "/admin", label: "Admin & Ledger", icon: ShieldAlert }] : []),
  ];

  const initials = `${user.firstName?.[0] || ""}${user.lastName?.[0] || ""}`.toUpperCase() || "U";

  return (
    <header className="sticky top-0 z-50 border-b border-white/[0.07] bg-[#04070f]/85 backdrop-blur-2xl">
      {/* Top Utility Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand Identity */}
        <div className="flex items-center gap-4">
          <Link href="/dashboard" className="flex items-center gap-3 group">
            <div className="relative h-9 w-9 rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-500 to-cyan-400 p-[1px] shadow-lg shadow-blue-500/20 group-hover:shadow-blue-500/40 transition-all">
              <div className="h-full w-full bg-[#04070f] rounded-[11px] flex items-center justify-center font-black text-white text-sm tracking-tighter">
                FC
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-base tracking-tight text-white group-hover:text-blue-400 transition-colors">
                  Fintech<span className="text-blue-400">Core</span>
                </span>
                {isDemoMode && (
                  <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-500/15 border border-indigo-400/25 text-[10px] font-mono font-semibold text-indigo-300">
                    <Sparkles className="w-2.5 h-2.5" /> SANDBOX
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5 text-[10px] text-emerald-400/90 font-mono tracking-wider uppercase">
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                ACID Double-Entry
              </div>
            </div>
          </Link>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-3">
          {/* KYC Tier Tag */}
          <Link
            href="/kyc"
            className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/[0.08] hover:bg-emerald-500/15 text-xs text-emerald-300 transition-colors"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span className="font-semibold">Tier {user.kycTier}</span>
            <span className="text-emerald-500/40">•</span>
            <span className="font-mono tabular-nums text-[11px] text-emerald-200">
              ${user.dailyLimit.toLocaleString()} Limit
            </span>
          </Link>

          {/* User Profile Pill */}
          <div className="flex items-center gap-3 pl-3 border-l border-white/[0.07]">
            <div className="hidden sm:block text-right">
              <div className="flex items-center justify-end gap-1.5">
                <span className="text-xs font-semibold text-slate-100">
                  {user.firstName} {user.lastName}
                </span>
                {isAdmin && (
                  <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
                    ADMIN
                  </span>
                )}
              </div>
              <div className="text-[11px] text-slate-400 font-mono truncate max-w-[160px]">
                {user.email}
              </div>
            </div>

            <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center font-bold text-white text-xs shadow-md shadow-blue-600/20 border border-white/10">
              {initials}
            </div>

            <button
              onClick={logout}
              title="Sign out"
              className="p-2 rounded-xl text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 border border-transparent hover:border-rose-500/20 transition-all"
            >
              <LogOut className="w-4 h-4" />
            </button>

            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Sub-Navigation Rail (Desktop) */}
      <div className="hidden lg:block border-t border-white/[0.05] bg-[#04070f]/60">
        <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-1 overflow-x-auto no-scrollbar">
          {navLinks.map((link) => {
            const Icon = link.icon;
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`relative flex items-center gap-2 px-3.5 py-2.5 text-xs font-medium whitespace-nowrap transition-colors ${
                  isActive
                    ? "text-white"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? "text-blue-400" : "text-slate-500"}`} />
                <span>{link.label}</span>
                {isActive && (
                  <span className="absolute bottom-0 left-2 right-2 h-[2px] rounded-full bg-gradient-to-r from-blue-500 via-cyan-400 to-indigo-500 shadow-[0_0_8px_rgba(59,130,246,0.6)]" />
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-white/10 bg-[#050814] px-4 py-3 grid grid-cols-2 gap-1.5">
          {navLinks.map((link) => {
            const Icon = link.icon;
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium ${
                  isActive
                    ? "bg-blue-600/15 text-blue-400 border border-blue-500/30"
                    : "text-slate-400 hover:bg-slate-900 hover:text-white"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{link.label}</span>
              </Link>
            );
          })}
        </div>
      )}
    </header>
  );
}
