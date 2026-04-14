# 和平精英游戏状态页面作业

## 项目简介

本项目是一个以“和平精英游戏运维场景”为背景的状态页面作业，目标是实现一套可运行、可演示、可扩展的实时状态展示链路，而不是只做静态页面。

当前版本已经实现：

- React + Express 前后端分离
- 首屏快照接口 `GET /api/status-page/snapshot`
- SSE 实时推送接口 `GET /api/status-page/stream`
- 真实写入接口 `POST /api/ingest/metrics`
- 样例数据顺序回放
- 6 个核心模块状态卡片
- 基础测试、运行说明和手工验证文档

## 效果预览

### 正常状态
![正常状态](docs/assets/正常.png)

### 警告状态
![警告状态](docs/assets/警告.png)

### 异常状态
![异常状态](docs/assets/异常.png)

## 当前展示内容

模块：

- 登录服务
- 大厅服务
- 匹配服务
- 对局服务
- 语音服务
- 支付服务

指标：

- 在线人数
- QPS
- 接口成功率
- 平均延迟
- P95 延迟
- 掉线率
- 房间数
- 对局数
- 支付成功率

页面状态信息：

- 整体状态
- 连续状态条
- 最近更新时间
- SSE 连接状态
- 回放状态

## 实时机制说明

本项目的“实时”是通过服务端主动推送实现的，而不是依赖前端轮询。

数据流如下：

1. 页面首次加载时，请求快照接口获取当前完整状态。
2. 页面建立 SSE 连接，持续接收服务端推送的最新快照。
3. 外部事件或样例回放事件进入统一写入链路。
4. 后端完成聚合后立即推送给前端。
5. 前端收到事件后立即更新页面。

当前支持两种模式：

- `replay`：默认推荐，用样例脚本顺序回放，适合演示
- `live`：不自动回放，只接收真实写入事件，适合模拟外部系统接入

## 项目结构

```text
backend/
  src/
    api/
    data/
    services/
    storage/
    types/
  tests/

frontend/
  src/
    components/
    hooks/
    pages/
    services/
    styles/
    types/
    utils/
  tests/

specs/
  001-game-status-page/
```

## 环境要求

- Node.js 18 或更高版本
- npm 9 或更高版本

## 本地运行

以下命令都默认从**仓库根目录**执行。

### 1. 启动后端

回放模式：

```powershell
cd backend
npm install
$env:STATUS_RUNTIME_MODE="replay"
npm run dev
```

真实写入模式：

```powershell
cd backend
npm install
$env:STATUS_RUNTIME_MODE="live"
npm run dev
```

后端默认地址：

- `http://localhost:3001`

### 2. 启动前端

```powershell
cd frontend
npm install
npm run dev
```

前端默认地址通常是：

- `http://localhost:5173`

如需修改前端请求的后端地址：

```powershell
cd frontend
$env:VITE_STATUS_API_BASE_URL="http://localhost:3001"
npm run dev
```

## 快速体验

### 方式一：看演示效果

1. 后端使用 `replay` 模式启动
2. 启动前端
3. 打开浏览器访问前端地址
4. 页面会自动展示样例顺序回放

适合查看：

- SSE 已连接
- 回放进度
- 模块状态逐步变化
- 正常、警告、异常的切换效果

### 方式二：手动写入真实事件

1. 后端使用 `live` 模式启动
2. 启动前端
3. 调用 `POST /api/ingest/metrics`
4. 页面实时更新

## 接口说明

### 1. 获取快照

```http
GET /api/status-page/snapshot
```

### 2. SSE 实时推送

```http
GET /api/status-page/stream
```

### 3. 写入实时事件

```http
POST /api/ingest/metrics
```

必填字段：

- `eventId`
- `moduleId`
- `timestamp`
- `sourceMode`

`moduleId` 可选值：

- `login`
- `lobby`
- `matchmaking`
- `battle`
- `voice`
- `payment`

`sourceMode` 可选值：

- `live`
- `replay`

### PowerShell 写入示例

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

## 回放控制

查看回放状态：

```powershell
Invoke-RestMethod -Method Get -Uri http://localhost:3001/api/replay/status
```

启动回放：

```powershell
Invoke-RestMethod `
  -Method Post `
  -Uri http://localhost:3001/api/replay/start `
  -ContentType "application/json" `
  -Body '{"loop":true,"speed":1}'
```

停止回放：

```powershell
Invoke-RestMethod -Method Post -Uri http://localhost:3001/api/replay/stop
```

## 输入校验规则

写入接口当前包含基础校验：

- `eventId` 不能为空
- `moduleId` 必须合法
- `timestamp` 必须为合法时间
- 至少包含一个指标字段
- 数值字段必须为非负数
- 百分比字段必须在 `0-100` 范围内

## 自动化验证

### 后端

```powershell
cd backend
npm run test
npm run build
```

### 前端

```powershell
cd frontend
npm run test
npm run build
```

当前验证状态：

- `backend npm run test` 通过
- `backend npm run build` 通过
- `frontend npm run test` 通过
- `frontend npm run build` 通过

## 手工验证文档

详细手工验证见：

- `specs/001-game-status-page/manual-test.md`

快速启动说明见：

- `specs/001-game-status-page/quickstart.md`

接口契约见：

- `specs/001-game-status-page/contracts/status-page-api.yaml`

## 当前边界

- 当前项目不是官方线上采集系统
- 当前默认演示数据来自样例回放脚本
- 当前未接入真实和平精英生产环境
- 当前使用内存状态仓库存储最新快照，后端重启后数据会重置
- 当前未实现事故时间线、维护窗口、负责人等扩展能力

## 后续扩展方向

- 对接 Prometheus / VictoriaMetrics
- 接入日志平台或网关监控
- 接入业务聚合服务或数据库统计
- 匹配耗时曲线
- 历史事件视图
- 事故时间线
- 维护明细
- 告警负责人

## 提交说明

如果将本项目作为作业提交，可以这样概括：

“本项目为和平精英游戏运维场景下的状态页面 Demo，采用 React + Express 实现前后端分离。当前版本支持首屏快照、SSE 实时推送、样例顺序回放和真实写入接口，默认使用回放模式稳定演示实时链路，同时保留后续接入真实监控数据源的扩展边界。”
