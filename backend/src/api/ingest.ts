import type { Request, Response } from "express";
import type { MetricIngestEvent } from "../types/status.js";
import type { IngestService } from "../services/ingestService.js";

export function createIngestHandler(ingestService: IngestService) {
  return (request: Request, response: Response) => {
    try {
      const payload = request.body as MetricIngestEvent;
      const snapshot = ingestService.ingestEvent(payload, { mode: "live" });

      response.status(202).json({
        accepted: true,
        sequence: snapshot.sequence,
        updatedAt: snapshot.updatedAt
      });
    } catch (error) {
      response.status(400).json({
        accepted: false,
        message: error instanceof Error ? error.message : "写入失败"
      });
    }
  };
}
