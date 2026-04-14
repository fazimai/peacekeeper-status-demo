import type { Request, Response } from "express";
import type { IngestService } from "../services/ingestService.js";
import type { StreamBroker } from "../services/streamBroker.js";
import type { StreamEnvelope } from "../types/status.js";

const SSE_HEADERS = {
  "Content-Type": "text/event-stream",
  "Cache-Control": "no-cache, no-transform",
  Connection: "keep-alive",
  "X-Accel-Buffering": "no"
};

export function createStatusSnapshotHandler(ingestService: IngestService) {
  return (_request: Request, response: Response) => {
    response.json(ingestService.getSnapshot());
  };
}

export function createStatusStreamHandler(ingestService: IngestService, broker: StreamBroker) {
  return (_request: Request, response: Response) => {
    response.writeHead(200, SSE_HEADERS);
    response.flushHeaders?.();
    response.write("retry: 3000\n\n");

    const sendEnvelope = (envelope: StreamEnvelope) => {
      response.write(`event: ${envelope.event}\n`);
      response.write(`data: ${JSON.stringify(envelope)}\n\n`);
    };

    const currentSnapshot = ingestService.getSnapshot();
    sendEnvelope({
      event: "snapshot",
      sequence: currentSnapshot.sequence,
      sentAt: new Date().toISOString(),
      payload: currentSnapshot
    });

    const unsubscribe = broker.subscribe(sendEnvelope);
    const heartbeatTimer = setInterval(() => {
      sendEnvelope({
        event: "heartbeat",
        sequence: ingestService.getSnapshot().sequence,
        sentAt: new Date().toISOString()
      });
    }, 15000);

    response.on("close", () => {
      clearInterval(heartbeatTimer);
      unsubscribe();
      response.end();
    });
  };
}
