import { useEffect, useEffectEvent, useState } from "react";
import type { RealtimeSnapshot, StreamConnectionStatus } from "../types/status";
import { parseStreamEnvelope, validateSnapshot } from "../utils/status";

interface UseStatusStreamOptions {
  enabled: boolean;
  streamUrl: string;
  onSnapshot: (snapshot: RealtimeSnapshot) => void;
}

export function useStatusStream({ enabled, streamUrl, onSnapshot }: UseStatusStreamOptions) {
  const [connectionStatus, setConnectionStatus] = useState<StreamConnectionStatus>(
    enabled ? "connecting" : "idle"
  );
  const [streamError, setStreamError] = useState<string | null>(null);

  const handleSnapshot = useEffectEvent((snapshot: RealtimeSnapshot) => {
    onSnapshot(snapshot);
  });

  useEffect(() => {
    if (!enabled) {
      setConnectionStatus("idle");
      setStreamError(null);
      return;
    }

    if (typeof EventSource === "undefined") {
      setConnectionStatus("error");
      setStreamError("当前环境不支持 SSE");
      return;
    }

    setConnectionStatus("connecting");
    setStreamError(null);

    const eventSource = new EventSource(streamUrl);

    eventSource.addEventListener("open", () => {
      setConnectionStatus("open");
      setStreamError(null);
    });

    eventSource.addEventListener("snapshot", (event) => {
      try {
        const envelope = parseStreamEnvelope((event as MessageEvent<string>).data);

        if (envelope.payload) {
          handleSnapshot(validateSnapshot(envelope.payload));
          setConnectionStatus("open");
          setStreamError(null);
        }
      } catch (error) {
        setConnectionStatus("error");
        setStreamError(error instanceof Error ? error.message : "实时事件解析失败");
      }
    });

    eventSource.addEventListener("error", () => {
      setConnectionStatus("connecting");
      setStreamError("实时连接中断，正在尝试重连");
    });

    return () => {
      eventSource.close();
    };
  }, [enabled, streamUrl]);

  return {
    connectionStatus,
    streamError
  };
}
