import type { ServiceModule } from "../types/status";
import { formatMetricValue, getStatusLabel } from "../utils/status";

interface StatusCardProps {
  module: ServiceModule;
}

export function StatusCard({ module }: StatusCardProps) {
  const metricEntries = Object.entries(module.metrics).slice(0, 4);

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
        {module.history.length > 0 ? (
          module.history.map((record) => (
            <span
              key={`${module.id}-${record.index}`}
              className={`history-bar__item history-bar__item--${record.status}`}
              title={record.label ?? `状态片段 ${record.index + 1}`}
            />
          ))
        ) : (
          <p className="empty-history">暂无历史数据</p>
        )}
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
