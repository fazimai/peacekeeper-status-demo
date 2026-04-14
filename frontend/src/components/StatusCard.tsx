import type { ServiceModule, StatusRecord } from "../types/status";
import { formatMetricValue, getStatusLabel } from "../utils/status";

interface StatusCardProps {
  module: ServiceModule;
}

const HISTORY_SLOTS = 20;

export function StatusCard({ module }: StatusCardProps) {
  const metricEntries = Object.entries(module.metrics).slice(0, 4);
  const historyItems = buildHistorySlots(module.history);

  return (
    <article className="status-card">
      <div className="status-card__header">
        <div>
          <h2>{module.name}</h2>
          <p className="status-card__summary">{module.summary}</p>
        </div>
        <span className={`status-badge status-badge--${module.status}`}>
          {getStatusLabel(module.status)}
        </span>
      </div>

      <div className="history-bar" aria-label={`${module.name} 最近状态历史`}>
        {historyItems.map((item, index) => (
          <span
            key={`${module.id}-${index}-${item.kind}`}
            className={
              item.kind === "empty"
                ? "history-bar__item history-bar__item--empty"
                : `history-bar__item history-bar__item--${item.record.status}`
            }
            title={item.kind === "empty" ? "暂无历史片段" : item.record.label ?? `状态片段 ${index + 1}`}
          />
        ))}
      </div>

      <div className="status-card__timeline">
        <span>最近 20 个片段</span>
        <span>{module.updatedAt}</span>
      </div>

      {metricEntries.length > 0 ? (
        <div className="module-metrics">
          {metricEntries.map(([key, value]) => (
            <div key={`${module.id}-${key}`} className="module-metric">
              <span>{getMetricLabel(key)}</span>
              <strong>{formatMetricValue(key, value)}</strong>
            </div>
          ))}
        </div>
      ) : null}
    </article>
  );
}

function buildHistorySlots(history: StatusRecord[]) {
  const normalizedHistory = history.slice(-HISTORY_SLOTS);
  const emptyCount = Math.max(0, HISTORY_SLOTS - normalizedHistory.length);

  return [
    ...Array.from({ length: emptyCount }, () => ({ kind: "empty" as const })),
    ...normalizedHistory.map((record) => ({
      kind: "record" as const,
      record
    }))
  ];
}

function getMetricLabel(key: string): string {
  switch (key) {
    case "qps":
      return "QPS";
    case "successRate":
      return "接口成功率";
    case "avgLatencyMs":
      return "平均延迟";
    case "p95LatencyMs":
      return "P95 延迟";
    case "onlineUsers":
      return "在线人数";
    case "disconnectRate":
      return "掉线率";
    case "roomCount":
      return "房间数";
    case "matchCount":
      return "对局数";
    case "paymentSuccessRate":
      return "支付成功率";
    default:
      return key;
  }
}
