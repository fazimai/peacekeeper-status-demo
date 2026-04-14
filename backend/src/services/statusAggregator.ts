import type {
  MetricIngestEvent,
  ModuleMetrics,
  ReplayStatus,
  RealtimeSnapshot,
  RuntimeMode,
  ServiceModule,
  ServiceModuleId,
  StatusLevel,
  SummaryMetrics
} from "../types/status.js";

const MODULE_DEFINITIONS: ReadonlyArray<{ id: ServiceModuleId; name: string }> = [
  { id: "login", name: "登录服务" },
  { id: "lobby", name: "大厅服务" },
  { id: "matchmaking", name: "匹配服务" },
  { id: "battle", name: "对局服务" },
  { id: "voice", name: "语音服务" },
  { id: "payment", name: "支付服务" }
];

export class StatusAggregator {
  constructor(private readonly historyLimit = 20) {}

  createInitialSnapshot(mode: RuntimeMode, replay: ReplayStatus | null = null): RealtimeSnapshot {
    const updatedAt = new Date().toISOString();
    const modules = MODULE_DEFINITIONS.map((definition) => ({
      id: definition.id,
      name: definition.name,
      status: "warning" as StatusLevel,
      summary: "等待实时数据",
      history: [],
      metrics: {},
      updatedAt: formatDisplayTime(updatedAt)
    }));

    return {
      summary: {
        status: "warning",
        message: "等待实时数据接入",
        updatedAt: formatDisplayTime(updatedAt),
        metrics: createEmptySummaryMetrics()
      },
      modules,
      updatedAt,
      mode,
      sequence: 0,
      replay
    };
  }

  applyEvent(
    previousSnapshot: RealtimeSnapshot,
    event: MetricIngestEvent,
    options: {
      mode?: RuntimeMode;
      replay?: ReplayStatus | null;
    } = {}
  ): RealtimeSnapshot {
    const updatedAt = event.timestamp;
    const nextModules = previousSnapshot.modules.map((module) => {
      if (module.id !== event.moduleId) {
        return module;
      }

      const nextMetrics = mergeModuleMetrics(module.metrics, event);
      const nextStatus = deriveModuleStatus(module.id, nextMetrics);
      const nextHistory = normalizeHistory(
        [
          ...module.history,
          {
            index: module.history.length,
            status: nextStatus,
            label: formatDisplayTime(updatedAt)
          }
        ],
        this.historyLimit
      );

      return {
        ...module,
        metrics: nextMetrics,
        status: nextStatus,
        summary: buildModuleSummary(module.id, nextStatus),
        history: nextHistory,
        updatedAt: formatDisplayTime(updatedAt)
      };
    });

    const summaryStatus = getOverallStatus(nextModules.map((module) => module.status));

    return {
      summary: {
        status: summaryStatus,
        message: buildSummaryMessage(summaryStatus),
        updatedAt: formatDisplayTime(updatedAt),
        metrics: buildSummaryMetrics(nextModules)
      },
      modules: nextModules,
      updatedAt,
      mode: options.mode ?? previousSnapshot.mode,
      sequence: previousSnapshot.sequence + 1,
      replay: options.replay ?? previousSnapshot.replay
    };
  }

  applyReplayStatus(
    previousSnapshot: RealtimeSnapshot,
    replay: ReplayStatus | null,
    mode: RuntimeMode = previousSnapshot.mode
  ): RealtimeSnapshot {
    return {
      ...previousSnapshot,
      mode,
      replay,
      sequence: previousSnapshot.sequence + 1
    };
  }
}

function mergeModuleMetrics(
  previousMetrics: ModuleMetrics,
  event: MetricIngestEvent
): ModuleMetrics {
  return {
    qps: event.qps ?? previousMetrics.qps,
    successRate: event.successRate ?? previousMetrics.successRate,
    avgLatencyMs: event.avgLatencyMs ?? previousMetrics.avgLatencyMs,
    p95LatencyMs: event.p95LatencyMs ?? previousMetrics.p95LatencyMs,
    onlineUsers: event.onlineUsers ?? previousMetrics.onlineUsers,
    disconnectRate: event.disconnectRate ?? previousMetrics.disconnectRate,
    roomCount: event.roomCount ?? previousMetrics.roomCount,
    matchCount: event.matchCount ?? previousMetrics.matchCount,
    paymentSuccessRate: event.paymentSuccessRate ?? previousMetrics.paymentSuccessRate
  };
}

