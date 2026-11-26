import axios, { AxiosRequestConfig, AxiosResponse } from "axios";
import { ReconciliationRun } from "@/types";
import {
  buildDemoFxQuote,
  createInitialDemoStore,
  DEMO_USERS,
  DemoStore,
} from "./demoData";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080/api/v1";

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 4500,
});

// In-memory demo store for seamless preview when backend is offline
let memoryStore: DemoStore | null = null;

function getDemoStore(): DemoStore {
  if (!memoryStore) {
    const savedRole =
      typeof window !== "undefined" && localStorage.getItem("demoRole") === "admin"
        ? "admin"
        : "user";
    memoryStore = createInitialDemoStore(savedRole);
  }
  return memoryStore;
}

export function resetDemoStore(role: "user" | "admin") {
  memoryStore = createInitialDemoStore(role);
  if (typeof window !== "undefined") {
    localStorage.setItem("demoMode", "true");
    localStorage.setItem("demoRole", role);
    localStorage.setItem("accessToken", `demo-jwt-${role}`);
    localStorage.setItem("refreshToken", `demo-refresh-${role}`);
  }
}

export function isDemoModeActive(): boolean {
  if (typeof window === "undefined") return false;
  return localStorage.getItem("demoMode") === "true";
}

function makeResponse<T>(config: AxiosRequestConfig, data: T, status = 200): AxiosResponse<T> {
  return {
    data,
    status,
    statusText: "OK",
    headers: {},
    config: config as any,
  };
}

