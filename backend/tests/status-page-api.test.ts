import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/server.js";
import type { RealtimeRuntime } from "../src/server.js";

describe("GET /api/status-page/snapshot", () => {
  it("返回完整的实时快照结构", async () => {
    const app = createApp({ runtimeMode: "live" });
    const runtime = app.locals.realtime as RealtimeRuntime;

    runtime.ingestService.ingestEvent({
      eventId: "login-1",
      moduleId: "login",
      timestamp: "2026-04-14T12:00:00.000Z",
      sourceMode: "live",
      onlineUsers: 1000000,
      qps: 6200,
      successRate: 99.6,
      avgLatencyMs: 82,
      p95LatencyMs: 136
    });

    const response = await request(app).get("/api/status-page/snapshot");

    expect(response.status).toBe(200);
    expect(response.body.mode).toBe("live");
    expect(response.body.summary.metrics.onlineUsers).toBe(1000000);
    expect(response.body.summary.status).toBe("warning");
    expect(response.body.modules).toHaveLength(6);
    expect(response.body.modules[0].history.length).toBeGreaterThan(0);
  });
});
