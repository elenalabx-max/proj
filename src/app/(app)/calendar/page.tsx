"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { LAST_CALENDAR_TAB_KEY } from "@/lib/calendar-tab";

const VALID_TABS = ["/calendar/today", "/calendar/3days", "/calendar/week", "/calendar/month"];

export default function CalendarIndexPage() {
  const router = useRouter();

  useEffect(() => {
    const last = localStorage.getItem(LAST_CALENDAR_TAB_KEY);
    router.replace(last && VALID_TABS.includes(last) ? last : "/calendar/today");
  }, [router]);

  return null;
}
