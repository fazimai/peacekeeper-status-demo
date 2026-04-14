import type {
  ReplayStatus,
  RuntimeMode,
  StatusSummary,
  StreamConnectionStatus
} from "../types/status";
import {
  formatMetricValue,
  getConnectionLabel,
  getStatusLabel
} from "../utils/status";

interface StatusHeaderProps {
  summary: StatusSummary;
  mode: RuntimeMode;
  replay: ReplayStatus | null;
  connectionStatus: StreamConnectionStatus;
  streamError: string | null;
}

const METRIC_LABELS = [
  ["onlineUsers", "在线人数"],
  ["qps", "QPS"],
  ["successRate", "接口成功率"],
  ["avgLatencyMs", "平均延迟"],
  ["p95LatencyMs", "P95 延迟"],
  ["disconnectRate", "掉线率"],
  ["roomCount", "房间数"],
  ["matchCount", "对局数"],
  ["paymentSuccessRate", "支付成功率"]
] as const;

export function StatusHeader({
  summary,
  mode,
  replay,
  connectionStatus,
  streamError
}: StatusHeaderProps) {
  return (
    <header className="status-header">
      <div>
        <p className="eyebrow">Peacekeeper Elite Realtime Status</p>
        <h1>和平精英游戏状态</h1>
        <p className={`status-pill status-pill--${summary.status}`}>
          {getStatusLabel(summary.status)}
        </p>
        <p className="header-message">{summary.message}</p>
      </div>

      <div className="header-meta">
        <span className={`source-tag source-tag--${mode}`}>
          {mode === "replay" ? "样例顺序回放" : "真实写入模式"}
        </span>
        <span className={`source-tag source-tag--connection-${connectionStatus}`}>
          SSE {getConnectionLabel(connectionStatus)}
        </span>
        {replay ? (
          <span className="source-tag source-tag--replay">
            回放 {getReplayLabel(replay)} {replay.currentStep}/{replay.totalSteps}
          </span>
        ) : null}
        <span>最近更新时间</span>
        <strong>{summary.updatedAt}</strong>
      </div>

      <div className="summary-metrics" aria-label="核心指标摘要">
        {METRIC_LABELS.map(([key, label]) => (
          <div key={key} className="summary-metric">
            <span>{label}</span>
            <strong>{formatMetricValue(key, summary.metrics[key])}</strong>
          </div>
        ))}
      </div>

      {streamError ? (
        <p className="stream-alert" role="status">
          {streamError}
        </p>
      ) : null}
    </header>
  );
}

function getReplayLabel(replay: ReplayStatus): string {
  switch (replay.state) {
    case "idle":
      return "待启动";
    case "running":
      return "进行中";
    case "completed":
      return "已完成";
    case "stopped":
      return "已停止";
    default:
      return replay.state;
  }
}
