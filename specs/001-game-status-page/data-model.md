# 数据模型

## RealtimeSnapshot

表示页面当前完整状态快照。

字段：

- `summary`：页面顶部整体状态摘要
- `modules`：6 个核心模块状态卡片
- `updatedAt`：最近一次状态更新时间
- `mode`：当前运行模式，取值为 `live` / `replay` / `mock`
- `sequence`：快照递增序号，用于前端丢弃旧事件
- `replay`：当前回放状态，可为空

## StatusSummary

页面整体状态摘要。

字段：

- `status`：`normal` / `warning` / `critical`
- `message`：整体状态说明
- `updatedAt`：显示给用户的更新时间
- `metrics`：整体指标摘要

## SummaryMetrics

当前版本统一展示的聚合指标：

- `onlineUsers`
- `qps`
- `successRate`
- `avgLatencyMs`
- `p95LatencyMs`
- `disconnectRate`
- `roomCount`
- `matchCount`
- `paymentSuccessRate`

## ServiceModule

单个模块状态卡片。

字段：

- `id`
- `name`
- `status`
- `summary`
- `history`
- `metrics`
- `updatedAt`

当前模块固定为：

- `login`
- `lobby`
- `matchmaking`
- `battle`
- `voice`
- `payment`

## StatusRecord

状态条中的单个历史片段。

字段：

- `index`
- `status`
- `label`

## MetricIngestEvent

真实写入接口与回放脚本共用的输入事件模型。

必填字段：

- `eventId`
- `moduleId`
- `timestamp`
- `sourceMode`

可选指标字段：

- `onlineUsers`
- `qps`
- `successRate`
- `avgLatencyMs`
- `p95LatencyMs`
- `disconnectRate`
- `roomCount`
- `matchCount`
- `paymentSuccessRate`

## ReplayStatus

样例回放运行状态。

字段：

- `scriptId`
- `name`
- `state`
- `currentStep`
- `totalSteps`
- `loop`
- `speed`
