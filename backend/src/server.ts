import path from "node:path";
import { fileURLToPath } from "node:url";
import cors from "cors";
import express from "express";
import { createIngestHandler } from "./api/ingest.js";
import {
  createReplayStartHandler,
  createReplayStatusHandler,
  createReplayStopHandler
} from "./api/replay.js";
import {
  createStatusSnapshotHandler,
  createStatusStreamHandler
} from "./api/status-page.js";
import { ReplayPlayer } from "./services/replayPlayer.js";
import { IngestService } from "./services/ingestService.js";
import { StatusAggregator } from "./services/statusAggregator.js";
import { StreamBroker } from "./services/streamBroker.js";
import { RealtimeStateStore } from "./storage/realtimeStateStore.js";
import type { RuntimeMode } from "./types/status.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_REPLAY_SCRIPT_PATH = path.resolve(
  __dirname,
  "./data/replay-scripts/pe-peak-replay.json"
);

export interface CreateAppOptions {
  runtimeMode?: RuntimeMode;
  replayScriptPath?: string;
  autoStartReplay?: boolean;
  replayLoop?: boolean;
  replaySpeed?: number;
}

export interface RealtimeRuntime {
  ingestService: IngestService;
  replayPlayer: ReplayPlayer;
  broker: StreamBroker;
  runtimeMode: RuntimeMode;
}

export function resolveRuntimeMode(input?: string): RuntimeMode {
  if (input === "live") {
    return "live";
  }

  if (input === "mock") {
    return "mock";
  }

  return "replay";
}

export function createApp(options: CreateAppOptions = {}) {
  const app = express();
  const runtimeMode = options.runtimeMode ?? resolveRuntimeMode(process.env.STATUS_RUNTIME_MODE);
  const aggregator = new StatusAggregator();
  const initialReplay =
    runtimeMode === "replay"
      ? {
          scriptId: "pending",
          name: "样例回放待启动",
          state: "idle" as const,
          currentStep: 0,
          totalSteps: 0,
          loop: false,
          speed: 1
        }
      : null;
  const initialSnapshot = aggregator.createInitialSnapshot(runtimeMode, initialReplay);
  const store = new RealtimeStateStore(initialSnapshot);
  const broker = new StreamBroker();
  const ingestService = new IngestService(store, aggregator, broker);
  const replayPlayer = new ReplayPlayer({
    scriptPath: options.replayScriptPath ?? DEFAULT_REPLAY_SCRIPT_PATH,
    ingestService
  });

  const runtime: RealtimeRuntime = {
    ingestService,
    replayPlayer,
    broker,
    runtimeMode
  };

  app.locals.realtime = runtime;

  app.use(cors());
  app.use(express.json());

  app.get("/health", (_request, response) => {
    response.json({
      ok: true,
      runtimeMode,
      listeners: broker.listenerCount()
    });
  });

  app.get("/api/status-page/snapshot", createStatusSnapshotHandler(ingestService));
  app.get("/api/status-page", createStatusSnapshotHandler(ingestService));
  app.get("/api/status-page/stream", createStatusStreamHandler(ingestService, broker));
  app.post("/api/ingest/metrics", createIngestHandler(ingestService));
  app.get("/api/replay/status", createReplayStatusHandler(replayPlayer));
  app.post("/api/replay/start", createReplayStartHandler(replayPlayer));
  app.post("/api/replay/stop", createReplayStopHandler(replayPlayer));

  if (runtimeMode === "replay" && options.autoStartReplay) {
    void replayPlayer.start({
      loop: options.replayLoop ?? true,
      speed: options.replaySpeed ?? 1
    });
  }

  return app;
}

if (process.env.NODE_ENV !== "test") {
  const port = Number(process.env.PORT ?? 3001);
  const runtimeMode = resolveRuntimeMode(process.env.STATUS_RUNTIME_MODE);
  const app = createApp({
    runtimeMode,
    autoStartReplay: runtimeMode === "replay"
  });

  app.listen(port, () => {
    console.log(`Status backend listening on http://localhost:${port} (runtimeMode=${runtimeMode})`);
  });
}
