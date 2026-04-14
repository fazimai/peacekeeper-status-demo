import type { RealtimeSnapshot, ServiceModule, StatusLevel, StatusRecord, StreamEnvelope } from "../types/status";

const STATUS_PRIORITY: Record<StatusLevel, number> = {
  normal: 0,
  warning: 1,
  critical: 2
};

export function isStatusLevel(value: string): value is StatusLevel {
  return value === "normal" || value === "warning" || value === "critical";
}

export function validateHistory(records: StatusRecord[]): StatusRecord[] {
  return records.map((record, index) => {
    if (!isStatusLevel(record.status)) {
      throw new Error(`history[${index}] 的 status 不合法`);
    }

    if (!Number.isInteger(record.index) || record.index < 0) {
      throw new Error(`history[${index}] 的 index 不合法`);
    }

    return record;
  });
}

export function validateModule(module: ServiceModule): ServiceModule {
  if (!module.id.trim()) {
    throw new Error("module.id 不能为空");
  }

  if (!module.name.trim()) {
    throw new Error("module.name 不能为空");
  }

  if (!isStatusLevel(module.status)) {
    throw new Error(`module ${module.id} 的 status 不合法`);
  }

  if (!module.summary.trim()) {
    throw new Error(`module ${module.id} 的 summary 不能为空`);
  }

  return {
    ...module,
    history: validateHistory(module.history),
    metrics: module.metrics ?? {}
  };
}

export function validateSnapshot(snapshot: RealtimeSnapshot): RealtimeSnapshot {
  if (!snapshot.summary?.updatedAt) {
    throw new Error("snapshot.summary.updatedAt 不能为空");
  }

  if (!Array.isArray(snapshot.modules) || snapshot.modules.length === 0) {
    throw new Error("snapshot.modules 不能为空");
  }

  return {
    ...snapshot,
    modules: snapshot.modules.map(validateModule)
  };
}

export function parseStreamEnvelope(raw: string): StreamEnvelope {
  const envelope = JSON.parse(raw) as StreamEnvelope;

  if (!envelope.event) {
    throw new Error("stream event 缺少 event 字段");
  }

  return envelope;
}

export function formatMetricValue(key: string, value: number | undefined): string {
  if (value === undefined || Number.isNaN(value)) {
    return "--";
  }

  switch (key) {
    case "onlineUsers":
    case "roomCount":
    case "matchCount":
      return value.toLocaleString("zh-CN");
    case "qps":
      return `${value.toFixed(0)} req/s`;
    case "successRate":
    case "disconnectRate":
    case "paymentSuccessRate":
      return `${value.toFixed(2)}%`;
    case "avgLatencyMs":
    case "p95LatencyMs":
      return `${value.toFixed(0)} ms`;
    default:
      return value.toString();
  }
}

export function getStatusLabel(status: StatusLevel): string {
  switch (status) {
    case "normal":
      return "正常";
    case "warning":
      return "警告";
    case "critical":
      return "异常";
    default:
      return "未知";
  }
}

export function getConnectionLabel(status: "idle" | "connecting" | "open" | "error" | "closed"): string {
  switch (status) {
    case "idle":
      return "未连接";
    case "connecting":
      return "连接中";
    case "open":
      return "已连接";
    case "error":
      return "连接异常";
    case "closed":
      return "连接关闭";
    default:
      return "未知";
  }
}

export function getOverallStatus(modules: ServiceModule[]): StatusLevel {
  if (modules.length === 0) {
    return "warning";
  }

  return modules.reduce<StatusLevel>((current, module) => {
    return STATUS_PRIORITY[module.status] > STATUS_PRIORITY[current]
      ? module.status
      : current;
  }, "normal");
}
