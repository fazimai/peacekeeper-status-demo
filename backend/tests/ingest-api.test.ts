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
});
