import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/server.js";

describe("POST /api/ingest/metrics", () => {
  it("接受合法写入并更新快照", async () => {
    const app = createApp({ runtimeMode: "live" });

    const response = await request(app).post("/api/ingest/metrics").send({
      eventId: "payment-1",
      moduleId: "payment",
      timestamp: "2026-04-14T12:00:00.000Z",
      sourceMode: "live",
      qps: 420,
      successRate: 99.1,
      avgLatencyMs: 126,
      p95LatencyMs: 200,
      paymentSuccessRate: 98.9
    });

    expect(response.status).toBe(202);
    expect(response.body.accepted).toBe(true);

    const snapshotResponse = await request(app).get("/api/status-page/snapshot");
    const paymentModule = snapshotResponse.body.modules.find(
      (module: { id: string }) => module.id === "payment"
    );

    expect(paymentModule.metrics.paymentSuccessRate).toBe(98.9);
    expect(paymentModule.history.length).toBe(1);
  });

  it("拒绝非法写入", async () => {
    const app = createApp({ runtimeMode: "live" });

    const response = await request(app).post("/api/ingest/metrics").send({
      eventId: "",
      moduleId: "unknown",
      timestamp: "invalid",
      sourceMode: "live"
    });

    expect(response.status).toBe(400);
    expect(response.body.accepted).toBe(false);
    expect(response.body.message).toMatch(/eventId|moduleId|timestamp|指标字段/);
  });

  it("会将明显未来的时间矫正为服务端当前时间", async () => {
    const app = createApp({ runtimeMode: "live" });

    await request(app).post("/api/ingest/metrics").send({
      eventId: "future-time-1",
      moduleId: "payment",
      timestamp: "2099-01-01T00:00:00.000Z",
      sourceMode: "live",
      qps: 430,
      successRate: 98.9,
      avgLatencyMs: 120,
      p95LatencyMs: 210,
      paymentSuccessRate: 98.7
    });

    const snapshotResponse = await request(app).get("/api/status-page/snapshot");
    const updatedAt = new Date(snapshotResponse.body.updatedAt).getTime();

    expect(Math.abs(Date.now() - updatedAt)).toBeLessThan(10000);
  });
});
