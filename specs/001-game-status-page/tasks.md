# Tasks: 和平精英游戏状态页面严格实时版本

## Phase 1: Setup

- [x] T001 调整后端脚本与运行模式说明于 `backend/package.json` 和 `README.md`
- [x] T002 创建实时接口目录骨架于 `backend/src/api/ingest.ts`、`backend/src/api/replay.ts`、`backend/src/api/status-page.ts`
- [x] T003 创建实时服务目录骨架于 `backend/src/services/ingestService.ts`、`backend/src/services/replayPlayer.ts`、`backend/src/services/streamBroker.ts`
- [x] T004 创建前端实时订阅骨架于 `frontend/src/hooks/useStatusStream.ts`、`frontend/src/services/statusService.ts`
- [x] T005 更新启动与联调说明于 `specs/001-game-status-page/quickstart.md` 和 `specs/001-game-status-page/manual-test.md`

## Phase 2: Foundational

- [x] T006 定义后端严格实时状态类型于 `backend/src/types/status.ts`
- [x] T007 定义前端实时状态类型于 `frontend/src/types/status.ts`
- [x] T008 实现内存状态仓库于 `backend/src/storage/realtimeStateStore.ts`
- [x] T009 实现 SSE 广播器于 `backend/src/services/streamBroker.ts`
- [x] T010 实现共享状态聚合核心于 `backend/src/services/statusAggregator.ts`
- [x] T011 对齐实时接口契约与数据模型于 `specs/001-game-status-page/contracts/status-page-api.yaml` 和 `specs/001-game-status-page/data-model.md`
- [x] T012 配置后端服务装配入口于 `backend/src/server.ts`

## Phase 3: US1 首屏快照展示

- [x] T013 编写 US1 手工验收步骤于 `specs/001-game-status-page/manual-test.md`
- [x] T014 添加快照接口测试于 `backend/tests/status-page-api.test.ts`
- [x] T015 添加首屏渲染 smoke test 于 `frontend/tests/status-page.smoke.test.tsx`
- [x] T016 实现快照读取接口于 `backend/src/api/status-page.ts`
- [x] T017 实现前端快照读取服务于 `frontend/src/services/statusService.ts`
- [x] T018 实现头部、模式与时间展示于 `frontend/src/components/StatusHeader.tsx`
- [x] T019 实现模块卡片与图例展示于 `frontend/src/components/StatusCard.tsx` 和 `frontend/src/components/StatusLegend.tsx`
- [x] T020 在 `frontend/src/pages/StatusPage.tsx` 中接入快照初始化逻辑
- [x] T021 在 `frontend/src/App.tsx` 中接入严格实时首页入口

## Phase 4: US2 SSE 实时推送

- [x] T022 补充 US2 实时推送手工验证步骤于 `specs/001-game-status-page/manual-test.md`
- [x] T023 添加 SSE 推送测试于 `backend/tests/status-stream.test.ts`
- [x] T024 添加前端 SSE 更新测试于 `frontend/tests/status-stream.test.tsx`
- [x] T025 实现 `GET /api/status-page/stream` SSE 接口
- [x] T026 在 `frontend/src/hooks/useStatusStream.ts` 中实现 `EventSource` 订阅逻辑
- [x] T027 在 `frontend/src/pages/StatusPage.tsx` 中接入实时订阅与快照合并逻辑
- [x] T028 在 `frontend/src/components/StatusHeader.tsx` 中增加连接状态与错误提示
- [x] T029 在 `backend/src/server.ts` 中完成 SSE 装配

## Phase 5: US3 真实写入与样例回放

- [x] T030 补充 US3 写入接口与回放模式验收步骤于 `specs/001-game-status-page/manual-test.md`
- [x] T031 添加写入接口校验测试于 `backend/tests/ingest-api.test.ts`
- [x] T032 添加样例回放测试于 `backend/tests/replay-player.test.ts`
- [x] T033 创建样例顺序回放脚本于 `backend/src/data/replay-scripts/pe-peak-replay.json`
- [x] T034 实现统一写入服务与输入校验于 `backend/src/services/ingestService.ts`
- [x] T035 实现真实写入接口于 `backend/src/api/ingest.ts`
- [x] T036 实现样例回放播放器于 `backend/src/services/replayPlayer.ts`
- [x] T037 实现回放控制接口与运行模式切换于 `backend/src/api/replay.ts` 和 `backend/src/server.ts`
- [x] T038 将回放事件与真实写入统一接入聚合链路
- [x] T039 在 `frontend/src/components/StatusHeader.tsx` 中展示运行模式与回放状态

## Phase 6: Polish

- [x] T040 更新严格实时架构说明于 `README.md`
- [x] T041 更新快速启动与手工测试文档于 `specs/001-game-status-page/quickstart.md` 和 `specs/001-game-status-page/manual-test.md`
- [x] T042 对齐最终契约、计划和数据模型于 `specs/001-game-status-page/plan.md`、`specs/001-game-status-page/contracts/status-page-api.yaml`、`specs/001-game-status-page/data-model.md`
- [x] T043 运行并记录最终验证结果

## 最终验证结果

- [x] `backend npm run test`
- [x] `backend npm run build`
- [x] `frontend npm run test`
- [x] `frontend npm run build`
