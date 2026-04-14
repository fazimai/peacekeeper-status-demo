import { once } from "node:events";
import type { AddressInfo } from "node:net";
import { afterEach, describe, expect, it } from "vitest";
import { createApp } from "../src/server.js";
import type { RealtimeRuntime } from "../src/server.js";

describe("GET /api/status-page/stream", () => {
  const servers: Array<{ close: () => void }> = [];

  afterEach(() => {
    servers.forEach((server) => server.close());
    servers.length = 0;
  });

  it("推送初始快照与后续更新", async () => {
    const app = createApp({ runtimeMode: "live" });
    const runtime = app.locals.realtime as RealtimeRuntime;
    const server = app.listen(0);
    servers.push(server);
    await once(server, "listening");

    const port = (server.address() as AddressInfo).port;
    const response = await fetch(`http://127.0.0.1:${port}/api/status-page/stream`, {
      headers: {
        Accept: "text/event-stream"
      }
    });

    expect(response.ok).toBe(true);
    expect(response.headers.get("content-type")).toContain("text/event-stream");

    runtime.ingestService.ingestEvent({
      eventId: "battle-1",
      moduleId: "battle",
      timestamp: "2026-04-14T12:00:00.000Z",
      sourceMode: "live",
      onlineUsers: 1200000,
      successRate: 99.4,
      disconnectRate: 0.2,
      roomCount: 1200,
      matchCount: 830
    });

    const snapshots = await readSnapshotEvents(response, 2);

    expect(snapshots[0].sequence).toBe(0);
    expect(snapshots[1].sequence).toBeGreaterThan(0);
    expect(
      snapshots[1].modules.find((module) => module.id === "battle")?.metrics.roomCount
    ).toBe(1200);
  }, 10000);
});

async function readSnapshotEvents(
  response: Response,
  expectedCount: number
): Promise<Array<{ sequence: number; modules: Array<{ id: string; metrics: Record<string, number> }> }>> {
  const reader = response.body?.getReader();

  if (!reader) {
    throw new Error("未获取到 SSE 响应体");
  }

  const decoder = new TextDecoder();
  const snapshots: Array<{
    sequence: number;
    modules: Array<{ id: string; metrics: Record<string, number> }>;
  }> = [];
  let buffer = "";

  try {
    while (snapshots.length < expectedCount) {
      const { done, value } = await reader.read();

      if (done) {
        break;
      }

      buffer += decoder.decode(value, { stream: true });

      while (true) {
        const separatorIndex = buffer.indexOf("\n\n");

        if (separatorIndex === -1) {
          break;
        }

        const chunk = buffer.slice(0, separatorIndex);
        buffer = buffer.slice(separatorIndex + 2);

        if (!chunk.includes("event: snapshot")) {
          continue;
        }

        const dataLine = chunk
          .split("\n")
          .find((line) => line.startsWith("data: "));

        if (!dataLine) {
          continue;
        }

        const envelope = JSON.parse(dataLine.slice(6)) as {
          payload?: {
            sequence: number;
            modules: Array<{ id: string; metrics: Record<string, number> }>;
          };
        };

        if (envelope.payload) {
          snapshots.push(envelope.payload);
        }
      }
    }
  } finally {
    await reader.cancel();
  }

  if (snapshots.length < expectedCount) {
    throw new Error("未读取到足够的 snapshot 事件");
  }

  return snapshots;
}
