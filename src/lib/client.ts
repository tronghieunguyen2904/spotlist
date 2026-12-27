/** fetch JSON cho Client Component; hết phiên thì về trang đăng nhập. */
export async function request<T>(url: string, method = "GET", body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => null);
  // Cố ý tải lại toàn trang để proxy kiểm tra cookie mới.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  if (res.status === 401 && url !== "/api/login") window.location.assign("/login");
  if (!res.ok) throw new Error(data?.error ?? "Có lỗi xảy ra.");
  return data as T;
}
