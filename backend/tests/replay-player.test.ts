import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { ReplayPlayer } from "../src/services/replayPlayer.js";
import { IngestService } from "../src/services/ingestService.js";
import { StatusAggregator } from "../src/services/statusAggregator.js";
import { StreamBroker } from "../src/services/streamBroker.js";
import { RealtimeStateStore } from "../src/storage/realtimeStateStore.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const replayScriptPath = path.resolve(
  __dirname,
  "../src/data/replay-scripts/pe-peak-replay.json"
);

describe("ReplayPlayer", () => {
  const players: ReplayPlayer[] = [];

  afterEach(async () => {
    await Promise.all(players.map((player) => player.stop()));
  });

  it("按顺序回放样例脚本并写入状态仓库", async () => {
    const aggregator = new StatusAggregator();
    const store = new RealtimeStateStore(aggregator.createInitialSnapshot("replay", null));
    const broker = new StreamBroker();
    const ingestService = new IngestService(store, aggregator, broker);
    const replayPlayer = new ReplayPlayer({
      scriptPath: replayScriptPath,
      ingestService
    });
    players.push(replayPlayer);

    const status = await replayPlayer.start({ speed: 1000 });

    expect(status.state).toBe("running");

    await new Promise((resolve) => setTimeout(resolve, 80));

    const snapshot = ingestService.getSnapshot();

    expect(snapshot.sequence).toBeGreaterThan(0);
    expect(snapshot.replay?.state === "running" || snapshot.replay?.state === "completed").toBe(true);
    expect(snapshot.modules.every((module) => module.history.length > 0)).toBe(true);
  });
});
