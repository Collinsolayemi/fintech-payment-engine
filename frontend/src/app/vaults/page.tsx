"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { api, generateUUID } from "@/lib/api";
import { AccountBalance, SavingsVault } from "@/types";
import { Navbar } from "@/components/Navbar";
import {
  PiggyBank,
  Plus,
  ArrowDownToLine,
  ArrowUpFromLine,
  Lock,
  Unlock,
  XCircle,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Target,
} from "lucide-react";

const STATUS_BADGE: Record<string, string> = {
  ACTIVE: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  LOCKED: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  COMPLETED: "bg-blue-500/15 text-blue-300 border-blue-500/30",
  CLOSED: "bg-slate-500/15 text-slate-400 border-slate-500/30",
};

export default function VaultsPage() {
  const { user, isLoading: authLoading } = useAuth();
  const [vaults, setVaults] = useState<SavingsVault[]>([]);
  const [accounts, setAccounts] = useState<AccountBalance[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Create vault form
  const [showCreate, setShowCreate] = useState(false);
  const [sourceAccountId, setSourceAccountId] = useState("");
  const [name, setName] = useState("");
  const [targetAmount, setTargetAmount] = useState("");
  const [targetDate, setTargetDate] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Deposit / Withdraw modal
  const [activeAction, setActiveAction] = useState<{ type: "deposit" | "withdraw"; vault: SavingsVault } | null>(null);
  const [actionAmount, setActionAmount] = useState("");

  const fetchData = async () => {
    setLoading(true);
    try {
      const [vaultRes, accRes] = await Promise.all([
        api.get("/vaults"),
        api.get("/accounts/my"),
      ]);
      setVaults(Array.isArray(vaultRes.data) ? vaultRes.data : []);
      const activeAccs = (Array.isArray(accRes.data) ? accRes.data : []).filter(
        (a: AccountBalance) => a.accountType === "LIABILITY" && a.status === "ACTIVE" && !a.accountNumber.startsWith("VLT-")
      );
      setAccounts(activeAccs);
      if (activeAccs.length > 0 && !sourceAccountId) {
        setSourceAccountId(activeAccs[0].accountId || activeAccs[0].id || "");
      }
    } catch {
      setError("Failed to load savings vaults.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) fetchData();
  }, [user]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setSubmitting(true);
    try {
      await api.post("/vaults", {
        sourceAccountId,
        name: name.trim(),
        targetAmount: Number(targetAmount),
        targetDate: targetDate || null,
      });
      setSuccess("Savings vault created.");
      setName("");
      setTargetAmount("");
      setTargetDate("");
      setShowCreate(false);
      await fetchData();
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to create savings vault.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleFundAction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeAction) return;
    setError("");
    setSuccess("");
    setSubmitting(true);
    try {
      const { type, vault } = activeAction;
      await api.post(
        `/vaults/${vault.id}/${type}`,
        { amount: Number(actionAmount), accountId: vault.sourceAccountId },
        { headers: { "Idempotency-Key": generateUUID() } }
      );
      setSuccess(type === "deposit" ? "Funds moved into vault." : "Funds withdrawn to wallet.");
      setActiveAction(null);
      setActionAmount("");
      await fetchData();
    } catch (err: any) {
      setError(err?.response?.data?.message || "Vault transaction failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleLock = async (vault: SavingsVault) => {
    setError("");
    setSuccess("");
    try {
      await api.post(`/vaults/${vault.id}/toggle-lock`);
      setSuccess(vault.status === "LOCKED" ? "Vault unlocked." : "Vault locked.");
      await fetchData();
    } catch (err: any) {
      setError(err?.response?.data?.message || "Could not update vault lock state.");
    }
  };

  const handleClose = async (vault: SavingsVault) => {
    setError("");
    setSuccess("");
    try {
      await api.post(`/vaults/${vault.id}/close`, {}, { headers: { "Idempotency-Key": generateUUID() } });
      setSuccess("Vault closed and any remaining funds returned to your wallet.");
      await fetchData();
    } catch (err: any) {
      setError(err?.response?.data?.message || "Could not close vault.");
    }
  };

  if (authLoading || !user) {
    return (
      <div className="min-h-screen bg-[#04070f] flex items-center justify-center text-slate-400">
        <Loader2 className="w-6 h-6 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#04070f] text-slate-100">
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2.5">
              <PiggyBank className="w-6 h-6 text-blue-400" />
              Savings Vaults &amp; Goals
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Ring-fence funds into dedicated goal accounts backed by the double-entry ledger.
            </p>
          </div>
          <button
            onClick={() => setShowCreate((v) => !v)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-sm font-semibold text-white transition"
          >
            <Plus className="w-4 h-4" />
            New Vault
          </button>
        </div>

        {error && (
          <div className="flex items-center gap-2 p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {success && (
          <div className="flex items-center gap-2 p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        {showCreate && (
          <form onSubmit={handleCreate} className="p-6 rounded-2xl bg-[#0a101f] border border-white/[0.08] space-y-4">
            <h2 className="text-base font-semibold text-white">Create Savings Vault</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Funding Wallet</label>
                <select
                  value={sourceAccountId}
                  onChange={(e) => setSourceAccountId(e.target.value)}
                  required
                  className="w-full px-3 py-2.5 rounded-xl bg-[#04070f] border border-white/10 text-sm text-white"
                >
                  {accounts.map((acc) => {
                    const accId = acc.accountId || acc.id || "";
                    return (
                      <option key={accId} value={accId}>
                        {acc.accountName} ({acc.currency} {Number(acc.balance).toLocaleString()})
                      </option>
                    );
                  })}
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Goal Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Emergency Reserve"
                  required
                  className="w-full px-3 py-2.5 rounded-xl bg-[#04070f] border border-white/10 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Target Amount</label>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  value={targetAmount}
                  onChange={(e) => setTargetAmount(e.target.value)}
                  placeholder="5000.00"
                  required
                  className="w-full px-3 py-2.5 rounded-xl bg-[#04070f] border border-white/10 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Target Date (Optional)</label>
                <input
                  type="date"
                  value={targetDate}
                  onChange={(e) => setTargetDate(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#04070f] border border-white/10 text-sm text-white"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="px-4 py-2 rounded-xl border border-white/10 text-sm text-slate-300 hover:bg-white/5"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-sm font-semibold text-white disabled:opacity-50"
              >
                {submitting ? "Creating..." : "Create Vault"}
              </button>
            </div>
          </form>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-16 text-slate-400">
            <Loader2 className="w-6 h-6 animate-spin" />
          </div>
        ) : vaults.length === 0 ? (
          <div className="p-12 rounded-2xl bg-[#0a101f] border border-white/[0.07] text-center space-y-2">
            <Target className="w-8 h-8 text-slate-500 mx-auto" />
            <p className="text-slate-300 font-medium">No savings vaults yet</p>
            <p className="text-sm text-slate-500">Create a vault to start setting aside funds toward a target.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {vaults.map((vault) => (
              <div key={vault.id} className="p-5 rounded-2xl bg-[#0a101f] border border-white/[0.08] flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-semibold text-white">{vault.name}</h3>
                      <p className="text-xs text-slate-500 font-mono">{vault.vaultAccountNumber}</p>
                    </div>
                    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${STATUS_BADGE[vault.status] || STATUS_BADGE.ACTIVE}`}>
                      {vault.status}
                    </span>
                  </div>

                  <div>
                    <div className="flex items-baseline justify-between text-sm mb-1.5">
                      <span className="text-xl font-bold text-white">
                        {vault.currency} {Number(vault.currentBalance).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </span>
                      <span className="text-xs text-slate-400">
                        of {vault.currency} {Number(vault.targetAmount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-white/5 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-blue-500 to-emerald-400 transition-all"
                        style={{ width: `${Math.min(100, vault.progressPercent)}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[11px] text-slate-500 mt-1">
                      <span>{vault.progressPercent.toFixed(1)}% funded</span>
                      {vault.targetDate && <span>Target: {vault.targetDate}</span>}
                    </div>
                  </div>
                </div>

                {vault.status !== "CLOSED" && (
                  <div className="flex flex-wrap gap-2 pt-2 border-t border-white/[0.06]">
                    <button
                      onClick={() => { setActiveAction({ type: "deposit", vault }); setActionAmount(""); }}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 text-xs font-medium"
                    >
                      <ArrowDownToLine className="w-3.5 h-3.5" />
                      Deposit
                    </button>
                    <button
                      onClick={() => { setActiveAction({ type: "withdraw", vault }); setActionAmount(""); }}
                      disabled={vault.status === "LOCKED"}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-200 text-xs font-medium disabled:opacity-40"
                    >
                      <ArrowUpFromLine className="w-3.5 h-3.5" />
                      Withdraw
                    </button>
                    <button
                      onClick={() => handleToggleLock(vault)}
                      title={vault.status === "LOCKED" ? "Unlock vault" : "Lock vault"}
                      className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-amber-300"
                    >
                      {vault.status === "LOCKED" ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      onClick={() => handleClose(vault)}
                      disabled={vault.status === "LOCKED"}
                      title="Close vault"
                      className="p-1.5 rounded-lg bg-white/5 hover:bg-rose-500/20 text-rose-300 disabled:opacity-40"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {activeAction && (
          <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
            <form onSubmit={handleFundAction} className="w-full max-w-md p-6 rounded-2xl bg-[#0a101f] border border-white/10 space-y-4">
              <h3 className="text-base font-semibold text-white">
                {activeAction.type === "deposit" ? "Deposit to" : "Withdraw from"} {activeAction.vault.name}
              </h3>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Amount ({activeAction.vault.currency})</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={actionAmount}
                  onChange={(e) => setActionAmount(e.target.value)}
                  required
                  className="w-full px-3 py-2.5 rounded-xl bg-[#04070f] border border-white/10 text-sm text-white"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setActiveAction(null)}
                  className="px-4 py-2 rounded-xl border border-white/10 text-sm text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-sm font-semibold text-white disabled:opacity-50"
                >
                  {submitting ? "Processing..." : "Confirm"}
                </button>
              </div>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}
