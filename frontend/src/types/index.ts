export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  expiresIn: number;
  userId: string;
  email: string;
  role: string;
}

export interface UserProfile {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  kycTier: number;
  kycTierDescription: string;
  singleTransactionLimit: number;
  dailyLimit: number;
  dailyUsedToday: number;
  dailyRemainingToday: number;
  kycStatus: "PENDING" | "APPROVED" | "REJECTED";
  phoneNumber?: string;
  addressLine?: string;
  city?: string;
  country?: string;
  postalCode?: string;
  dateOfBirth?: string;
  createdAt?: string;
}

export interface AccountBalance {
  id?: string;
  accountId: string;
  accountNumber: string;
  accountName: string;
  accountType: "ASSET" | "LIABILITY" | "EQUITY" | "REVENUE" | "EXPENSE";
  currency: string;
  status: "ACTIVE" | "FROZEN" | "CLOSED";
  balance: number;
  totalDebits: number;
  totalCredits: number;
}

export interface TransferRequest {
  senderAccountId: string;
  recipientAccountId: string;
  amount: number;
  currency: string;
  fee?: number;
  description?: string;
}

export interface TransferResponse {
  reference: string;
  senderAccountId: string;
  recipientAccountId: string;
  amount: number;
  fee: number;
  currency: string;
  status: "PENDING" | "COMPLETED" | "FAILED" | "REVERSED";
  description: string;
  createdAt: string;
}

export interface TransactionRecord {
  id?: string;
  reference: string;
  description?: string;
  status?: string;
  amount: number | string;
  currency?: string;
  createdAt?: string;
}

export interface PayoutResponse {
  id: string;
  reference: string;
  accountId: string;
  accountNumber: string;
  amount: number;
  fee: number;
  currency: string;
  status: "PENDING_ESCROW" | "PROCESSING" | "COMPLETED" | "FAILED" | "REVERSED";
  destinationBankCode: string;
  destinationAccountNumber: string;
  destinationAccountName: string;
  failureReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface KycApplication {
  id: string;
  userId: string;
  userEmail: string;
  targetTier: number;
  idType: "PASSPORT" | "DRIVERS_LICENSE" | "NATIONAL_ID" | "BVN" | "RESIDENCE_PERMIT";
  idNumber: string;
  documentUrl?: string;
  status: "SUBMITTED" | "APPROVED" | "REJECTED";
  rejectionReason?: string;
  reviewedBy?: string;
  createdAt: string;
}

export interface ReconciliationRun {
  id: string;
  type: "INTERNAL_INTEGRITY" | "GATEWAY_SETTLEMENT";
  status: "RUNNING" | "PASSED" | "FAILED" | "ERROR";
  provider?: "STRIPE" | "PAYSTACK" | "FLUTTERWAVE";
  triggeredBy: string;
  totalDebits?: number;
  totalCredits?: number;
  externalTotal?: number;
  ledgerTotal?: number;
  recordsChecked?: number;
  discrepancyCount: number;
  errorMessage?: string;
  startedAt: string;
  completedAt?: string;
  discrepancies?: Array<{
    id: string;
    type: string;
    severity: "CRITICAL" | "HIGH" | "MEDIUM";
    reference?: string;
    expectedAmount?: number;
    actualAmount?: number;
    details: string;
    createdAt: string;
  }>;
}

export interface FxRate {
  sourceCurrency: string;
  targetCurrency: string;
  rate: number;
  inverseRate: number;
  timestamp: string;
}

export interface FxQuote {
  quoteId: string;
  sourceCurrency: string;
  targetCurrency: string;
  sourceAmount: number;
  targetAmount: number;
  exchangeRate: number;
  fee: number;
  expiresInSeconds: number;
  expiresAt: string;
}

export interface FxExchangeResult {
  transactionReference: string;
  sourceAccountId: string;
  targetAccountId: string;
  sourceAmount: number;
  targetAmount: number;
  sourceCurrency: string;
  targetCurrency: string;
  exchangeRate: number;
  fee: number;
  executedAt: string;
}

export interface VirtualCard {
  id: string;
  accountId: string;
  accountNumber: string;
  currency: string;
  cardholderName: string;
  maskedCardNumber: string;
  lastFour: string;
  expiryMonth: number;
  expiryYear: number;
  status: "ACTIVE" | "FROZEN" | "CANCELLED";
  cardBrand: "VISA" | "MASTERCARD";
  cardType: string;
  monthlyLimit: number;
  onlinePaymentsEnabled: boolean;
  internationalEnabled: boolean;
  createdAt: string;
}

export interface CardDetails {
  id: string;
  cardNumber: string;
  cvv: string;
  expiryMonth: number;
  expiryYear: number;
  cardholderName: string;
}

export interface VirtualAccount {
  id: string;
  accountId: string;
  walletAccountNumber: string;
  currency: string;
  accountNumber: string;
  accountName: string;
  bankName: string;
  routingNumber: string | null;
  sortCode: string | null;
  iban: string | null;
  bicSwift: string | null;
  status: "ACTIVE" | "SUSPENDED" | "CLOSED";
  provider: string;
  createdAt: string;
  updatedAt: string;
}

export interface VirtualAccountDepositResult {
  transactionReference: string;
  virtualAccountId: string;
  walletAccountId: string;
  virtualAccountNumber: string;
  currency: string;
  amount: number;
  newWalletBalance: number;
  senderName: string;
  narration: string;
  creditedAt: string;
}

export interface RecurringTransfer {
  id: string;
  senderAccountId: string;
  senderAccountNumber: string;
  recipientAccountId: string;
  recipientAccountNumber: string;
  recipientAccountName: string;
  amount: number;
  currency: string;
  description: string;
  frequency: "DAILY" | "WEEKLY" | "BIWEEKLY" | "MONTHLY";
  status: "ACTIVE" | "PAUSED" | "COMPLETED" | "CANCELLED";
  nextRunAt: string;
  endDate: string | null;
  lastRunAt: string | null;
  lastTransactionReference: string | null;
  lastFailureReason: string | null;
  executionCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentRequest {
  id: string;
  requestCode: string;
  requesterUserId: string;
  requesterName: string;
  requesterAccountId: string;
  requesterAccountNumber: string;
  payerUserId: string | null;
  payerEmail: string | null;
  amount: number;
  currency: string;
  description: string;
  status: "PENDING" | "PAID" | "DECLINED" | "CANCELLED" | "EXPIRED";
  transactionReference: string | null;
  expiresAt: string | null;
  paidAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export type VaultStatus = "ACTIVE" | "LOCKED" | "COMPLETED" | "CLOSED";

export interface SavingsVault {
  id: string;
  sourceAccountId: string;
  sourceAccountNumber: string;
  vaultAccountId: string;
  vaultAccountNumber: string;
  name: string;
  currency: string;
  targetAmount: number;
  currentBalance: number;
  progressPercent: number;
  targetDate: string | null;
  status: VaultStatus;
  createdAt: string;
  updatedAt: string;
}

