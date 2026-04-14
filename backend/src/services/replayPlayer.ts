import { readFile } from "node:fs/promises";
import type { ReplayScript, ReplayStatus } from "../types/status.js";
import type { IngestService } from "./ingestService.js";

interface ReplayPlayerOptions {
  scriptPath: string;
  ingestService: IngestService;
}

interface StartReplayOptions {
  loop?: boolean;
  speed?: number;
}

export class ReplayPlayer {
  private script: ReplayScript | null = null;
  private readonly timers = new Set<NodeJS.Timeout>();
  private status: ReplayStatus = {
    scriptId: "pending",
    name: "未加载回放脚本",
    state: "idle",
    currentStep: 0,
    totalSteps: 0,
    loop: false,
    speed: 1
  };

  constructor(private readonly options: ReplayPlayerOptions) {}

  async getStatus(): Promise<ReplayStatus> {
    await this.ensureScript();
    return { ...this.status };
  }

  async start(startOptions: StartReplayOptions = {}): Promise<ReplayStatus> {
    const script = await this.ensureScript();
    const loop = startOptions.loop ?? false;
    const speed = normalizeReplaySpeed(startOptions.speed);

    this.stopInternal(false);
    this.status = {
      scriptId: script.scriptId,
      name: script.name,
      state: "running",
      currentStep: 0,
      totalSteps: script.steps.length,
      loop,
      speed
    };
    this.options.ingestService.setReplayStatus(this.status, "replay");

    for (const [index, step] of script.steps.entries()) {
      const delay = Math.max(0, Math.floor(step.offsetMs / speed));

      if (delay === 0) {
        void this.runStep(index);
        continue;
      }

      const timer = setTimeout(() => {
        void this.runStep(index);
        this.timers.delete(timer);
      }, delay);

      this.timers.add(timer);
    }

    const lastOffset = script.steps.at(-1)?.offsetMs ?? 0;
    const completionDelay = Math.max(0, Math.floor(lastOffset / speed)) + 20;
    const completionTimer = setTimeout(() => {
      void this.completeIfNeeded();
      this.timers.delete(completionTimer);
    }, completionDelay);

    this.timers.add(completionTimer);

    return { ...this.status };
  }

  async stop(): Promise<ReplayStatus> {
    await this.ensureScript();
    this.stopInternal(true);
    return { ...this.status };
  }

  private async runStep(stepIndex: number): Promise<void> {
    const script = await this.ensureScript();
    const step = script.steps[stepIndex];

    if (!step || this.status.state !== "running") {
      return;
    }

    const runtimeTimestamp = new Date().toISOString();

    for (const event of step.events) {
      this.options.ingestService.ingestEvent(
        {
          ...event,
          timestamp: runtimeTimestamp
        },
        { mode: "replay" }
      );
    }

    this.status = {
      ...this.status,
      currentStep: stepIndex + 1
    };
    this.options.ingestService.setReplayStatus(this.status, "replay");
  }

  private async completeIfNeeded(): Promise<void> {
    const script = await this.ensureScript();

    if (this.status.state !== "running") {
      return;
    }

    if (this.status.loop) {
      await this.start({ loop: true, speed: this.status.speed });
      return;
    }

    this.status = {
      ...this.status,
      scriptId: script.scriptId,
      name: script.name,
      state: "completed",
      currentStep: script.steps.length
    };
    this.options.ingestService.setReplayStatus(this.status, "replay");
  }

  private stopInternal(publish: boolean): void {
    this.timers.forEach((timer) => clearTimeout(timer));
    this.timers.clear();

    if (publish && this.script) {
      this.status = {
        ...this.status,
        scriptId: this.script.scriptId,
        name: this.script.name,
        state: "stopped"
      };
      this.options.ingestService.setReplayStatus(this.status, "replay");
    }
  }

  private async ensureScript(): Promise<ReplayScript> {
    if (this.script) {
      return this.script;
    }

    const fileContent = await readFile(this.options.scriptPath, "utf8");
    const parsed = JSON.parse(fileContent) as ReplayScript;

    if (!parsed.scriptId?.trim() || !parsed.name?.trim() || !Array.isArray(parsed.steps) || parsed.steps.length === 0) {
      throw new Error("回放脚本不合法");
    }

    this.script = parsed;
    this.status = {
      scriptId: parsed.scriptId,
      name: parsed.name,
      state: "idle",
      currentStep: 0,
      totalSteps: parsed.steps.length,
      loop: false,
      speed: 1
    };

    return parsed;
  }
}

function normalizeReplaySpeed(value?: number): number {
  if (typeof value !== "number" || Number.isNaN(value) || value <= 0) {
    return 1;
  }

  return Number(value.toFixed(2));
}
