-- ============================================================
-- 0012_task_actual_minutes.sql
-- 實際工時的規則（依序）：
--   1. 手動填了 tasks.actual_minutes_manual → 用手動值（可以比預計少或多）
--   2. 有計時／手動記錄的 time_logs → 用記錄加總
--   3. 都沒有、但任務已完成 → 視同照預計時間做完，實際 = 預計
--   4. 其他 → 0
-- 大部分任務都是排好時段、做完直接打勾，很少開計時器，以前完成的任務
-- 實際工時全是 0，專案統計的「實際／差異」沒有意義。
--
-- 順便修兩個舊 View 的問題：
--   * 舊寫法 left join subtasks + `tl.task_id = t.id or tl.subtask_id = st.id`
--     會讓「直接記在 Task 上的 log」每多一個 Subtask 就被多算一次。
--     time_logs_one_owner 保證一筆 log 只屬於 task／subtask／todo 其中一個，
--     所以分開加總不會重複。
--   * 沒設 security_invoker，View 會用 owner 權限跑、繞過 RLS。
-- ============================================================

alter table tasks
  add column actual_minutes_manual int check (actual_minutes_manual >= 0);

create or replace view task_actual_minutes
with (security_invoker = on) as
with logged as (
  select
    t.id as task_id,
    t.user_id,
    t.status,
    t.estimated_minutes,
    t.actual_minutes_manual,
    coalesce((select sum(tl.duration_minutes) from time_logs tl where tl.task_id = t.id), 0)
      + coalesce((
          select sum(tl.duration_minutes)
          from time_logs tl
          join subtasks st on st.id = tl.subtask_id
          where st.task_id = t.id
        ), 0) as logged_minutes
  from tasks t
)
select
  task_id,
  user_id,
  (case
    when actual_minutes_manual is not null then actual_minutes_manual
    when logged_minutes > 0 then logged_minutes
    when status = 'completed' and estimated_minutes is not null then estimated_minutes
    else 0
  end)::int as actual_minutes,
  logged_minutes::int as logged_minutes,
  (case
    when actual_minutes_manual is not null then 'manual'
    when logged_minutes > 0 then 'logged'
    when status = 'completed' and estimated_minutes is not null then 'estimate'
    else 'none'
  end) as actual_source
from logged;
