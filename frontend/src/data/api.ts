// 统一 API 客户端。生产环境通过 docker-compose nginx 反代 /api 到 service，
// dev 环境 vite proxy 转发到 localhost:8080。
const BASE = ''

export interface StatusInfo {
  rootPath: string
  childCount: number
  estimatedResponseBytes: number
  maxBufferBytes: number
}

export interface RegisterResult {
  requested: number
  registered: number
  costMs: number
}

export interface ListResult {
  count: number
  costMs: number
  sample: string[]
}

export interface LogEntry {
  seq: number
  ts: number
  level: string
  logger: string
  message: string
}

export interface LogsResult {
  entries: LogEntry[]
  lastSeq: number
}

async function json<T>(url: string, init?: RequestInit): Promise<T> {
  const r = await fetch(url, init)
  if (!r.ok) throw new Error(`${r.status} ${r.statusText}`)
  return r.json() as Promise<T>
}

export const api = {
  health: () => json<{ status: string; rootPath: string }>(`${BASE}/api/health`),
  status: () => json<StatusInfo>(`${BASE}/api/status`),
  registerBatch: (count: number, tenantId: string) =>
    json<RegisterResult>(`${BASE}/api/devices/register-batch?count=${count}&tenantId=${encodeURIComponent(tenantId)}`, {
      method: 'POST',
    }),
  listAll: () => json<ListResult>(`${BASE}/api/devices`),
  logs: (since: number) => json<LogsResult>(`${BASE}/api/logs?since=${since}`),
}
