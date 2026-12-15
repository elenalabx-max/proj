import { redirect } from "next/navigation";

// Today 已經併進 Calendar 成為第一個分頁；舊網址／書籤導過去。
export default function TodayRedirect() {
  redirect("/calendar/today");
}