function deriveModuleStatus(moduleId: ServiceModuleId, metrics: ModuleMetrics): StatusLevel {
  switch (moduleId) {
    case "login":
      if ((metrics.successRate ?? 100) < 95 || (metrics.avgLatencyMs ?? 0) > 220) {
        return "critical";
      }
      if ((metrics.successRate ?? 100) < 98 || (metrics.avgLatencyMs ?? 0) > 150) {
        return "warning";
      }
      return "normal";
    case "lobby":
      if ((metrics.avgLatencyMs ?? 0) > 240 || (metrics.onlineUsers ?? 0) < 2000) {
        return "critical";
      }
      if ((metrics.avgLatencyMs ?? 0) > 160) {
        return "warning";
      }
      return "normal";
    case "matchmaking":
      if ((metrics.p95LatencyMs ?? 0) > 420 || (metrics.matchCount ?? 999999) < 180) {
        return "critical";
      }
      if ((metrics.p95LatencyMs ?? 0) > 300 || (metrics.avgLatencyMs ?? 0) > 150) {
        return "warning";
      }
      return "normal";
    case "battle":
      if ((metrics.disconnectRate ?? 0) > 1.2 || (metrics.roomCount ?? 999999) < 500) {
        return "critical";
      }
      if ((metrics.disconnectRate ?? 0) > 0.7) {
        return "warning";
      }
      return "normal";
    case "voice":
      if ((metrics.successRate ?? 100) < 95 || (metrics.avgLatencyMs ?? 0) > 240) {
        return "critical";
      }
      if ((metrics.successRate ?? 100) < 98 || (metrics.avgLatencyMs ?? 0) > 150) {
        return "warning";
      }
      return "normal";
    case "payment":
      if ((metrics.paymentSuccessRate ?? metrics.successRate ?? 100) < 94) {
        return "critical";
      }
      if ((metrics.paymentSuccessRate ?? metrics.successRate ?? 100) < 97) {
        return "warning";
      }
      return "normal";
    default:
      return "warning";
  }
}

function buildModuleSummary(moduleId: ServiceModuleId, status: StatusLevel): string {
  const normalMessages: Record<ServiceModuleId, string> = {
    login: "玩家登录与鉴权链路运行稳定。",
    lobby: "大厅入口与组队流程响应正常。",
    matchmaking: "匹配队列运行稳定，玩家可正常进入对局。",
    battle: "战斗房间创建与结算表现稳定。",
    voice: "队伍语音与战局语音当前可正常使用。",
    payment: "充值与礼包支付链路当前稳定。"
  };

  const warningMessages: Record<ServiceModuleId, string> = {
    login: "部分玩家登录耗时升高，建议持续观察。",
    lobby: "大厅服务出现轻微波动，暂未影响主流程。",
    matchmaking: "匹配耗时升高，但当前仍可正常进入对局。",
    battle: "个别大区掉线率上升，需要继续关注。",
    voice: "语音服务偶发延迟，可能影响组队沟通。",
    payment: "支付成功率下降，存在部分重试请求。"
  };

  const criticalMessages: Record<ServiceModuleId, string> = {
    login: "登录链路异常，可能影响玩家进入游戏。",
    lobby: "大厅服务异常，可能影响组队和活动入口访问。",
    matchmaking: "匹配异常，已影响玩家进入对局。",
    battle: "对局服务异常，可能影响房间稳定性与结算。",
    voice: "语音服务异常，已明显影响队伍实时沟通。",
    payment: "支付成功率显著下降，需要立即关注充值链路。"
  };

  if (status === "critical") {
    return criticalMessages[moduleId];
  }

  if (status === "warning") {
    return warningMessages[moduleId];
  }

  return normalMessages[moduleId];
}

