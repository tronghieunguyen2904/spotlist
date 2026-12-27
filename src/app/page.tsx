import { SavedList } from "@/components/SavedList";
import { TabBar } from "@/components/TabBar";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-md p-4 pb-24">
      <SavedList />
      <TabBar active="/" />
    </main>
  );
}