function handleDemoRequest(config: AxiosRequestConfig): AxiosResponse<any> {
  const url = (config.url || "").replace(API_BASE_URL, "");
  const method = (config.method || "get").toLowerCase();
  const body =
    typeof config.data === "string"
      ? (() => {
          try {
            return JSON.parse(config.data);
          } catch {
            return {};
          }
        })()
      : config.data || {};
  const store = getDemoStore();

  // Auth endpoints
  if (url.startsWith("/auth/login") && method === "post") {
    const role: "user" | "admin" = body.email?.includes("admin") ? "admin" : "user";
    resetDemoStore(role);
    const profile = DEMO_USERS[role];
    return makeResponse(config, {
      accessToken: `demo-jwt-${role}`,
      refreshToken: `demo-refresh-${role}`,
      tokenType: "Bearer",
      expiresIn: 86400,
      userId: profile.id,
      email: profile.email,
      role: profile.role,
    });
  }

  if (url.startsWith("/auth/register") && method === "post") {
    resetDemoStore("user");
    const profile = {
      ...DEMO_USERS.user,
      firstName: body.firstName || "Alex",
      lastName: body.lastName || "Mercer",
      email: body.email || "alex.mercer@fintech.com",
    };
    return makeResponse(config, {
      accessToken: "demo-jwt-user",
      refreshToken: "demo-refresh-user",
      tokenType: "Bearer",
      expiresIn: 86400,
      userId: profile.id,
      email: profile.email,
      role: profile.role,
    });
  }

  if (url.startsWith("/users/me")) {
    return makeResponse(config, DEMO_USERS[store.role]);
  }

  // Accounts & Ledger
  if (url.startsWith("/accounts/user/")) {
    return makeResponse(config, store.accounts);
  }

  if (url.startsWith("/accounts") && method === "post") {
    const curr = body.currency || "GBP";
    const created = {
      id: `acc-${curr.toLowerCase()}-${Date.now().toString().slice(-4)}`,
      accountId: `acc-${curr.toLowerCase()}-${Date.now().toString().slice(-4)}`,
      accountNumber: `FC-${curr}-${Math.floor(1000000 + Math.random() * 8999999)}`,
      accountName: `${curr} Operating Wallet`,
      accountType: "ASSET" as const,
      currency: curr,
      status: "ACTIVE" as const,
      balance: 0,
      totalDebits: 0,
      totalCredits: 0,
    };
    store.accounts.push(created);
    return makeResponse(config, created, 201);
  }

  if (url.startsWith("/ledger/integrity-check")) {
    return makeResponse(config, { healthy: true });
  }

  // Transactions
  if (url.startsWith("/transactions/user/")) {
    return makeResponse(config, store.transactions);
  }

  if (url.includes("/statement")) {
    const csv = [
      "Reference,Description,Status,Currency,Amount,Timestamp",
      ...store.transactions.map(
        (t) =>
          `${t.reference},"${t.description || ""}",${t.status || "COMPLETED"},${t.currency || "USD"},${t.amount},${t.createdAt || ""}`
      ),
    ].join("\n");
    return makeResponse(config, new Blob([csv], { type: "text/csv" }));
  }

  if (url.startsWith("/transactions/deposit") && method === "post") {
    const amt = Number(body.amount || 0);
    const target = store.accounts.find((a) => a.id === body.accountId || a.accountId === body.accountId) || store.accounts[0];
    if (target) {
      target.balance = Number((target.balance + amt).toFixed(2));
      target.totalCredits = Number((target.totalCredits + amt).toFixed(2));
    }
    const tx = {
      id: `tx-${Date.now()}`,
      reference: `TXN-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 8999)}D`,
      description: body.description || "Direct Wallet Top-up Deposit",
      status: "COMPLETED",
      amount: amt,
      currency: target?.currency || "USD",
      createdAt: new Date().toISOString(),
    };
    store.transactions.unshift(tx);
    return makeResponse(config, tx, 201);
  }

  if (url.startsWith("/transactions/transfer") && method === "post") {
    const amt = Number(body.amount || 0);
    const sender = store.accounts.find((a) => a.id === body.senderAccountId || a.accountId === body.senderAccountId) || store.accounts[0];
    if (sender) {
      sender.balance = Number(Math.max(0, sender.balance - amt).toFixed(2));
      sender.totalDebits = Number((sender.totalDebits + amt).toFixed(2));
    }
    const ref = `TXN-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 8999)}T`;
    store.transactions.unshift({
      id: `tx-${Date.now()}`,
      reference: ref,
      description: body.description || `P2P Transfer to ${body.recipientAccountId}`,
      status: "COMPLETED",
      amount: -amt,
      currency: sender?.currency || "USD",
      createdAt: new Date().toISOString(),
    });
    return makeResponse(config, {
      reference: ref,
      senderAccountId: sender?.id,
      recipientAccountId: body.recipientAccountId,
      amount: amt,
      fee: 0,
      currency: sender?.currency || "USD",
      status: "COMPLETED",
      description: body.description || "Instant P2P Transfer",
      createdAt: new Date().toISOString(),
    });
  }

  // FX
  if (url.startsWith("/fx/rates")) {
    return makeResponse(config, store.fxRates);
  }
  if (url.startsWith("/fx/quote") && method === "post") {
    return makeResponse(
      config,
      buildDemoFxQuote(body.sourceCurrency, body.targetCurrency, Number(body.sourceAmount || 100), store.fxRates)
    );
  }
  if (url.startsWith("/fx/exchange") && method === "post") {
    const src = store.accounts.find((a) => a.id === body.sourceAccountId || a.accountId === body.sourceAccountId);
    const dst = store.accounts.find((a) => a.id === body.targetAccountId || a.accountId === body.targetAccountId);
    const amt = Number(body.sourceAmount || 100);
    const q = buildDemoFxQuote(src?.currency || "USD", dst?.currency || "EUR", amt, store.fxRates);
    if (src) src.balance = Number(Math.max(0, src.balance - amt).toFixed(2));
    if (dst) dst.balance = Number((dst.balance + q.targetAmount).toFixed(2));
    const ref = `FX-${Math.floor(100000 + Math.random() * 899999)}`;
    store.transactions.unshift({
      id: `tx-${Date.now()}`,
      reference: ref,
      description: `FX Swap ${q.sourceCurrency} → ${q.targetCurrency} @ ${q.exchangeRate}`,
      status: "COMPLETED",
      amount: -amt,
      currency: q.sourceCurrency,
      createdAt: new Date().toISOString(),
    });
    return makeResponse(config, {
      transactionReference: ref,
      sourceAccountId: body.sourceAccountId,
      targetAccountId: body.targetAccountId,
      sourceAmount: amt,
      targetAmount: q.targetAmount,
      sourceCurrency: q.sourceCurrency,
      targetCurrency: q.targetCurrency,
      exchangeRate: q.exchangeRate,
      fee: q.fee,
      executedAt: new Date().toISOString(),
    });
  }

  // Cards
  if (url === "/cards/me") {
    return makeResponse(config, store.cards);
  }
  if (url.match(/^\/cards\/[^/]+\/details$/)) {
    const id = url.split("/")[2];
    return makeResponse(config, store.cardDetails[id] || store.cardDetails["card-01"]);
  }
  if (url.match(/^\/cards\/[^/]+\/status$/) && method === "patch") {
    const id = url.split("/")[2];
    const card = store.cards.find((c) => c.id === id);
    if (card) card.status = body.status;
    return makeResponse(config, card);
  }
  if (url === "/cards" && method === "post") {
    const last4 = String(Math.floor(1000 + Math.random() * 8999));
    const newCard = {
      id: `card-${Date.now()}`,
      accountId: body.accountId || store.accounts[0]?.id,
      accountNumber: store.accounts[0]?.accountNumber || "FC-USD-8842019",
      currency: "USD",
      cardholderName: (body.cardholderName || "JOHN DOE").toUpperCase(),
      maskedCardNumber: `${body.cardBrand === "MASTERCARD" ? "5412" : "4532"} •••• •••• ${last4}`,
      lastFour: last4,
      expiryMonth: 11,
      expiryYear: 2030,
      status: "ACTIVE" as const,
      cardBrand: (body.cardBrand || "VISA") as "VISA" | "MASTERCARD",
      cardType: "VIRTUAL_DEBIT",
      monthlyLimit: Number(body.monthlyLimit || 5000),
      onlinePaymentsEnabled: true,
      internationalEnabled: true,
      createdAt: new Date().toISOString(),
    };
    store.cards.push(newCard);
    store.cardDetails[newCard.id] = {
      id: newCard.id,
      cardNumber: `${body.cardBrand === "MASTERCARD" ? "5412" : "4532"} 8812 4019 ${last4}`,
      cvv: String(Math.floor(100 + Math.random() * 899)),
      expiryMonth: 11,
      expiryYear: 2030,
      cardholderName: newCard.cardholderName,
    };
    return makeResponse(config, newCard, 201);
  }

  // Virtual Accounts, Recurring, Requests, Payouts, KYC, Admin
  if (url.startsWith("/virtual-accounts")) {
    return makeResponse(config, method === "get" ? store.virtualAccounts : store.virtualAccounts[0]);
  }
  if (url.startsWith("/recurring-transfers")) {
    return makeResponse(config, method === "get" ? store.recurringTransfers : store.recurringTransfers[0]);
  }
  if (url.startsWith("/payment-requests")) {
    return makeResponse(config, method === "get" ? store.paymentRequests : store.paymentRequests[0]);
  }
  if (url.startsWith("/payouts")) {
    if (method === "post") {
      const po = {
        id: `po-${Date.now()}`,
        reference: `PO-${Date.now().toString().slice(-6)}`,
        accountId: body.accountId || store.accounts[0]?.id,
        accountNumber: store.accounts[0]?.accountNumber || "FC-USD-8842019",
        amount: Number(body.amount || 100),
        fee: 2.0,
        currency: body.currency || "USD",
        status: "PROCESSING" as const,
        destinationBankCode: body.destinationBankCode || "021000021",
        destinationAccountNumber: body.destinationAccountNumber || "****4921",
        destinationAccountName: body.destinationAccountName || "External Checking",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      store.payouts.unshift(po);
      return makeResponse(config, po, 201);
    }
    return makeResponse(config, store.payouts);
  }
  if (url.startsWith("/kyc")) {
    return makeResponse(config, method === "get" ? store.kycApplications : store.kycApplications[0]);
  }
  if (url.startsWith("/admin/reconciliation")) {
    if (method === "post") {
      const run: ReconciliationRun = {
        id: `rec-run-${Date.now()}`,
        type: "INTERNAL_INTEGRITY",
        status: "PASSED",
        triggeredBy: "ADMIN_MANUAL",
        totalDebits: 1482910.45,
        totalCredits: 1482910.45,
        recordsChecked: 14281,
        discrepancyCount: 0,
        startedAt: new Date().toISOString(),
        completedAt: new Date().toISOString(),
      };
      store.reconciliationRuns.unshift(run);
      return makeResponse(config, run);
    }
    return makeResponse(config, store.reconciliationRuns);
  }
  if (url.startsWith("/admin")) {
    return makeResponse(config, []);
  }

  return makeResponse(config, []);
}

// Attach JWT access token or short-circuit in Demo Sandbox mode
api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("accessToken");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    if (isDemoModeActive()) {
      config.adapter = async () => handleDemoRequest(config);
    }
  }
  return config;
});

// Fallback automatically to Demo Sandbox if backend is unreachable
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isNetworkError = !error.response && (error.code === "ERR_NETWORK" || error.message === "Network Error" || error.code === "ECONNABORTED");
    if (isNetworkError && typeof window !== "undefined" && error.config) {
      return Promise.resolve(handleDemoRequest(error.config));
    }
    return Promise.reject(error);
  }
);

// Generate a random UUIDv4 for Idempotency-Key
export function generateUUID(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}
