// Supabase 的 PostgrestError 是純物件、不是真的 Error 子類別，err instanceof
// Error 永遠是 false——直接顯示我們自己的萬用訊息，把 Postgres 真正回來的
// 錯誤內容（例如「欄位不存在」「RLS 擋掉」）蓋掉，等於白做了錯誤處理。
export function errorMessage(err: unknown, fallback = "新增失敗，請再試一次"): string {
  if (err instanceof Error) return err.message;
  if (err && typeof err === "object" && "message" in err && typeof (err as { message: unknown }).message === "string") {
    return (err as { message: string }).message;
  }
  return fallback;
}
