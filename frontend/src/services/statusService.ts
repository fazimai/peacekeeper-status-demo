import type { RealtimeSnapshot } from "../types/status";
import { validateSnapshot } from "../utils/status";

const STATUS_API_BASE_URL =
  import.meta.env.VITE_STATUS_API_BASE_URL ?? "http://localhost:3001";

export async function getStatusSnapshot(): Promise<RealtimeSnapshot> {
  const response = await fetch(`${STATUS_API_BASE_URL}/api/status-page/snapshot`);

  if (!response.ok) {
    throw new Error(`状态快照请求失败：${response.status}`);
  }

  const payload = (await response.json()) as RealtimeSnapshot;
  return validateSnapshot(payload);
}

export function getStatusStreamUrl(): string {
  return `${STATUS_API_BASE_URL}/api/status-page/stream`;
}
