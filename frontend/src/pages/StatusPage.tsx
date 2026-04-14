import { useEffect, useState } from "react";
import { StatusCard } from "../components/StatusCard";
import { StatusHeader } from "../components/StatusHeader";
import { StatusLegend } from "../components/StatusLegend";
import { useStatusStream } from "../hooks/useStatusStream";
import { getStatusSnapshot, getStatusStreamUrl } from "../services/statusService";
import type { RealtimeSnapshot } from "../types/status";

export function StatusPage() {
  const [snapshot, setSnapshot] = useState<RealtimeSnapshot | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [streamEnabled, setStreamEnabled] = useState(false);

  useEffect(() => {
    let disposed = false;

    const loadSnapshot = async () => {
      try {
        const nextSnapshot = await getStatusSnapshot();

        if (!disposed) {
          setSnapshot(nextSnapshot);
          setLoadError(null);
        }
      } catch (error) {
        if (!disposed) {
          setLoadError(error instanceof Error ? error.message : "状态快照加载失败");
        }
      } finally {
        if (!disposed) {
          setStreamEnabled(true);
        }
      }
    };

    void loadSnapshot();

    return () => {
      disposed = true;
    };
  }, []);

  const { connectionStatus, streamError } = useStatusStream({
    enabled: streamEnabled,
    streamUrl: getStatusStreamUrl(),
    onSnapshot: (nextSnapshot) => {
      setSnapshot((currentSnapshot) => {
        if (!currentSnapshot || nextSnapshot.sequence >= currentSnapshot.sequence) {
          return nextSnapshot;
        }

        return currentSnapshot;
      });
      setLoadError(null);
    }
  });

  if (!snapshot) {
    return (
      <main className="status-page">
        <section className="status-empty-panel">
          <h1>和平精英游戏状态</h1>
          <p>{loadError ?? "正在获取实时状态快照..."}</p>
        </section>
      </main>
    );
  }

  return (
    <main className="status-page">
      <StatusHeader
        summary={snapshot.summary}
        mode={snapshot.mode}
        replay={snapshot.replay}
        connectionStatus={connectionStatus}
        streamError={streamError ?? loadError}
      />

      <section className="status-page__intro">
        <p>
          当前页面通过“首屏快照 + SSE 推送”展示和平精英核心链路状态。展示数据默认走样例顺序回放，
          但后端同时保留真实可直接调用的写入接口，后续可以接入正式监控或业务聚合源。
        </p>
        <StatusLegend />
      </section>

      <section className="status-grid" aria-label="模块状态列表">
        {snapshot.modules.map((module) => (
          <StatusCard key={module.id} module={module} />
        ))}
      </section>
    </main>
  );
}
