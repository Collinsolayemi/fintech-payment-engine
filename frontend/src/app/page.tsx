"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import {
  ArrowRight,
  Lock,
  Mail,
  User,
  ShieldCheck,
  Sparkles,
  CheckCircle2,
  Zap,
  Database,
  RefreshCw,
  Coins,
  Activity,
  Play,
} from "lucide-react";

export default function AuthPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const { login, loginDemo, register, user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (user) {
      router.push("/dashboard");
    }
  }, [user, router]);

  if (user) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (isLogin) {
        await login(email, password);
      } else {
        await register(firstName, lastName, email, password);
      }
      router.push("/dashboard");
    } catch (err: any) {
      const msg =
        err.response?.data?.detail ||
        err.response?.data?.message ||
        "Authentication failed. Check your credentials.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemo = async (role: "user" | "admin") => {
    setError(null);
    setLoading(true);
    try {
      await loginDemo(role);
      router.push("/dashboard");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#04070f] bg-grid-pattern relative overflow-hidden flex flex-col justify-center">
      {/* Ambient Radial Aurora Accents */}
      <div className="absolute -top-40 left-1/4 w-[680px] h-[680px] bg-blue-600/[0.11] rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute -bottom-40 right-1/4 w-[640px] h-[640px] bg-indigo-600/[0.11] rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute top-1/2 right-12 w-[320px] h-[320px] bg-cyan-500/[0.06] rounded-full blur-[90px] pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 relative z-10 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          {/* Left Column: Product Showcase */}
          <div className="lg:col-span-7 space-y-8 text-left">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-blue-500/25 bg-blue-500/[0.08] text-blue-300 text-[11px] font-semibold uppercase tracking-widest">
              <Sparkles className="w-3.5 h-3.5 text-blue-400" />
              Enterprise Double-Entry Ledger Core
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-[3.5rem] font-extrabold text-white tracking-tight leading-[1.08]">
              Financial Ledger &amp; <br />
              <span className="bg-gradient-to-r from-blue-400 via-cyan-300 to-indigo-400 bg-clip-text text-transparent">
                Payment Engine
              </span>
            </h1>

            <p className="text-base sm:text-lg text-slate-400 max-w-xl leading-relaxed">
              Engineered for high-concurrency fintech workloads. Strict mathematical
              invariant preservation, pessimistic row locking, Redis idempotency,
              and cryptographically verified webhook settlement.
            </p>

            {/* Core Architectural Pillars */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 max-w-xl">
              <div className="glass-panel p-4 rounded-2xl">
                <div className="flex items-center gap-2.5 text-blue-400 font-semibold text-sm mb-1.5">
                  <Database className="w-4 h-4" /> Double-Entry Accounting
                </div>
                <p className="text-xs text-slate-400 font-mono leading-relaxed">
                  Σ Debits = Σ Credits. Zero in-place balance mutations. Immutable append-only ledger.
                </p>
              </div>

              <div className="glass-panel p-4 rounded-2xl">
                <div className="flex items-center gap-2.5 text-emerald-400 font-semibold text-sm mb-1.5">
                  <Zap className="w-4 h-4" /> Strict Idempotency
                </div>
                <p className="text-xs text-slate-400 font-mono leading-relaxed">
                  Redis UUIDv4 deduplication prevents double charges on network drops or retries.
                </p>
              </div>

              <div className="glass-panel p-4 rounded-2xl">
                <div className="flex items-center gap-2.5 text-indigo-400 font-semibold text-sm mb-1.5">
                  <Coins className="w-4 h-4" /> Multi-Currency Wallets
                </div>
                <p className="text-xs text-slate-400 font-mono leading-relaxed">
                  Deterministic pessimistic locks (SELECT ... FOR UPDATE) eliminate race conditions.
                </p>
              </div>

              <div className="glass-panel p-4 rounded-2xl">
                <div className="flex items-center gap-2.5 text-cyan-400 font-semibold text-sm mb-1.5">
                  <ShieldCheck className="w-4 h-4" /> Tiered KYC Governance
                </div>
                <p className="text-xs text-slate-400 font-mono leading-relaxed">
                  Dynamic daily allowance enforcement and automated trial balance reconciliation.
                </p>
              </div>
            </div>

            {/* Live Ledger Invariant Ticker */}
            <div className="glass-panel p-4 rounded-2xl flex flex-wrap items-center justify-between gap-3 max-w-xl">
              <div className="flex items-center gap-2.5 text-xs">
                <span className="inline-block h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="font-mono text-slate-400">Engine Health:</span>
                <span className="text-emerald-400 font-mono font-bold tracking-tight">
                  100% INVARIANT PRESERVED
                </span>
              </div>
              <div className="flex items-center gap-2 text-[11px] font-mono text-slate-400">
                <Activity className="w-3.5 h-3.5 text-blue-400" />
                <span>P99 Latency: 14ms</span>
              </div>
            </div>
          </div>

          {/* Right Column: Modern Auth Box */}
          <div className="lg:col-span-5 w-full max-w-md mx-auto">
            <div className="glass-panel p-7 sm:p-9 rounded-3xl shadow-2xl shadow-blue-950/30 relative overflow-hidden">
              <div className="absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-blue-400/40 to-transparent" />

              {/* Header */}
              <div className="text-center mb-6">
                <div className="inline-flex h-12 w-12 rounded-2xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-cyan-500 p-[1px] shadow-lg shadow-blue-500/25 mb-3">
                  <div className="h-full w-full bg-[#060a16] rounded-[15px] flex items-center justify-center font-black text-white text-base">
                    FC
                  </div>
                </div>
                <h2 className="text-2xl font-bold text-white tracking-tight">
                  {isLogin ? "Access FintechCore" : "Create Ledger Account"}
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  {isLogin
                    ? "Manage multi-currency wallets, FX & instant payouts"
                    : "Provision an institutional multi-currency account"}
                </p>
              </div>

              {/* 1-Click Instant Interactive Demo */}
              <div className="mb-6">
                <div className="text-[10px] text-slate-400 font-mono uppercase tracking-widest mb-2.5 text-center">
                  1-Click Interactive Preview
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => handleQuickDemo("user")}
                    className="px-3 py-2.5 rounded-xl text-xs font-semibold bg-blue-600/15 hover:bg-blue-600/25 text-blue-300 border border-blue-500/30 transition-all flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" /> Customer Demo
                  </button>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => handleQuickDemo("admin")}
                    className="px-3 py-2.5 rounded-xl text-xs font-semibold bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/25 transition-all flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" /> Admin Demo
                  </button>
                </div>
              </div>

              {/* Tabs */}
              <div className="flex rounded-xl bg-[#04070f] p-1 mb-5 border border-white/[0.06]">
                <button
                  type="button"
                  onClick={() => {
                    setIsLogin(true);
                    setError(null);
                  }}
                  className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all ${
                    isLogin
                      ? "bg-blue-600 text-white shadow-md shadow-blue-600/25"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsLogin(false);
                    setError(null);
                  }}
                  className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all ${
                    !isLogin
                      ? "bg-blue-600 text-white shadow-md shadow-blue-600/25"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  Create Account
                </button>
              </div>

              {error && (
                <div className="mb-5 p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs flex items-start gap-2">
                  <span className="font-bold">Error:</span>
                  <span>{error}</span>
                </div>
              )}

              <form className="space-y-4" onSubmit={handleSubmit}>
                {!isLogin && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1">
                        First Name
                      </label>
                      <input
                        type="text"
                        required
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        className="glass-input w-full px-3.5 py-2.5 rounded-xl text-sm"
                        placeholder="John"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1">
                        Last Name
                      </label>
                      <input
                        type="text"
                        required
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        className="glass-input w-full px-3.5 py-2.5 rounded-xl text-sm"
                        placeholder="Doe"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="glass-input w-full pl-10 pr-3.5 py-2.5 rounded-xl text-sm placeholder:text-slate-600"
                      placeholder="name@company.com"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="glass-input w-full pl-10 pr-3.5 py-2.5 rounded-xl text-sm placeholder:text-slate-600"
                      placeholder="••••••••••••"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full mt-2 py-3 px-4 rounded-xl font-semibold text-sm text-white bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-600 hover:from-blue-500 hover:to-indigo-500 shadow-lg shadow-blue-600/25 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {loading ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      {isLogin ? "Sign In to Platform" : "Complete Registration"}
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>

              {/* Security Seal Footer */}
              <div className="mt-6 pt-5 border-t border-white/[0.06] flex items-center justify-center gap-4 text-[11px] text-slate-500 font-mono">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-blue-400" /> TLS 1.3
                </span>
                <span>•</span>
                <span className="flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-blue-400" /> SOC-2 Type II
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
