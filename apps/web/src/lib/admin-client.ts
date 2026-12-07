export async function adminClientRequest<T>(
  path: string,
  options?: {
    method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
    body?: unknown;
  },
): Promise<T> {
  const clean = path.replace(/^\/+/, '');
  const res = await fetch(`/api/admin/proxy/${clean}`, {
    method: options?.method ?? 'GET',
    headers: options?.body ? { 'Content-Type': 'application/json' } : undefined,
    body: options?.body ? JSON.stringify(options.body) : undefined,
  });

  const payload = (await res.json().catch(() => ({}))) as T & {
    message?: string | string[];
    error?: string;
  };

  if (!res.ok) {
    const rawMsg =
      payload.error ||
      (Array.isArray(payload.message) ? payload.message.join(', ') : payload.message) ||
      `Request failed (${res.status})`;
    throw new Error(rawMsg);
  }

  return payload;
}
