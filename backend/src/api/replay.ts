import type { Request, Response } from "express";
import type { ReplayPlayer } from "../services/replayPlayer.js";

export function createReplayStatusHandler(replayPlayer: ReplayPlayer) {
  return async (_request: Request, response: Response) => {
    response.json(await replayPlayer.getStatus());
  };
}

export function createReplayStartHandler(replayPlayer: ReplayPlayer) {
  return async (request: Request, response: Response) => {
    try {
      const loop = request.body?.loop === true;
      const speed = typeof request.body?.speed === "number" ? request.body.speed : 1;

      if (typeof speed !== "number" || Number.isNaN(speed) || speed <= 0) {
        response.status(400).json({
          accepted: false,
          message: "speed 必须为大于 0 的数字"
        });
        return;
      }

      const status = await replayPlayer.start({ loop, speed });
      response.json(status);
    } catch (error) {
      response.status(400).json({
        accepted: false,
        message: error instanceof Error ? error.message : "回放启动失败"
      });
    }
  };
}

export function createReplayStopHandler(replayPlayer: ReplayPlayer) {
  return async (_request: Request, response: Response) => {
    response.json(await replayPlayer.stop());
  };
}
