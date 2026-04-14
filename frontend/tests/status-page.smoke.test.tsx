import { render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "../src/App";
import type { RealtimeSnapshot } from "../src/types/status";

const snapshotFixture: RealtimeSnapshot = {
  summary: {
    status: "warning",
    message: "部分链路出现波动，建议持续观察匹配与语音状态。",
    updatedAt: "2026-04-14 20:00:00",
    metrics: {
      onlineUsers: 1124000,
      qps: 17920,
      successRate: 98.8,
      avgLatencyMs: 112,
      p95LatencyMs: 248,
      disconnectRate: 0.42,
      roomCount: 1260,
      matchCount: 860,
      paymentSuccessRate: 98.9
    }
  },
  modules: [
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
      id: "matchmaking",
      name: "匹配服务",
      status: "warning",
      summary: "匹配耗时升高，但当前仍可正常进入对局。",
      history: [{ index: 0, status: "warning", label: "2026-04-14 20:00:00" }],
      metrics: {
        qps: 3100,
        successRate: 98.7,
        avgLatencyMs: 158,
        p95LatencyMs: 326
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
      status: "warning",
      summary: "语音服务偶发延迟，可能影响组队沟通。",
      history: [{ index: 0, status: "warning", label: "2026-04-14 20:00:00" }],
      metrics: {
        qps: 2800,
        successRate: 97.6,
        avgLatencyMs: 176,
        p95LatencyMs: 248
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
        successRate: 99.1,
        avgLatencyMs: 126,
        paymentSuccessRate: 98.9
      },
      updatedAt: "2026-04-14 20:00:00"
    }
  ],
  updatedAt: "2026-04-14T12:00:00.000Z",
  mode: "replay",
  sequence: 3,
  replay: {
    scriptId: "pe-peak-replay",
    name: "和平精英晚高峰状态回放",
    state: "running",
    currentStep: 3,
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

  close() {}
}

describe("StatusPage 首屏渲染", () => {
  beforeEach(() => {
    MockEventSource.instances = [];
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => snapshotFixture
      })
    );
    vi.stubGlobal("EventSource", MockEventSource as unknown as typeof EventSource);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("渲染整体状态、模式和模块卡片", async () => {
    render(<App />);

    expect(screen.getByText("正在获取实时状态快照...")).toBeInTheDocument();

    await waitFor(() =>
      expect(screen.getByRole("heading", { name: "和平精英游戏状态" })).toBeInTheDocument()
    );

    expect(screen.getByText("样例顺序回放")).toBeInTheDocument();
    expect(screen.getByText(/回放 进行中 3\/5/)).toBeInTheDocument();
    expect(screen.getByLabelText("核心指标摘要")).toBeInTheDocument();

    const grid = screen.getByLabelText("模块状态列表");
    expect(within(grid).getByText("登录服务")).toBeInTheDocument();
    expect(within(grid).getByText("匹配服务")).toBeInTheDocument();
    expect(within(grid).getByText("支付服务")).toBeInTheDocument();
  });
});
