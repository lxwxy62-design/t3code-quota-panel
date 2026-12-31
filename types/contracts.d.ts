export interface QuotaWindow {
  id: string;
  kind: "session" | "daily" | "weekly" | "monthly" | "other" | string;
  label: string;
  usedPercent: number | null;
  resetsAt?: string | null;
}

export interface RelayError {
  status: number;
  code: string;
  retryAfterSec: number;
}

export interface RelayMetric {
  latencyMs: number;
  lastOkAt: number;
}

export interface RelayConfig {
  id: string;
  slug?: string;
  label: string;
  protocol: string;
  carrier?: string;
  baseURL?: string;
  apiKeyEnv?: string;
  secretRef?: string;
  headers?: Record<string, string>;
  userId?: string | number;
  userIdHeader?: string;
  quotaPerUnit?: number;
  unit?: string;
  endpoint?: string;
  balancePath?: string;
  totalPath?: string;
  usedPath?: string;
  divisor?: number;
  warnBelow?: number | null;
  hotBelow?: number | null;
  budgetTotal?: number | null;
  budgetStart?: string;
  budgetProvider?: string;
  budgetCycle?: "none" | "monthly";
  budgetResetDay?: number;
  budgetCalibratedBalance?: number | null;
  budgetCalibratedAt?: string;
}

export interface HealthSummary {
  ok: boolean;
  statusAt: number | null;
  ageSec: number | null;
  stale: boolean;
  result: string | null;
  sources: string[];
  staleFallback: string[];
  relayErrors: Record<string, RelayError>;
  relayMetrics: Record<string, RelayMetric>;
  dshAttempts: number;
  relayCount: number;
  vaultBackend: "dpapi" | "keychain" | "libsecret" | "file-0600" | string;
}

export interface ProbeResult {
  ok: boolean;
  status: number;
  protocol?: string;
  endpoint?: string;
  latencyMs?: number;
  code: string;
  unlimited?: boolean;
  balance?: number | null;
  unit?: string;
  label?: string;
  labelEn?: string;
  message: string;
  messageEn: string;
}

export interface BridgeCarrierPulse {
  updatedAt: number;
  carriers: Record<string, { remPct: number; label: string }>;
  bestAlternative: { id: string; label: string; remPct: number } | null;
}

declare global {
  const PROTOCOL_SPECS: {
    knownProtocols: string[];
    aliases: Record<string, string>;
    hostRules: [string, string][];
    statusPriority: Record<string, number>;
    endpoints: Record<string, [string, string][]>;
  };
  const JADE_PANEL_CSS: string;
  const JADE_PANEL_VERSION: string;
  const JADE_SERVER_VERSION: string;
  const host: any;
  interface Window {
    __t3xCarrierPulse?: BridgeCarrierPulse;
    __t3xQuotaSyncCount?: number;
  }
}
