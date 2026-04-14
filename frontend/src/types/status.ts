export type StatusLevel = "normal" | "warning" | "critical";

export type RuntimeMode = "live" | "replay" | "mock";

export type ReplayState = "idle" | "running" | "completed" | "stopped";

export type StreamConnectionStatus = "idle" | "connecting" | "open" | "error" | "closed";

export interface SummaryMetrics {
  onlineUsers: number;
  qps: number;
  successRate: number;
  avgLatencyMs: number;
  p95LatencyMs: number;
  disconnectRate: number;
  roomCount: number;
  matchCount: number;
  paymentSuccessRate: number;
}

export interface ModuleMetrics {
  qps?: number;
  successRate?: number;
  avgLatencyMs?: number;
  p95LatencyMs?: number;
  onlineUsers?: number;
  disconnectRate?: number;
  roomCount?: number;
  matchCount?: number;
  paymentSuccessRate?: number;
}

export interface StatusRecord {
  index: number;
  status: StatusLevel;
  label?: string;
}

export interface ServiceModule {
  id: string;
  name: string;
  status: StatusLevel;
  summary: string;
  history: StatusRecord[];
  metrics: ModuleMetrics;
  updatedAt: string;
}

export interface StatusSummary {
  status: StatusLevel;
  message: string;
  updatedAt: string;
  metrics: SummaryMetrics;
}

export interface ReplayStatus {
  scriptId: string;
  name: string;
  state: ReplayState;
  currentStep: number;
  totalSteps: number;
  loop: boolean;
  speed: number;
}

export interface RealtimeSnapshot {
  summary: StatusSummary;
  modules: ServiceModule[];
  updatedAt: string;
  mode: RuntimeMode;
  sequence: number;
  replay: ReplayStatus | null;
}

export interface StreamEnvelope {
  event: "snapshot" | "heartbeat" | "error";
  sequence: number;
  sentAt: string;
  payload?: RealtimeSnapshot;
  message?: string;
}
