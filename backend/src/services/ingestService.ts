import { SERVICE_MODULE_IDS, type MetricIngestEvent, type ReplayStatus, type RealtimeSnapshot, type RuntimeMode, type ServiceModuleId } from "../types/status.js";
import { RealtimeStateStore } from "../storage/realtimeStateStore.js";
import { StatusAggregator } from "./statusAggregator.js";
import { StreamBroker } from "./streamBroker.js";

const PERCENTAGE_KEYS = new Set(["successRate", "disconnectRate", "paymentSuccessRate"]);

const NUMERIC_KEYS = [
  "onlineUsers",
  "qps",
  "successRate",
  "avgLatencyMs",
  "p95LatencyMs",
  "disconnectRate",
  "roomCount",
  "matchCount",
  "paymentSuccessRate"
] as const;

export class IngestService {
  constructor(
    private readonly store: RealtimeStateStore,
    private readonly aggregator: StatusAggregator,
    private readonly broker: StreamBroker
  ) {}

  getSnapshot(): RealtimeSnapshot {
    return this.store.getSnapshot();
  }

  ingestEvent(
    payload: MetricIngestEvent,
    options: {
      mode?: RuntimeMode;
      publish?: boolean;
    } = {}
  ): RealtimeSnapshot {
    const normalizedPayload = normalizeMetricIngestEvent(payload);
    validateMetricIngestEvent(normalizedPayload);

    const previousSnapshot = this.store.getSnapshot();
    const nextSnapshot = this.aggregator.applyEvent(previousSnapshot, normalizedPayload, {
      mode: options.mode ?? previousSnapshot.mode
    });

    this.store.setSnapshot(nextSnapshot);

    if (options.publish !== false) {
      this.broker.publishSnapshot(nextSnapshot);
    }

    return nextSnapshot;
  }

  setReplayStatus(replay: ReplayStatus | null, mode: RuntimeMode): RealtimeSnapshot {
    const previousSnapshot = this.store.getSnapshot();
    const nextSnapshot = this.aggregator.applyReplayStatus(previousSnapshot, replay, mode);
    this.store.setSnapshot(nextSnapshot);
    this.broker.publishSnapshot(nextSnapshot);
    return nextSnapshot;
  }
}

export function validateMetricIngestEvent(payload: MetricIngestEvent): void {
  if (!payload.eventId?.trim()) {
    throw new Error("eventId 不能为空");
  }

  if (!isServiceModuleId(payload.moduleId)) {
    throw new Error("moduleId 不合法");
  }

  if (!payload.timestamp || Number.isNaN(new Date(payload.timestamp).getTime())) {
    throw new Error("timestamp 不合法");
  }

  if (payload.sourceMode !== "live" && payload.sourceMode !== "replay") {
    throw new Error("sourceMode 不合法");
  }

  const presentNumericKeys = NUMERIC_KEYS.filter((key) => payload[key] !== undefined);

  if (presentNumericKeys.length === 0) {
    throw new Error("至少需要一个指标字段");
  }

  presentNumericKeys.forEach((key) => {
    const value = payload[key];

    if (typeof value !== "number" || Number.isNaN(value) || value < 0) {
      throw new Error(`${key} 必须为非负数`);
    }

    if (PERCENTAGE_KEYS.has(key) && value > 100) {
      throw new Error(`${key} 必须在 0 到 100 之间`);
    }
  });
}

function normalizeMetricIngestEvent(payload: MetricIngestEvent): MetricIngestEvent {
  return {
    ...payload,
    timestamp: normalizeTimestamp(payload.timestamp)
  };
}

function normalizeTimestamp(input: string): string {
  const parsed = new Date(input);

  if (Number.isNaN(parsed.getTime())) {
    return input;
  }

  const now = Date.now();
  const maxFutureSkewMs = 3000;

  if (parsed.getTime() > now + maxFutureSkewMs) {
    return new Date(now).toISOString();
  }

  return parsed.toISOString();
}

function isServiceModuleId(value: string): value is ServiceModuleId {
  return SERVICE_MODULE_IDS.includes(value as ServiceModuleId);
}
