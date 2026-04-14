# 实现计划

## 目标

将当前作业实现为一套可运行、可演示、可扩展的严格实时状态页面：

- 前端不再依赖轮询
- 后端保留真实可直接调用的写入接口
- 页面默认展示样例数据顺序回放
- 回放与真实写入共用同一套聚合和推送链路

## 技术方案

### 前端

- React + TypeScript + Vite
- 首屏调用 `GET /api/status-page/snapshot`
- 之后通过 `EventSource` 订阅 `GET /api/status-page/stream`
- 使用 `sequence` 合并快照，避免旧事件覆盖新状态

### 后端

- Express + TypeScript
- `RealtimeStateStore` 负责保存当前快照
- `StatusAggregator` 负责将输入事件聚合为页面快照
- `StreamBroker` 负责向 SSE 客户端广播快照
- `IngestService` 负责统一写入校验和状态更新
- `ReplayPlayer` 负责读取样例脚本并按顺序回放

## 运行模式

### `replay`

- 默认推荐模式
- 启动后自动播放 `backend/src/data/replay-scripts/pe-peak-replay.json`
- 适合作业演示和录屏

### `live`

- 不自动回放
- 只通过 `POST /api/ingest/metrics` 接收外部数据
- 适合后续接真实监控或业务聚合服务

## 输入校验

- `eventId` 必填
- `moduleId` 必须在允许列表内
- `timestamp` 必须为合法时间
- 指标值必须为非负数
- 百分比字段必须在 `0-100` 范围内
- 回放速度 `speed` 必须大于 `0`

## 测试策略

后端：

- 快照接口测试
- 写入接口校验测试
- SSE 推送测试
- 回放播放器测试

前端：

- 首屏渲染 smoke test
- SSE 推送更新 test

## 交付范围

### 已完成 MVP 主流程

- 首屏快照展示
- SSE 实时展示
- 样例顺序回放
- 真实写入接口
- 基础文档与测试

### 后续可扩展方向

- 对接 Prometheus / 日志平台 / 业务聚合接口
- 历史事件视图
- 事故详情时间线
- 告警负责人
- 维护窗口明细
