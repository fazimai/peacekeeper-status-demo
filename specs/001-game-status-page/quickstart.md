# Quickstart: 和平精英游戏状态页面

## 目标

在本地运行一个真正由服务端推送驱动的状态页面：

- 前端通过快照初始化首屏
- 后端通过 SSE 持续推送最新状态
- 页面默认展示样例顺序回放
- 同时保留真实可直接调用的写入接口

## 启动后端

### 样例顺序回放模式

```powershell
cd backend
npm install
$env:STATUS_RUNTIME_MODE="replay"
npm run dev
```

### 真实写入模式

```powershell
cd backend
npm install
$env:STATUS_RUNTIME_MODE="live"
npm run dev
```

后端默认地址：`http://localhost:3001`

## 启动前端

```powershell
cd frontend
npm install
npm run dev
```

前端默认会请求 `http://localhost:3001`。

如需修改后端地址：

```powershell
$env:VITE_STATUS_API_BASE_URL="http://localhost:3001"
npm run dev
```

## 核心接口

- `GET /api/status-page/snapshot`
- `GET /api/status-page/stream`
- `POST /api/ingest/metrics`
- `GET /api/replay/status`
- `POST /api/replay/start`
- `POST /api/replay/stop`

## 写入接口示例

```powershell
Invoke-RestMethod `
  -Method Post `
  -Uri http://localhost:3001/api/ingest/metrics `
  -ContentType "application/json" `
  -Body '{"eventId":"evt-002","moduleId":"payment","timestamp":"2026-04-14T16:10:00.000Z","sourceMode":"live","qps":560,"successRate":94.2,"avgLatencyMs":228,"p95LatencyMs":402,"paymentSuccessRate":93.8}'
```

## 回放控制示例

```powershell
Invoke-RestMethod -Method Post -Uri http://localhost:3001/api/replay/start -ContentType "application/json" -Body '{"loop":true,"speed":1}'
```

```powershell
Invoke-RestMethod -Method Post -Uri http://localhost:3001/api/replay/stop
```

## 验证命令

```powershell
cd backend
npm run test
npm run build

cd ../frontend
npm run test
npm run build
```
