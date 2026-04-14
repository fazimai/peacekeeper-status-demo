export type StatusLevel = "normal" | "warning" | "critical";

export type RuntimeMode = "live" | "replay" | "mock";

export type ReplayState = "idle" | "running" | "completed" | "stopped";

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

export interface MetricIngestEvent {
  eventId: string;
  moduleId: ServiceModuleId;
  timestamp: string;
  sourceMode: "live" | "replay";
  onlineUsers?: number;
  qps?: number;
  successRate?: number;
  avgLatencyMs?: number;
  p95LatencyMs?: number;
  disconnectRate?: number;
  roomCount?: number;
  matchCount?: number;
  paymentSuccessRate?: number;
}

export interface ReplayStep {
  stepId: string;
  offsetMs: number;
  note?: string;
  events: MetricIngestEvent[];
}

export interface ReplayScript {
  scriptId: string;
  name: string;
  description: string;
  stepIntervalMs: number;
  steps: ReplayStep[];
}

export const SERVICE_MODULE_IDS = [
  "login",
  "lobby",
  "matchmaking",
  "battle",
  "voice",
  "payment"
] as const;

export type ServiceModuleId = (typeof SERVICE_MODULE_IDS)[number];
