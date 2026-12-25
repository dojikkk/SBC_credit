export type ApiError = { error: string; [key: string]: unknown };

export async function call<T>(url: string, body?: object): Promise<({ ok: true } & { data: T }) | { ok: false; error: ApiError }> {
  try {
    const res = await fetch(url, body
      ? { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }
      : { cache: "no-store" });
    const data = await res.json();
    return res.ok ? { ok: true, data } : { ok: false, error: data };
  } catch {
    return { ok: false, error: { error: "인터넷 연결을 확인하고 다시 눌러주세요." } };
  }
}
