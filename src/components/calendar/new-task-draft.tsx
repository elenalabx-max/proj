"use client";

import { useEffect, useRef, useState } from "react";
import { useCreateTask } from "@/hooks/use-tasks";
import { useAreas } from "@/hooks/use-areas";
import { useProjects } from "@/hooks/use-projects";
import { errorMessage } from "@/lib/errors";
import { minutesToTime } from "@/lib/date";

export type TaskDraft = {
  columnKey: string;
  date: string;
  areaType: "work" | "personal";
  startMin: number;
  minutes: number;
};

const POPOVER_HEIGHT = 120;

function lastProjectKey(areaType: string) {
  return `aftertask:last-project:${areaType}`;
}

function durationLabel(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h && m) return `${h} 小時 ${m} 分`;
  return h ? `${h} 小時` : `${m} 分`;
}

// 在時間軸上拖出（或點出）一段時間後跳出的小表單：只要填標題、選 Project，
// Enter 就建立。時段和預計工時直接用拖出來的範圍，不用再開 Detail Panel。
// 這裡一定要打標題才會真的寫進 DB，手滑點到空白處按 Esc 就沒事，不會多出
// 一筆「新任務」。
export function NewTaskDraft({
  draft,
  top,
  gridHeight,
  alignRight,
  onClose,
}: {
  draft: TaskDraft;
  top: number;
  gridHeight: number;
  alignRight: boolean;
  onClose: () => void;
}) {
  const createTask = useCreateTask();
  const { data: areas } = useAreas();
  const { data: projects } = useProjects();
  const areaId = areas?.find((a) => a.type === draft.areaType)?.id ?? null;
  const areaProjects = (projects ?? []).filter(
    (p) => p.area_id === areaId && p.status !== "completed" && p.status !== "archived",
  );

  const [title, setTitle] = useState("");
  // 你 88% 的任務都掛在 Project 下，預設帶入這個 Area 上次用的 Project，
  // 連續排同一個專案的時段時不用每次重選。
  const [projectId, setProjectId] = useState<string>(() =>
    typeof window === "undefined" ? "" : localStorage.getItem(lastProjectKey(draft.areaType)) ?? "",
  );
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, [draft]);

  // 上次用的 Project 被封存／完成了就不要硬塞一個看不到的值進去。
  const validProjectId = areaProjects.some((p) => p.id === projectId) ? projectId : "";

  const endMin = draft.startMin + draft.minutes;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed || createTask.isPending) return;
    setError(null);
    try {
      await createTask.mutateAsync({
        title: trimmed,
        area_id: areaId,
        project_id: validProjectId || null,
        scheduled_date: draft.date,
        scheduled_start: minutesToTime(draft.startMin),
        scheduled_end: minutesToTime(endMin),
        is_all_day: false,
        estimated_minutes: draft.minutes,
      });
      localStorage.setItem(lastProjectKey(draft.areaType), validProjectId);
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  // 時間軸外框是 overflow-hidden：靠近底部就改顯示在選取範圍上方，
  // 右半邊的欄位就往左展開，才不會被裁掉。
  const blockBottom = top + draft.minutes;
  const popoverTop =
    blockBottom + 4 + POPOVER_HEIGHT > gridHeight ? Math.max(0, top - POPOVER_HEIGHT - 4) : blockBottom + 4;

  return (
    <form
      onSubmit={submit}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        if (e.key === "Escape") onClose();
      }}
      className={`absolute z-40 w-60 space-y-1.5 rounded-lg border border-neutral-200 bg-white p-2.5 text-xs shadow-lg ${
        alignRight ? "right-1" : "left-1"
      }`}
      style={{ top: popoverTop }}
    >
      <div className="flex items-center justify-between font-mono text-[11px] text-neutral-500">
        <span>
          {minutesToTime(draft.startMin)}–{minutesToTime(endMin)} · 預計 {durationLabel(draft.minutes)}
        </span>
        <button type="button" onClick={onClose} className="px-1 text-neutral-400 hover:text-neutral-700" title="取消（Esc）">
          ✕
        </button>
      </div>
      <input
        ref={inputRef}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="任務名稱，Enter 建立"
        className="w-full rounded border border-neutral-300 px-2 py-1 text-sm outline-none focus:border-neutral-500"
      />
      <select
        value={validProjectId}
        onChange={(e) => setProjectId(e.target.value)}
        className="w-full rounded border border-neutral-300 px-1.5 py-1 text-xs"
      >
        <option value="">不掛 Project</option>
        {areaProjects.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </select>
      {error && <p className="text-[11px] text-red-600">{error}</p>}
    </form>
  );
}
