import { act, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { StatusPage } from "../src/pages/StatusPage";
import type { RealtimeSnapshot } from "../src/types/status";

const baseSnapshot: RealtimeSnapshot = {
  summary: {
    status: "normal",
    message: "和平精英核心服务运行正常，当前状态稳定。",
    updatedAt: "2026-04-14 20:00:00",
    metrics: {
      onlineUsers: 1124000,
      qps: 17920,
      successRate: 99.2,
      avgLatencyMs: 86,
      p95LatencyMs: 140,
      disconnectRate: 0.18,
      roomCount: 1260,
      matchCount: 860,
      paymentSuccessRate: 99.1
    }
  },
  modules: [
    {
      id: "matchmaking",
      name: "匹配服务",
      status: "normal",
      summary: "匹配队列运行稳定，玩家可正常进入对局。",
      history: [{ index: 0, status: "normal", label: "2026-04-14 20:00:00" }],
      metrics: {
        qps: 3100,
        successRate: 99.5,
        avgLatencyMs: 96,
        p95LatencyMs: 188,
        matchCount: 860
      },
      updatedAt: "2026-04-14 20:00:00"
    },
    {
      id: "login",
      name: "登录服务",
      status: "normal",
      summary: "玩家登录与鉴权链路运行稳定。",
      history: [{ index: 0, status: "normal", label: "2026-04-14 20:00:00" }],
      metrics: {
        onlineUsers: 1085000,
        qps: 6200,
        successRate: 99.7,
        avgLatencyMs: 68
      },
      updatedAt: "2026-04-14 20:00:00"
    },
    {
      id: "lobby",
      name: "大厅服务",
      status: "normal",
      summary: "大厅入口与组队流程响应正常。",
      history: [{ index: 0, status: "normal", label: "2026-04-14 20:00:00" }],
      metrics: {
        onlineUsers: 1124000,
        qps: 5400,
        successRate: 99.8,
        avgLatencyMs: 72
      },
      updatedAt: "2026-04-14 20:00:00"
    },
    {
      id: "battle",
      name: "对局服务",
      status: "normal",
      summary: "战斗房间创建与结算表现稳定。",
      history: [{ index: 0, status: "normal", label: "2026-04-14 20:00:00" }],
      metrics: {
        onlineUsers: 1124000,
        roomCount: 1260,
        matchCount: 840,
        disconnectRate: 0.18
      },
      updatedAt: "2026-04-14 20:00:00"
    },
    {
      id: "voice",
      name: "语音服务",
      status: "normal",
      summary: "队伍语音与战局语音当前可正常使用。",
      history: [{ index: 0, status: "normal", label: "2026-04-14 20:00:00" }],
      metrics: {
        qps: 2800,
        successRate: 99.4,
        avgLatencyMs: 88,
        p95LatencyMs: 142
      },
      updatedAt: "2026-04-14 20:00:00"
    },
    {
      id: "payment",
      name: "支付服务",
      status: "normal",
      summary: "充值与礼包支付链路当前稳定。",
      history: [{ index: 0, status: "normal", label: "2026-04-14 20:00:00" }],
      metrics: {
        qps: 420,
        successRate: 99.2,
        avgLatencyMs: 104,
        paymentSuccessRate: 99.1
      },
      updatedAt: "2026-04-14 20:00:00"
    }
  ],
  updatedAt: "2026-04-14T12:00:00.000Z",
  mode: "replay",
  sequence: 1,
  replay: {
    scriptId: "pe-peak-replay",
    name: "和平精英晚高峰状态回放",
    state: "running",
    currentStep: 1,
    totalSteps: 5,
    loop: true,
    speed: 1
  }
};

class MockEventSource {
  static instances: MockEventSource[] = [];

  readonly listeners = new Map<string, Array<(event: MessageEvent<string> | Event) => void>>();

  constructor(public readonly url: string) {
    MockEventSource.instances.push(this);
  }

  addEventListener(type: string, listener: (event: MessageEvent<string> | Event) => void) {
    const listeners = this.listeners.get(type) ?? [];
    listeners.push(listener);
    this.listeners.set(type, listeners);
  }

  dispatch(type: string, data?: unknown) {
    const listeners = this.listeners.get(type) ?? [];
    const event =
      data === undefined
        ? new Event(type)
        : ({ data: JSON.stringify(data) } as MessageEvent<string>);
    listeners.forEach((listener) => listener(event));
  }

  close() {}
}

describe("StatusPage SSE 更新", () => {
  beforeEach(() => {
    MockEventSource.instances = [];
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => baseSnapshot
      })
    );
    vi.stubGlobal("EventSource", MockEventSource as unknown as typeof EventSource);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("收到 snapshot 事件后更新页面", async () => {
    render(<StatusPage />);

    await waitFor(() => expect(screen.getByText("匹配服务")).toBeInTheDocument());

    await waitFor(() => expect(MockEventSource.instances.length).toBe(1));

    const eventSource = MockEventSource.instances[0];

    await act(async () => {
      eventSource.dispatch("open");
      eventSource.dispatch("snapshot", {
        event: "snapshot",
        sequence: 2,
        sentAt: "2026-04-14T12:00:03.000Z",
        payload: {
          ...baseSnapshot,
          sequence: 2,
          summary: {
            ...baseSnapshot.summary,
            status: "warning",
            message: "部分链路出现波动，建议持续观察匹配与语音状态。"
          },
          modules: baseSnapshot.modules.map((module) =>
            module.id === "matchmaking"
              ? {
                  ...module,
                  status: "warning",
                  summary: "匹配耗时升高，但当前仍可正常进入对局。",
                  metrics: {
                    ...module.metrics,
                    avgLatencyMs: 168,
                    p95LatencyMs: 332
                  }
                }
              : module
          )
        }
      });
    });

    await waitFor(() =>
      expect(screen.getByText("匹配耗时升高，但当前仍可正常进入对局。")).toBeInTheDocument()
    );
    expect(screen.getAllByText(/SSE/).length).toBeGreaterThan(0);
  });
});
