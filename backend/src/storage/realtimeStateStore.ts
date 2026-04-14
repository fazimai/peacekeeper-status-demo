import type { RealtimeSnapshot } from "../types/status.js";

export class RealtimeStateStore {
  private snapshot: RealtimeSnapshot;

  constructor(initialSnapshot: RealtimeSnapshot) {
    this.snapshot = structuredClone(initialSnapshot);
  }

  getSnapshot(): RealtimeSnapshot {
    return structuredClone(this.snapshot);
  }

  setSnapshot(snapshot: RealtimeSnapshot): RealtimeSnapshot {
    this.snapshot = structuredClone(snapshot);
    return this.getSnapshot();
  }
}
