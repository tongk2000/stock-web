-- ============================================================
-- favorites: 사용자가 정한 순서(드래그 정렬)
--
-- 1. sort_order 열. 지금 있는 행은 사용자별 created_at 순으로 0부터 채운다.
--    새로 더한 행(insert, 로그인 때 로컬 병합)은 null 이고 앱은
--    sort_order asc nulls last, created_at asc 로 읽어 맨 뒤에 붙는다.
-- 2. 순서 바꾸기는 reorder_favorites(codes) 하나로 한다(목록 전체를 한 번에).
--    security invoker 라 RLS 가 그대로 걸린다: 본인 행만 update 하는 정책과
--    sort_order 열만의 update 권한을 준다(테이블 단위 UPDATE 는 거둔다.
--    favorites 에는 지금까지 update 정책이 없어 막혀 있던 것과 같다).
-- ============================================================

alter table public.favorites add column sort_order integer;

update public.favorites f
set sort_order = r.rn - 1
from (
  select user_id, stock_code,
         row_number() over (partition by user_id order by created_at, stock_code) as rn
  from public.favorites
) r
where f.user_id = r.user_id and f.stock_code = r.stock_code;

create policy "favorites_update" on public.favorites
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

revoke update on public.favorites from anon, authenticated;
grant update (sort_order) on public.favorites to authenticated;

-- codes 의 순서대로 sort_order 를 0, 1, 2 … 로 다시 매긴다. codes 에 없는 본인 행은 그대로 둔다.
create or replace function public.reorder_favorites(codes text[])
returns void
language sql
security invoker
set search_path = public
as $$
  update public.favorites f
  set sort_order = array_position(codes, f.stock_code) - 1
  where f.user_id = auth.uid()
    and f.stock_code = any(codes);
$$;

revoke execute on function public.reorder_favorites(text[]) from public, anon;
grant execute on function public.reorder_favorites(text[]) to authenticated;

notify pgrst, 'reload schema';
