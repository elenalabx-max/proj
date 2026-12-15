"use client";

import { useEffect } from "react";
import Link from "next/link";
import { LAST_CALENDAR_TAB_KEY } from "@/lib/calendar-tab";
import { usePathname } from "next/navigation";
import { AreaProjectFilter } from "@/components/calendar/area-project-filter";


const TABS = [
  { href: "/calendar/today", label: "Today" },
  { href: "/calendar/3days", label: "3 Days" },
  { href: "/calendar/week", label: "Week" },
  { href: "/calendar/month", label: "Month" },
];

export default function CalendarLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  // 記住上次看的分頁，下次從側欄或登入進 /calendar 直接回到那裡。
  useEffect(() => {
    const tab = TABS.find((t) => pathname.startsWith(t.href));
    if (tab) localStorage.setItem(LAST_CALENDAR_TAB_KEY, tab.href);
  }, [pathname]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-neutral-900">Calendar</h1>
        <div className="flex gap-1 rounded-md border border-neutral-200 bg-white p-0.5">
          {TABS.map((t) => (
            <Link
              key={t.href}
              href={t.href}
              className={`rounded px-3 py-1 text-sm font-medium ${
                pathname.startsWith(t.href)
                  ? "bg-neutral-900 text-white"
                  : "text-neutral-600 hover:bg-neutral-100"
              }`}
            >
              {t.label}
            </Link>
          ))}
        </div>
      </div>

      <AreaProjectFilter />

      <div className="min-w-0">{children}</div>
    </div>
  );
}
