import type { RealtimeSnapshot, StreamEnvelope } from "../types/status.js";

export type SnapshotListener = (payload: StreamEnvelope) => void;

export class StreamBroker {
  private nextId = 1;
  private readonly listeners = new Map<number, SnapshotListener>();

  subscribe(listener: SnapshotListener): () => void {
    const id = this.nextId;
    this.nextId += 1;
    this.listeners.set(id, listener);

    return () => {
      this.listeners.delete(id);
    };
  }

  publishSnapshot(snapshot: RealtimeSnapshot): void {
    const envelope: StreamEnvelope = {
      event: "snapshot",
      sequence: snapshot.sequence,
      sentAt: new Date().toISOString(),
      payload: snapshot
    };

    this.listeners.forEach((listener) => listener(envelope));
  }

  listenerCount(): number {
    return this.listeners.size;
  }
}
