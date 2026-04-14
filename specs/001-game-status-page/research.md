# Research: 和平精英状态页严格实时作业版

## Decision 1: 使用 SSE 作为严格实时展示链路

**Decision**: 前端实时展示采用 `Server-Sent Events (SSE)`，而不是继续使用轮询，也不把首版复杂度直接拉到 WebSocket。

**Rationale**:
- 当前页面是典型的“服务端单向推送状态给前端”场景，SSE 天然适配
- 浏览器原生支持 `EventSource`，前后端实现成本低于 WebSocket
- 对作业场景来说，SSE 足以实现“状态一变化即推送到页面”的严格实时观感
- 比轮询更符合“实时展示”目标

**Alternatives considered**:
- 轮询：实现简单，但本质上只能做到近实时，不能满足当前目标
- WebSocket：更通用，但对于单向推送状态页来说偏重

## Decision 2: 保留真实可直接用的三类接口

**Decision**: 后端保留三类接口：
- `POST /api/ingest/metrics`
- `GET /api/status-page/snapshot`
- `GET /api/status-page/stream`

**Rationale**:
- `ingest` 接口可直接对接未来真实数据源
- `snapshot` 负责前端首屏初始化与重连后的补全
- `stream` 负责服务端主动推送实时变化
- 接口职责清晰，适合后续真实部署与联调

**Alternatives considered**:
- 只保留 SSE：首屏初始化和断线恢复不够稳
- 只保留回放接口：无法体现“真实可接入”的设计目标

## Decision 3: 样例顺序回放走统一写入链路

**Decision**: 样例回放器不直接修改状态仓库，而是通过与真实数据相同的聚合与广播链路驱动页面更新。

**Rationale**:
- 真实接入与演示回放共用核心逻辑，减少双实现分叉
- 作业演示更可信，回放模式不是“页面假数据替换”
- 后续只需替换数据源，不需要重写聚合逻辑和前端订阅逻辑

**Alternatives considered**:
- 回放模式直接修改页面 mock 数据：快，但不具备真实架构价值
- 回放模式单独实现一套接口：维护成本高，且容易与真实模式行为不一致

## Decision 4: 作业阶段状态存储先使用内存仓库

**Decision**: 当前严格实时版本先使用内存状态仓库存储实时快照、模块状态和最近历史。

**Rationale**:
- 保证主流程尽快可运行
- 不引入 Redis、数据库或 MQ，避免作业落地成本过高
- 对当前“单机场景 + 样例回放 + SSE 推送”已经足够

**Alternatives considered**:
- Redis：更接近生产，但会增加部署与联调成本
- PostgreSQL：适合历史分析，不适合当前首版严格实时主流程

## Decision 5: 对“严格实时”的表述采用工程化定义

**Decision**: 文档中将“严格实时”定义为“服务端一收到新事件就立即聚合并推送给前端，页面不依赖定时轮询”。

**Rationale**:
- Web 系统很难保证绝对硬实时，但可以实现推送式实时链路
- 这个定义既满足作业目标，也符合工程语义
- 避免把目标写成无法验证的“绝对零延迟”

**Alternatives considered**:
- 继续使用“近实时”表述：与当前作业目标不符
- 宣称硬实时：不符合 Web 场景实际
