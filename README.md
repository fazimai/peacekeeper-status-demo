# 和平精英游戏状态页面

## 1. 项目简介

本项目是一个以“和平精英游戏运维场景”为背景的状态页面作业，目标不是只做一个静态看板，而是实现一套真正可运行的实时状态展示链路。

当前版本的核心特征：

- 前后端分离
- 前端使用 React 构建
- 后端提供真实可直接调用的写入接口
- 页面通过 `SSE` 接收服务端实时推送
- 默认支持样例数据顺序回放，用于稳定演示
- 回放事件与真实写入事件共用同一套聚合与推送逻辑

换句话说，这个项目既能“演示实时效果”，也保留了后续接入真实监控或业务数据源的接口边界。

---

## 2. 当前已实现能力

### 页面展示

- 整体状态
- 登录服务
- 大厅服务
- 匹配服务
- 对局服务
- 语音服务
- 支付服务
- 连续状态条
- 最近更新时间
- SSE 连接状态
- 回放状态

### 当前展示指标

- 在线人数
- QPS
- 接口成功率
- 平均延迟
- P95 延迟
- 掉线率
- 房间数
- 对局数
- 支付成功率

### 后端接口

- `GET /api/status-page/snapshot`
- `GET /api/status-page/stream`
- `POST /api/ingest/metrics`
- `GET /api/replay/status`
- `POST /api/replay/start`
- `POST /api/replay/stop`

---

## 3. 设计目标

本作业优先满足以下目标：

- 主流程必须可运行
- 先完成 MVP，再做扩展
- 不做过度设计
- 保留真实可直接用的接口
- 默认提供可稳定演示的样例回放
- 所有关键输入做基本校验
- 为关键链路补最少必要测试

---

## 4. 严格实时是如何实现的

本项目所说的“严格实时”，按当前 Web 工程语义定义为：

1. 后端一旦收到新的状态事件，立即完成聚合。
2. 聚合完成后，后端立即通过 `SSE` 推送给前端。
3. 前端不依赖轮询，而是持续订阅服务端事件流。
4. 页面上的状态变化由服务端主动驱动。

因此当前实现不是“每 15 秒拉取一次”的近实时轮询页，而是“服务端推送式实时展示”。

---

## 5. 样例回放模式与真实写入模式

项目支持两种主要运行方式。

### 5.1 `replay` 模式

这是默认推荐的演示模式。

特点：

- 启动后自动按脚本顺序回放状态事件
- 页面会像真实监控系统一样自动变化
- 适合作业展示、录屏、演示
- 回放事件仍然走真实聚合链路，不是前端假数据

当前回放脚本位置：

- [backend/src/data/replay-scripts/pe-peak-replay.json](/e:/Coding2/backend/src/data/replay-scripts/pe-peak-replay.json)

### 5.2 `live` 模式

这是保留给真实接入的模式。

特点：

- 启动后不自动播放样例脚本
- 只通过 `POST /api/ingest/metrics` 接收外部事件
- 适合后续接 Prometheus、网关指标、业务聚合服务或数据库统计结果

---

## 6. 架构说明

### 6.1 后端链路

后端实时链路如下：

1. 外部系统或样例回放器产生指标事件
2. 事件写入 `POST /api/ingest/metrics`
3. `IngestService` 做输入校验
4. `StatusAggregator` 将事件聚合为页面快照
5. `RealtimeStateStore` 保存当前最新快照
6. `StreamBroker` 将最新快照广播到 SSE 客户端
7. 前端接收事件并立即刷新页面

### 6.2 前端链路

前端实时链路如下：

1. 页面启动时先调用 `GET /api/status-page/snapshot`
2. 首屏有数据后，再建立 `GET /api/status-page/stream` 的 `EventSource`
3. 每次收到新的快照事件，前端使用 `sequence` 比较新旧版本
4. 只接受更新的快照，避免旧事件覆盖新状态

---

## 7. 目录结构

```text
backend/
├─ src/
│  ├─ api/
│  │  ├─ ingest.ts
│  │  ├─ replay.ts
│  │  └─ status-page.ts
│  ├─ data/
│  │  └─ replay-scripts/
│  │     └─ pe-peak-replay.json
│  ├─ services/
│  │  ├─ ingestService.ts
│  │  ├─ replayPlayer.ts
│  │  ├─ statusAggregator.ts
│  │  └─ streamBroker.ts
│  ├─ storage/
│  │  └─ realtimeStateStore.ts
│  ├─ types/
│  │  └─ status.ts
│  └─ server.ts
└─ tests/

frontend/
├─ src/
│  ├─ components/
│  │  ├─ StatusCard.tsx
│  │  ├─ StatusHeader.tsx
│  │  └─ StatusLegend.tsx
│  ├─ hooks/
│  │  └─ useStatusStream.ts
│  ├─ pages/
│  │  └─ StatusPage.tsx
│  ├─ services/
│  │  └─ statusService.ts
│  ├─ styles/
│  │  └─ status-page.css
│  ├─ types/
│  │  └─ status.ts
│  └─ utils/
│     └─ status.ts
└─ tests/

specs/001-game-status-page/
├─ contracts/
├─ data-model.md
├─ manual-test.md
├─ plan.md
├─ quickstart.md
└─ tasks.md
```

---

## 8. 技术栈

### 前端

- React
- TypeScript
- Vite
- 原生 CSS
- Vitest
- React Testing Library

### 后端

- Express
- TypeScript
- Vitest
- Supertest

---

## 9. 本地运行

### 9.1 启动后端

#### 回放模式

