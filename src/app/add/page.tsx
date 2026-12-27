import { redirect } from "next/navigation";
import { AddPlace } from "@/components/AddPlace";
import { TabBar } from "@/components/TabBar";
import { READONLY } from "@/lib/readonly";

export default function Add() {
  if (READONLY) redirect("/");
  return (
    <main className="mx-auto w-full max-w-md space-y-4 p-4 pb-24">
      <header>
        <h1 className="text-2xl font-semibold">Thêm quán</h1>
        <p className="text-sm text-muted">Dán link từ nút Chia sẻ của Google Maps</p>
      </header>
      <AddPlace />
      <TabBar active="/add" />
    </main>
  );
}
