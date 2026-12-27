import { Bookmark, CirclePlus } from "lucide-react";
import Link from "next/link";
import { READONLY } from "@/lib/readonly";

const TABS = [
  { href: "/", label: "Đã lưu", icon: Bookmark },
  { href: "/add", label: "Thêm", icon: CirclePlus },
] as const;

export function TabBar({ active }: { active: (typeof TABS)[number]["href"] }) {
  return (
    <nav className="fixed inset-x-0 bottom-0 border-t border-border-strong bg-surface pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto flex max-w-md">
        {TABS.filter((tab) => !READONLY || tab.href !== "/add").map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} aria-current={href === active ? "page" : undefined} className="flex flex-1 flex-col items-center gap-1 py-2 text-xs text-muted aria-[current=page]:font-semibold aria-[current=page]:text-primary">
            <Icon className="size-5" />
            {label}
          </Link>
        ))}
      </div>
    </nav>
  );
}