```powershell
cd e:\Coding2\backend
npm install
$env:STATUS_RUNTIME_MODE="replay"
npm run dev
```

#### 真实写入模式

```powershell
cd e:\Coding2\backend
npm install
$env:STATUS_RUNTIME_MODE="live"
npm run dev
```

后端默认地址：

- `http://localhost:3001`

### 9.2 启动前端

```powershell
cd e:\Coding2\frontend
npm install
npm run dev
```

前端默认访问地址通常是：

- `http://localhost:5173`

如果你需要手动指定后端地址，可以设置：

```powershell
$env:VITE_STATUS_API_BASE_URL="http://localhost:3001"
npm run dev
```

---

## 10. 如何查看页面效果

最推荐的方式是使用 `replay` 模式：

1. 启动后端 `replay` 模式
2. 启动前端
3. 打开浏览器访问前端地址
4. 页面会自动显示样例顺序回放效果

页面上会看到：

- 样例顺序回放标识
- `SSE` 已连接状态
- 回放进度，例如 `回放 进行中 3/6`
- 模块状态按顺序变化并恢复

---

## 11. 真实写入接口怎么用

接口地址：

- `POST http://localhost:3001/api/ingest/metrics`

### 必填字段

- `eventId`
- `moduleId`
- `timestamp`
- `sourceMode`

### `moduleId` 可选值

- `login`
- `lobby`
- `matchmaking`
- `battle`
- `voice`
- `payment`

### `sourceMode`

- `live`
- `replay`

通常外部真实系统写入时使用：

- `live`

### PowerShell 示例

```powershell
Invoke-RestMethod `
  -Method Post `
  -Uri http://localhost:3001/api/ingest/metrics `
  -ContentType "application/json" `
  -Body '{
    "eventId":"evt-001",
    "moduleId":"matchmaking",
    "timestamp":"2026-04-14T16:00:00.000Z",
    "sourceMode":"live",
    "qps":820,
    "successRate":97.2,
    "avgLatencyMs":186,
    "p95LatencyMs":340,
    "matchCount":260
  }'
```

### 预期效果

- 后端接收并校验事件
- 状态聚合器更新当前快照
- SSE 将最新快照推送到前端
- 页面立即刷新对应模块和整体状态

---

## 12. 回放控制接口怎么用

### 查看回放状态

```powershell
Invoke-RestMethod -Method Get -Uri http://localhost:3001/api/replay/status
```

### 启动回放

```powershell
Invoke-RestMethod `
  -Method Post `
  -Uri http://localhost:3001/api/replay/start `
  -ContentType "application/json" `
  -Body '{"loop":true,"speed":1}'
```

### 停止回放

```powershell
Invoke-RestMethod -Method Post -Uri http://localhost:3001/api/replay/stop
```

### 提高回放速度

```powershell
Invoke-RestMethod `
  -Method Post `
  -Uri http://localhost:3001/api/replay/start `
  -ContentType "application/json" `
  -Body '{"loop":true,"speed":2}'
```

说明：

- `speed: 1` 为默认速度
- `speed: 2` 为 2 倍速
- `loop: true` 表示循环播放

---

## 13. 输入校验规则

### 写入接口校验

- `eventId` 不能为空
- `moduleId` 必须合法
- `timestamp` 必须是合法时间
- 至少要包含一个指标字段
- 所有数值字段必须为非负数
- 百分比字段必须在 `0-100` 之间

### 回放控制校验

- `speed` 必须大于 `0`

---

## 14. 自动化验证

### 后端

```powershell
cd e:\Coding2\backend
npm run test
npm run build
```

### 前端

```powershell
cd e:\Coding2\frontend
npm run test
npm run build
```

当前验证状态：

- `backend npm run test` 通过
- `backend npm run build` 通过
- `frontend npm run test` 通过
- `frontend npm run build` 通过

---

## 15. 手工验证建议

建议按以下顺序手工检查：

1. 使用 `replay` 模式启动后端
2. 打开页面，确认首屏可直接看到快照
3. 确认 `SSE` 连接建立成功
4. 观察页面按顺序回放状态变化
5. 切换到 `live` 模式
6. 手动调用 `POST /api/ingest/metrics`
7. 确认页面无需刷新即可实时更新

详细手工验证步骤见：

- [specs/001-game-status-page/manual-test.md](/e:/Coding2/specs/001-game-status-page/manual-test.md)

---

## 16. 当前边界与说明

- 当前项目不是官方线上采集系统
- 当前默认数据来自本地样例回放脚本
- 当前不使用和平精英官方 Logo、素材或商标资源
- 当前未实现事故时间线、维护窗口、负责人等运维扩展能力
- 当前使用内存状态仓库存储最新快照，服务重启后状态会重新初始化

---

## 17. 后续扩展方向

如果继续扩展，这个项目下一步适合增加：

- 对接 Prometheus / VictoriaMetrics
- 接入日志平台或网关监控
- 接入支付服务和业务数据库统计
- 匹配耗时曲线
- 历史事件视图
- 维护开始/结束时间明细
- 事故时间线
- 告警负责人

---

## 18. 作业提交说明

如果将本项目提交给面试官或作业评审，建议这样描述：

“本项目为和平精英游戏运维场景下的状态页面作业，实现了基于 React + Express 的前后端分离结构。当前版本支持首屏快照、SSE 实时推送、样例顺序回放和真实写入接口。默认使用样例回放稳定演示实时链路，同时保留后续接入真实监控数据源的扩展边界。” 

这样可以清楚说明：

- 当前页面是可运行的
- 当前实时链路是真的
- 当前默认数据源是演示回放
- 项目没有伪装成官方线上真实采集
