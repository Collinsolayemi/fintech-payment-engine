"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { Navbar } from "@/components/Navbar";
import { CashflowChart } from "@/components/CashflowChart";
import { api } from "@/lib/api";
import { AccountBalance, TransactionRecord } from "@/types";
import {
  Wallet,
  ArrowUpRight,
  ArrowDownLeft,
  ShieldCheck,
  CheckCircle2,
  Copy,
  Check,
  RefreshCw,
  Landmark,
  ArrowLeftRight,
  ArrowRight,
  Eye,
  EyeOff,
  CreditCard,
  Search,
  AlertCircle,
  PlusCircle,
  Download,
  X,
  Globe2,
} from "lucide-react";
import Link from "next/link";

const CURRENCY_SYMBOLS: Record<string, string> = {
  USD: "$",
  EUR: "€",
  GBP: "£",
  NGN: "₦",
};

export default function DashboardPage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const [accounts, setAccounts] = useState<AccountBalance[]>([]);
  const [selectedAccountIdx, setSelectedAccountIdx] = useState(0);
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [copied, setCopied] = useState<string | null>(null);
  const [isBalanced, setIsBalanced] = useState<boolean | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [showCardDetails, setShowCardDetails] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState<"ALL" | "TRANSFER" | "PAYOUT" | "DEPOSIT">("ALL");
  const [depositModalOpen, setDepositModalOpen] = useState(false);
  const [depositAmount, setDepositAmount] = useState("250");
  const [depositing, setDepositing] = useState(false);
  const [depositSuccess, setDepositSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!isLoading && !user) {
      router.push("/");
    } else if (user) {
      loadData();
    }
  }, [user, isLoading]);

  const loadData = async () => {
    setRefreshing(true);
    try {
      if (user?.id) {
        const accRes = await api.get<AccountBalance[]>(`/accounts/user/${user.id}`);
        setAccounts(accRes.data || []);

        try {
          const txRes = await api.get<TransactionRecord[]>(`/transactions/user/${user.id}`);
          setTransactions(txRes.data || []);
        } catch (txErr) {
          console.warn("Could not load user transactions directly", txErr);
        }
      }
      const integrityRes = await api.get<{ healthy: boolean }>("/ledger/integrity-check");
      setIsBalanced(integrityRes.data.healthy);
    } catch (e) {
      console.error("Failed to load dashboard data", e);
    } finally {
      setRefreshing(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(text);
    setTimeout(() => setCopied(null), 2000);
  };

  const handleDeposit = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetAccount = accounts[selectedAccountIdx] || accounts[0];
    if (!targetAccount?.id && !targetAccount?.accountId) return;
    const accId = targetAccount.id || targetAccount.accountId;

    setDepositing(true);
    setDepositSuccess(null);
    try {
      await api.post("/transactions/deposit", {
        accountId: accId,
        amount: parseFloat(depositAmount),
        currency: targetAccount.currency || "USD",
        description: "Direct wallet top-up",
      });
      setDepositSuccess(`Deposited ${CURRENCY_SYMBOLS[targetAccount.currency] || "$"}${parseFloat(depositAmount).toFixed(2)} successfully!`);
      setTimeout(() => {
        setDepositModalOpen(false);
        setDepositSuccess(null);
      }, 1100);
      loadData();
    } catch (err: any) {
      console.error("Deposit failed", err);
    } finally {
      setDepositing(false);
    }
  };

  const handleExportStatement = async () => {
    const targetAccount = accounts[selectedAccountIdx] || accounts[0];
    const accId = targetAccount?.id || targetAccount?.accountId;
    if (!accId) return;

    try {
      const res = await api.get(`/transactions/account/${accId}/statement`, {
        responseType: "blob",
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `statement-${targetAccount.accountNumber || accId}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      console.error("Failed to export statement", err);
    }
  };

  if (isLoading || !user) {
    return (
      <div className="min-h-screen bg-[#04070f] flex items-center justify-center">
        <div className="flex items-center gap-3 text-slate-400 font-mono text-sm">
          <RefreshCw className="w-5 h-5 animate-spin text-blue-500" />
          <span>Synchronizing Ledger State...</span>
        </div>
      </div>
    );
  }

  const currentAccount = accounts[selectedAccountIdx] || accounts[0];
  const balance = currentAccount ? parseFloat(currentAccount.balance.toString()) : 0;
  const currency = currentAccount?.currency || "USD";
  const sym = CURRENCY_SYMBOLS[currency] || "$";

  const dailyLimit = user.dailyLimit || 1000;
  const dailyUsed = user.dailyUsedToday || 0;
  const usedPercentage = Math.min(100, (dailyUsed / dailyLimit) * 100);
  const remainingAllowance = Math.max(0, dailyLimit - dailyUsed);

  const filteredTransactions = transactions.filter((tx) => {
    const matchesSearch =
      (tx.reference && tx.reference.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (tx.description && tx.description.toLowerCase().includes(searchQuery.toLowerCase()));

    if (!matchesSearch) return false;
    if (filterType === "ALL") return true;
    if (filterType === "TRANSFER")
      return tx.description?.toLowerCase().includes("transfer") || tx.description?.toLowerCase().includes("p2p");
    if (filterType === "PAYOUT")
      return tx.description?.toLowerCase().includes("payout") || tx.description?.toLowerCase().includes("withdrawal");
    if (filterType === "DEPOSIT")
      return (
        tx.description?.toLowerCase().includes("deposit") ||
        tx.description?.toLowerCase().includes("webhook") ||
        tx.description?.toLowerCase().includes("top-up")
      );
    return true;
  });

  return (
    <div className="min-h-screen bg-[#04070f] bg-grid-pattern text-slate-100">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-7">
        {/* Top Header & Ledger Status */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                Treasury Overview
              </h1>
              <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-500/10 text-blue-300 border border-blue-500/20">
                {user.firstName} {user.lastName}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">
              Deterministic double-entry ledger • Real-time multi-currency liquidity
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Multi-Currency Wallet Switcher */}
            {accounts.length > 1 && (
              <div className="flex items-center rounded-xl bg-[#070b14] p-1 border border-white/[0.07]">
                {accounts.map((acc, idx) => (
                  <button
                    key={acc.id || acc.accountId || idx}
                    onClick={() => setSelectedAccountIdx(idx)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold transition-all ${
                      selectedAccountIdx === idx
                        ? "bg-blue-600 text-white shadow-sm"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    {acc.currency}
                  </button>
                ))}
              </div>
            )}

            {/* Ledger Invariant Pill */}
            <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl border border-white/[0.08] bg-[#070b14]/90 text-xs">
              <span className="text-slate-400 font-mono text-[11px]">Invariant:</span>
              {isBalanced === null ? (
                <span className="text-slate-500 font-mono">Verifying...</span>
              ) : isBalanced ? (
                <span className="flex items-center gap-1.5 text-emerald-400 font-semibold font-mono text-[11px]">
                  <CheckCircle2 className="w-3.5 h-3.5" /> ΣD = ΣC
                </span>
              ) : (
                <span className="flex items-center gap-1.5 text-rose-400 font-bold font-mono text-[11px]">
                  <AlertCircle className="w-3.5 h-3.5" /> DISCREPANCY
                </span>
              )}
            </div>

            <button
              onClick={loadData}
              disabled={refreshing}
              className="p-2.5 rounded-xl border border-white/[0.08] bg-[#070b14] text-slate-400 hover:text-white hover:border-white/20 transition-all"
              title="Refresh Ledger Balances"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin text-blue-400" : ""}`} />
            </button>
          </div>
        </div>

        {/* Hero Row: Holographic Virtual Card + Net Balance & Limits */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Holographic Obsidian Virtual Card */}
          <div className="lg:col-span-5 flex flex-col">
            <div className="card-sheen-hover relative rounded-3xl p-6 sm:p-7 bg-gradient-to-br from-[#0d1426] via-[#070b16] to-[#0c1a3a] border border-white/[0.12] shadow-2xl shadow-blue-950/40 overflow-hidden flex flex-col justify-between min-h-[260px]">
              {/* Sweeping Sheen */}
              <div className="card-sheen-sweep pointer-events-none absolute inset-y-0 w-32 bg-gradient-to-r from-transparent via-white/[0.09] to-transparent -translate-x-full" />
              <div className="absolute -top-16 -right-16 w-64 h-64 bg-blue-500/15 rounded-full blur-3xl pointer-events-none" />
              <div className="absolute -bottom-16 -left-12 w-56 h-56 bg-cyan-500/10 rounded-full blur-2xl pointer-events-none" />

              {/* Card Header */}
              <div className="flex items-center justify-between relative z-10">
                <div className="flex items-center gap-3">
                  {/* Metallic EMV Chip */}
                  <div className="h-8 w-11 rounded-lg bg-gradient-to-br from-amber-200 via-amber-400 to-amber-600 p-[1px] shadow-inner">
                    <div className="h-full w-full bg-amber-300/25 rounded-[7px] border border-amber-100/40 flex flex-col justify-between p-1.5">
                      <div className="h-px bg-amber-950/40 w-full" />
                      <div className="h-px bg-amber-950/40 w-full" />
                    </div>
                  </div>
                  <span className="text-slate-400 font-mono text-xs tracking-widest rotate-90 select-none">
                    )))
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded-full bg-blue-500/15 text-blue-300 text-[10px] font-mono font-bold tracking-wider uppercase border border-blue-400/25">
                    {currency} Treasury
                  </span>
                  <button
                    onClick={() => setShowCardDetails(!showCardDetails)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
                    title={showCardDetails ? "Hide Details" : "Show Details"}
                  >
                    {showCardDetails ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Account Number / ID */}
              <div className="my-5 relative z-10">
                <div className="text-[10px] font-mono text-slate-400 uppercase tracking-widest">
                  {currentAccount?.accountName || "Primary Settlement Account"}
                </div>
                <div className="text-lg sm:text-xl font-mono tabular-nums font-bold tracking-wider text-white mt-1.5 flex items-center gap-2.5">
                  {showCardDetails && currentAccount?.accountNumber ? (
                    <span className="truncate">{currentAccount.accountNumber}</span>
                  ) : (
                    <span>
                      •••• •••• •••• {currentAccount?.accountNumber ? currentAccount.accountNumber.slice(-4) : "8842"}
                    </span>
                  )}
                  {(currentAccount?.accountNumber || currentAccount?.id) && (
                    <button
                      onClick={() => copyToClipboard(currentAccount.accountNumber || currentAccount.id || "")}
                      className="p-1.5 rounded-lg hover:bg-white/10 text-slate-400 hover:text-blue-400 transition-colors"
                      title="Copy Account Identifier"
                    >
                      {copied === (currentAccount.accountNumber || currentAccount.id) ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  )}
                </div>
              </div>

              {/* Card Footer */}
              <div className="flex items-end justify-between relative z-10 border-t border-white/10 pt-3.5">
                <div>
                  <div className="text-[9px] font-mono uppercase text-slate-400">Cardholder</div>
                  <div className="text-xs font-semibold uppercase tracking-wide text-slate-100 mt-0.5">
                    {user.firstName} {user.lastName}
                  </div>
                </div>
                <div className="text-center">
                  <div className="text-[9px] font-mono uppercase text-slate-400">Expires</div>
                  <div className="text-xs font-mono tabular-nums text-slate-200 mt-0.5">11/29</div>
                </div>
                <div className="text-center">
                  <div className="text-[9px] font-mono uppercase text-slate-400">CVV</div>
                  <div className="text-xs font-mono tabular-nums text-slate-200 mt-0.5">
                    {showCardDetails ? "842" : "•••"}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[9px] font-mono uppercase text-slate-400">Available</div>
                  <div className="text-sm font-extrabold font-mono tabular-nums text-emerald-400 mt-0.5">
                    {sym}{balance.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Net Balance + Daily Allowance + Quick Actions */}
          <div className="lg:col-span-7 flex flex-col justify-between gap-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="glass-panel p-6 rounded-3xl">
                <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center justify-between">
                  <span>Available Balance</span>
                  <Wallet className="w-4 h-4 text-blue-400" />
                </div>
                <div className="text-3xl sm:text-4xl font-extrabold text-white font-mono tabular-nums tracking-tight mt-2.5">
                  {sym}{balance.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
                <div className="flex items-center gap-2 text-xs text-emerald-400 font-mono mt-3">
                  <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/20 text-[10px]">
                    ACID Secured
                  </span>
                  <span className="text-slate-400">Currency: {currency}</span>
                </div>
              </div>

              <div className="glass-panel p-6 rounded-3xl">
                <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center justify-between">
                  <span>Daily Allowance</span>
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                </div>
                <div className="text-3xl sm:text-4xl font-extrabold text-white font-mono tabular-nums tracking-tight mt-2.5">
                  ${remainingAllowance.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                </div>
                <div className="text-xs text-slate-400 font-mono tabular-nums mt-1.5">
                  Remaining of ${dailyLimit.toLocaleString()} Tier {user.kycTier} limit
                </div>
                <div className="w-full bg-slate-800/80 rounded-full h-1.5 mt-3 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      usedPercentage > 85 ? "bg-rose-500" : usedPercentage > 50 ? "bg-amber-500" : "bg-blue-500"
                    }`}
                    style={{ width: `${usedPercentage}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Unified Quick Actions Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <button
                onClick={() => setDepositModalOpen(true)}
                className="glass-panel-interactive p-3.5 rounded-2xl text-left group"
              >
                <div className="h-8 w-8 rounded-xl bg-blue-500/15 text-blue-400 border border-blue-500/25 flex items-center justify-center mb-2.5 group-hover:scale-105 transition-transform">
                  <PlusCircle className="w-4 h-4" />
                </div>
                <div className="font-semibold text-xs text-white">Fund Wallet</div>
                <div className="text-[10px] text-slate-400 mt-0.5">Instant top-up</div>
              </button>

              <Link href="/transfers" className="glass-panel-interactive p-3.5 rounded-2xl group">
                <div className="h-8 w-8 rounded-xl bg-indigo-500/15 text-indigo-400 border border-indigo-500/25 flex items-center justify-center mb-2.5 group-hover:scale-105 transition-transform">
                  <ArrowLeftRight className="w-4 h-4" />
                </div>
                <div className="font-semibold text-xs text-white">P2P Transfer</div>
                <div className="text-[10px] text-slate-400 mt-0.5">Zero-fee instant</div>
              </Link>

              <Link href="/exchange" className="glass-panel-interactive p-3.5 rounded-2xl group">
                <div className="h-8 w-8 rounded-xl bg-cyan-500/15 text-cyan-400 border border-cyan-500/25 flex items-center justify-center mb-2.5 group-hover:scale-105 transition-transform">
                  <Globe2 className="w-4 h-4" />
                </div>
                <div className="font-semibold text-xs text-white">FX Swap</div>
                <div className="text-[10px] text-slate-400 mt-0.5">Interbank rates</div>
              </Link>

              <Link href="/cards" className="glass-panel-interactive p-3.5 rounded-2xl group">
                <div className="h-8 w-8 rounded-xl bg-purple-500/15 text-purple-400 border border-purple-500/25 flex items-center justify-center mb-2.5 group-hover:scale-105 transition-transform">
                  <CreditCard className="w-4 h-4" />
                </div>
                <div className="font-semibold text-xs text-white">Cards</div>
                <div className="text-[10px] text-slate-400 mt-0.5">Issue &amp; freeze</div>
              </Link>

              <Link href="/payouts" className="glass-panel-interactive p-3.5 rounded-2xl group col-span-2 sm:col-span-1">
                <div className="h-8 w-8 rounded-xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/25 flex items-center justify-center mb-2.5 group-hover:scale-105 transition-transform">
                  <Landmark className="w-4 h-4" />
                </div>
                <div className="font-semibold text-xs text-white">Bank Payout</div>
                <div className="text-[10px] text-slate-400 mt-0.5">ACH / Wire out</div>
              </Link>
            </div>
          </div>
        </div>

        {/* Analytics & Fast Transfer Shortcuts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-7">
            <CashflowChart currentBalance={balance} currency={currency} />
          </div>

          <div className="lg:col-span-5 glass-panel rounded-3xl p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-sm font-bold text-white uppercase tracking-wider">
                    Fast Transfer Shortcuts
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Pre-verified institutional clearing counterparties
                  </p>
                </div>
                <Link
                  href="/transfers"
                  className="text-xs text-blue-400 hover:text-blue-300 font-semibold flex items-center gap-1"
                >
                  Send <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  { name: "Treasury Clearing", code: "ACC-SYS-CLEARING", badge: "Asset" },
                  { name: "Merchant Settlement", code: "ACC-PAY-STRI", badge: "Clearing" },
                  { name: "Exchange Reserve", code: "ACC-RES-USD", badge: "Reserve" },
                  { name: "Platform Fees", code: "ACC-REV-FEE", badge: "Revenue" },
                ].map((recipient) => (
                  <button
                    key={recipient.name}
                    onClick={() => router.push(`/transfers?recipient=${recipient.code}`)}
                    className="p-3.5 rounded-2xl border border-white/[0.06] bg-[#04070f]/70 hover:bg-slate-800/70 hover:border-blue-500/30 text-left transition-all group"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-100 truncate">
                        {recipient.name}
                      </span>
                      <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-white/5 text-slate-400">
                        {recipient.badge}
                      </span>
                    </div>
                    <div className="text-[11px] font-mono text-slate-400 group-hover:text-blue-300 truncate mt-1">
                      {recipient.code}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-5 pt-4 border-t border-white/[0.06] flex items-center justify-between text-xs text-slate-400">
              <span>Multi-currency wallets active: {accounts.length}</span>
              <Link href="/virtual-accounts" className="text-blue-400 hover:text-blue-300 font-medium">
                Manage IBANs →
              </Link>
            </div>
          </div>
        </div>

        {/* Recent Ledger Postings */}
        <div className="glass-panel rounded-3xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-white tracking-tight">Recent Ledger Postings</h2>
              <p className="text-xs text-slate-400">
                Cryptographically verifiable immutable transaction records
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                onClick={handleExportStatement}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#04070f] hover:bg-slate-800 border border-white/10 text-xs text-slate-300 hover:text-white transition-all font-mono"
              >
                <Download className="w-3.5 h-3.5 text-blue-400" />
                <span>Export CSV</span>
              </button>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Search reference..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="glass-input pl-8 pr-3.5 py-1.5 rounded-xl text-xs placeholder:text-slate-600 w-44 sm:w-56 font-mono"
                />
              </div>

              <div className="flex items-center rounded-xl bg-[#04070f] p-1 border border-white/[0.06]">
                {(["ALL", "TRANSFER", "PAYOUT", "DEPOSIT"] as const).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setFilterType(tab)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all ${
                      filterType === tab
                        ? "bg-blue-600 text-white font-semibold"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/[0.07] text-slate-400 font-mono uppercase text-[10px] tracking-wider">
                  <th className="py-3 px-3">Type &amp; Reference</th>
                  <th className="py-3 px-3">Description</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3">Timestamp</th>
                  <th className="py-3 px-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {filteredTransactions.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-slate-500">
                      <div className="flex flex-col items-center justify-center space-y-2">
                        <Wallet className="w-8 h-8 text-slate-600" />
                        <span className="text-sm font-medium">No matching transactions</span>
                        <span className="text-xs text-slate-600">
                          Try clearing your search filter or post a new transfer.
                        </span>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredTransactions.map((tx) => {
                    const isDebit = tx.amount ? parseFloat(tx.amount.toString()) < 0 : false;
                    return (
                      <tr key={tx.id || tx.reference} className="hover:bg-white/[0.02] transition-colors">
                        <td className="py-3.5 px-3 font-mono font-medium text-slate-200">
                          <div className="flex items-center gap-2.5">
                            <div
                              className={`p-1.5 rounded-lg ${
                                isDebit
                                  ? "bg-rose-500/10 text-rose-400"
                                  : "bg-emerald-500/10 text-emerald-400"
                              }`}
                            >
                              {isDebit ? (
                                <ArrowUpRight className="w-3.5 h-3.5" />
                              ) : (
                                <ArrowDownLeft className="w-3.5 h-3.5" />
                              )}
                            </div>
                            <span className="truncate max-w-[140px]">{tx.reference}</span>
                            <button
                              onClick={() => copyToClipboard(tx.reference)}
                              className="text-slate-500 hover:text-slate-300"
                              title="Copy Reference"
                            >
                              {copied === tx.reference ? (
                                <Check className="w-3 h-3 text-emerald-400" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                            </button>
                          </div>
                        </td>
                        <td className="py-3.5 px-3 text-slate-300 max-w-[240px] truncate">
                          {tx.description || "Ledger Entry Posting"}
                        </td>
                        <td className="py-3.5 px-3">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold tracking-wide ${
                              tx.status === "COMPLETED"
                                ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/25"
                                : tx.status === "PENDING"
                                ? "bg-amber-500/15 text-amber-400 border border-amber-500/25"
                                : "bg-slate-700/50 text-slate-400"
                            }`}
                          >
                            {tx.status || "COMPLETED"}
                          </span>
                        </td>
                        <td className="py-3.5 px-3 text-slate-400 font-mono tabular-nums text-[11px]">
                          {tx.createdAt ? new Date(tx.createdAt).toLocaleDateString() : "Just now"}
                        </td>
                        <td
                          className={`py-3.5 px-3 font-mono tabular-nums text-right font-bold ${
                            isDebit ? "text-rose-400" : "text-emerald-400"
                          }`}
                        >
                          {isDebit ? "-" : "+"}
                          {CURRENCY_SYMBOLS[tx.currency || currency] || "$"}
                          {Math.abs(parseFloat(tx.amount?.toString() || "0")).toLocaleString("en-US", {
                            minimumFractionDigits: 2,
                          })}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Deposit / Fund Wallet Modal */}
        {depositModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
            <div className="glass-panel rounded-3xl p-6 sm:p-7 max-w-md w-full shadow-2xl relative">
              <div className="flex items-center justify-between pb-4 border-b border-white/10">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-xl bg-blue-600/20 text-blue-400 border border-blue-500/30 flex items-center justify-center">
                    <PlusCircle className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-white text-base">Top-up Wallet</h3>
                    <p className="text-xs text-slate-400">Direct ledger clearing deposit</p>
                  </div>
                </div>
                <button
                  onClick={() => setDepositModalOpen(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleDeposit} className="mt-5 space-y-4">
                <div>
                  <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider block mb-1.5">
                    Target Account
                  </label>
                  <div className="p-3 rounded-xl bg-[#04070f] border border-white/10 flex items-center justify-between">
                    <div>
                      <div className="text-xs font-bold text-white">
                        {currentAccount?.accountName || "Primary Wallet"}
                      </div>
                      <div className="text-[11px] font-mono text-slate-400">
                        {currentAccount?.accountNumber || currentAccount?.id}
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-blue-600/20 text-blue-300 font-mono text-[10px] font-bold">
                      {currency}
                    </span>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider block mb-1.5">
                    Amount ({currency})
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-3 text-slate-500 font-mono font-bold">
                      {sym}
                    </span>
                    <input
                      type="number"
                      step="0.01"
                      min="1.00"
                      max="100000.00"
                      required
                      value={depositAmount}
                      onChange={(e) => setDepositAmount(e.target.value)}
                      className="glass-input w-full pl-8 pr-4 py-2.5 rounded-xl font-mono tabular-nums font-bold text-lg"
                      placeholder="100.00"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-2">
                  {["50", "100", "250", "500"].map((preset) => (
                    <button
                      type="button"
                      key={preset}
                      onClick={() => setDepositAmount(preset)}
                      className={`py-1.5 rounded-lg border text-xs font-mono font-semibold transition-all ${
                        depositAmount === preset
                          ? "bg-blue-600/30 border-blue-500 text-blue-300"
                          : "border-white/10 bg-[#04070f] text-slate-400 hover:text-white"
                      }`}
                    >
                      +{sym}{preset}
                    </button>
                  ))}
                </div>

                {depositSuccess && (
                  <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs font-medium flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{depositSuccess}</span>
                  </div>
                )}

                <div className="pt-2 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setDepositModalOpen(false)}
                    className="px-4 py-2.5 rounded-xl text-xs font-medium text-slate-400 hover:text-white transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={depositing || !depositAmount || parseFloat(depositAmount) <= 0}
                    className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-lg shadow-blue-600/25 flex items-center gap-2 disabled:opacity-50 transition-all"
                  >
                    {depositing ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>Posting Ledger Entry...</span>
                      </>
                    ) : (
                      <>
                        <PlusCircle className="w-4 h-4" />
                        <span>Confirm Deposit</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
