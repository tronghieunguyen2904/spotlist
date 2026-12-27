"use client";

import { useState } from "react";
import { card, errorBox, field, primaryButton } from "@/components/ui/styles";
import { request } from "@/lib/client";

export default function Login() {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const password = new FormData(event.currentTarget).get("password");
    setBusy(true);
    setError("");
    try {
      await request("/api/login", "POST", { password });
      // Cố ý tải lại toàn trang để proxy kiểm tra cookie mới.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/");
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-4 p-4">
      <div className="text-center">
        <h1 className="text-2xl font-semibold">SpotList</h1>
        <p className="text-sm text-muted">Quán đã lưu của bạn</p>
      </div>
      <form onSubmit={submit} className={`${card} space-y-3`}>
        <input name="password" type="password" required autoComplete="current-password" aria-label="Mật khẩu" placeholder="Mật khẩu" className={field} />
        <button disabled={busy} className={`${primaryButton} w-full`}>{busy ? "Đang vào…" : "Đăng nhập"}</button>
        {error && <p role="alert" className={errorBox}>{error}</p>}
      </form>
    </main>
  );
}
