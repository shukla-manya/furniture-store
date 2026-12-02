const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

const defaultCache = "no-store" as RequestCache;
const isrCache = (seconds: number) => ({ next: { revalidate: seconds } } as RequestInit);

export async function serverFetch<T>(
  path: string,
  options: RequestInit & { revalidate?: number } = {}
): Promise<T> {
  const { revalidate, ...init } = options;
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    cache: revalidate != null ? undefined : defaultCache,
    ...(revalidate != null && { next: { revalidate } }),
  });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(data?.error ?? res.statusText);
  return data;
}