function buildSummaryMetrics(modules: ServiceModule[]): SummaryMetrics {
  const login = getModule(modules, "login");
  const lobby = getModule(modules, "lobby");
  const matchmaking = getModule(modules, "matchmaking");
  const battle = getModule(modules, "battle");
  const voice = getModule(modules, "voice");
  const payment = getModule(modules, "payment");

  const successRates = [login, matchmaking, voice, payment]
    .map((module) => module.metrics.successRate ?? module.metrics.paymentSuccessRate)
    .filter((value): value is number => value !== undefined);
  const avgLatencies = [login, lobby, matchmaking, voice, payment]
    .map((module) => module.metrics.avgLatencyMs)
    .filter((value): value is number => value !== undefined);
  const p95Latencies = [login, lobby, matchmaking, voice, payment]
    .map((module) => module.metrics.p95LatencyMs)
    .filter((value): value is number => value !== undefined);

  return {
    onlineUsers: Math.max(
      lobby.metrics.onlineUsers ?? 0,
      battle.metrics.onlineUsers ?? 0,
      login.metrics.onlineUsers ?? 0
    ),
    qps:
      (login.metrics.qps ?? 0) +
      (lobby.metrics.qps ?? 0) +
      (matchmaking.metrics.qps ?? 0) +
      (voice.metrics.qps ?? 0) +
      (payment.metrics.qps ?? 0),
    successRate: average(successRates),
    avgLatencyMs: average(avgLatencies),
    p95LatencyMs: p95Latencies.length > 0 ? Math.max(...p95Latencies) : 0,
    disconnectRate: Math.max(
      battle.metrics.disconnectRate ?? 0,
      voice.metrics.disconnectRate ?? 0
    ),
    roomCount: battle.metrics.roomCount ?? 0,
    matchCount: matchmaking.metrics.matchCount ?? battle.metrics.matchCount ?? 0,
    paymentSuccessRate:
      payment.metrics.paymentSuccessRate ?? payment.metrics.successRate ?? 0
  };
}

function createEmptySummaryMetrics(): SummaryMetrics {
  return {
    onlineUsers: 0,
    qps: 0,
    successRate: 0,
    avgLatencyMs: 0,
    p95LatencyMs: 0,
    disconnectRate: 0,
    roomCount: 0,
    matchCount: 0,
    paymentSuccessRate: 0
  };
}

function getModule(modules: ServiceModule[], moduleId: ServiceModuleId): ServiceModule {
  const module = modules.find((item) => item.id === moduleId);

  if (!module) {
    throw new Error(`未找到模块：${moduleId}`);
  }

  return module;
}

function normalizeHistory(history: ServiceModule["history"], limit: number): ServiceModule["history"] {
  return history.slice(-limit).map((record, index) => ({
    ...record,
    index
  }));
}

function getOverallStatus(statuses: StatusLevel[]): StatusLevel {
  if (statuses.includes("critical")) {
    return "critical";
  }

  if (statuses.includes("warning")) {
    return "warning";
  }

  return "normal";
}

function buildSummaryMessage(status: StatusLevel): string {
  switch (status) {
    case "normal":
      return "和平精英核心服务运行正常，当前状态稳定。";
    case "warning":
      return "部分链路出现波动，建议持续观察匹配与语音状态。";
    case "critical":
      return "存在需要立即关注的异常，请优先检查支付或核心链路。";
    default:
      return "状态未知。";
  }
}

function average(values: number[]): number {
  if (values.length === 0) {
    return 0;
  }

  return Number((values.reduce((sum, current) => sum + current, 0) / values.length).toFixed(2));
}

export function formatDisplayTime(input: string | Date): string {
  const date = input instanceof Date ? input : new Date(input);

  const formatter = new Intl.DateTimeFormat("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false
  });

  return formatter.format(date).replace(/\//g, "-");
}
