-- 0010: private travel journal (per trip). Private by default; entries can be opted into followers/public visibility.

create table public.journal_entries (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null default '' check (char_length(title) <= 140),
  body text not null default '' check (char_length(body) <= 10000),
  place_name text check (place_name is null or char_length(place_name) <= 120),
  entry_at timestamptz not null default now(),
  is_highlight boolean not null default false,
  visibility public.content_visibility not null default 'private',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint journal_not_empty check (char_length(title) > 0 or char_length(body) > 0)
);
create index journal_trip_idx on public.journal_entries (trip_id, entry_at desc);
create index journal_user_idx on public.journal_entries (user_id, entry_at desc);
create trigger journal_updated before update on public.journal_entries for each row execute function public.set_updated_at();

create or replace function public.journal_before_write() returns trigger
language plpgsql security invoker set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    if new.user_id is distinct from auth.uid() then raise exception 'Entry must belong to the caller' using errcode = '42501'; end if;
    if not public.can_edit_trip(new.trip_id) and public.trip_access_role(new.trip_id) is null then
      raise exception 'You are not a member of this trip' using errcode = '42501';
    end if;
  else
    new.trip_id := old.trip_id; new.user_id := old.user_id;
  end if;
  return new;
end $$;
create trigger journal_bw before insert or update on public.journal_entries for each row execute function public.journal_before_write();

alter table public.journal_entries enable row level security;
create policy journal_select on public.journal_entries for select to authenticated, anon using (
  user_id = auth.uid()
  or (visibility <> 'private' and public.can_view_trip(trip_id) and public.can_view_content(user_id, visibility))
);
create policy journal_insert on public.journal_entries for insert to authenticated with check (user_id = auth.uid());
create policy journal_update on public.journal_entries for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy journal_delete on public.journal_entries for delete to authenticated using (user_id = auth.uid());

-- 0011: posts of one author, same row shape as get_home_feed (RLS enforces visibility, blocks, private accounts)
create or replace function public.get_profile_posts(p_user uuid, p_limit int default 20, p_before timestamptz default null, p_before_id uuid default null)
returns table (
  post_id uuid, author_id uuid, username text, display_name text, avatar_url text, post_type public.post_type, caption text,
  destination_id uuid, trip_id uuid, created_at timestamptz, like_count bigint, comment_count bigint, liked_by_me boolean, saved_by_me boolean
) language sql stable security invoker as $$
  select p.id, p.author_id, pr.username, pr.display_name, pr.avatar_url, p.post_type, p.caption, p.destination_id, p.trip_id, p.created_at,
         (select count(*) from public.reactions r where r.post_id = p.id),
         (select count(*) from public.comments c where c.post_id = p.id and c.status = 'visible'),
         exists (select 1 from public.reactions r where r.post_id = p.id and r.user_id = auth.uid()),
         exists (select 1 from public.saved_items s where s.item_type = 'post' and s.item_id = p.id and s.user_id = auth.uid())
  from public.posts p
  join public.profiles pr on pr.id = p.author_id
  where p.author_id = p_user and p.publication_status = 'published'
    and (p_before is null or (p.created_at, p.id) < (p_before, coalesce(p_before_id, 'ffffffff-ffff-ffff-ffff-ffffffffffff'::uuid)))
  order by p.created_at desc, p.id desc
  limit least(greatest(p_limit, 1), 50);
$$;

-- 0012: remaining staff operations (hashtags, settings, analytics series, content review lists). All permission-checked + audited.

create or replace function public.admin_set_hashtag_blocked(p_tag text, p_blocked boolean, p_reason text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public.require_permission('hashtags.manage');
  if char_length(coalesce(p_reason, '')) < 5 then raise exception 'A reason is required' using errcode = '22023'; end if;
  update public.hashtags set is_blocked = p_blocked where tag = lower(p_tag);
  perform public.write_audit('hashtag.' || case when p_blocked then 'block' else 'unblock' end, 'hashtag', lower(p_tag), p_reason);
end $$;

create or replace function public.admin_list_hashtags(p_limit int default 50) returns table (tag text, uses bigint, is_blocked boolean)
language plpgsql stable security definer set search_path = public as $$
begin
  perform public.require_permission('hashtags.manage');
  -- counts only; no post content is returned
  return query select h.tag, (select count(*) from public.post_hashtags ph where ph.hashtag_id = h.id), h.is_blocked from public.hashtags h order by 2 desc, h.tag limit least(p_limit, 200);
end $$;

create or replace function public.admin_update_setting(p_key text, p_value jsonb, p_reason text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public.require_permission('settings.manage');
  if char_length(coalesce(p_reason, '')) < 5 then raise exception 'A reason is required' using errcode = '22023'; end if;
  update public.feature_settings set value = p_value, updated_by = auth.uid(), updated_at = now() where key = p_key;
  if not found then raise exception 'Unknown setting' using errcode = '22023'; end if;
  perform public.write_audit('setting.update', 'setting', p_key, p_reason, jsonb_build_object('value', p_value));
end $$;

-- Daily aggregate counts per event. No user ids, no properties.
create or replace function public.admin_analytics_series(p_days int default 30) returns table (day date, event_name text, events bigint)
language plpgsql stable security definer set search_path = public as $$
begin
  perform public.require_permission('analytics.read');
  return query select (a.created_at at time zone 'utc')::date, a.event_name, count(*) from public.analytics_events a
    where a.created_at > now() - make_interval(days => least(greatest(p_days, 1), 365)) group by 1, 2 order by 1, 2;
end $$;

-- Queue view: report + a SHORT preview of the reported content. Only reported items are ever exposed.
create or replace function public.admin_report_queue(p_status public.report_status default 'open', p_limit int default 25, p_offset int default 0)
returns table (id uuid, target_type public.report_target, target_id uuid, reason text, detail text, status public.report_status, created_at timestamptz,
               reporter_username text, preview text, resolution_note text)
language plpgsql stable security definer set search_path = public as $$
begin
  perform public.require_permission('reports.read');
  return query
    select r.id, r.target_type, r.target_id, r.reason, r.detail, r.status, r.created_at, rp.username,
           case r.target_type
             when 'post' then (select left(p.caption, 200) from public.posts p where p.id = r.target_id)
             when 'comment' then (select left(c.body, 200) from public.comments c where c.id = r.target_id)
             when 'profile' then (select '@' || pr.username from public.profiles pr where pr.id = r.target_id)
             when 'trip' then (select left(t.title, 200) from public.trips t where t.id = r.target_id)
             else null end,
           r.resolution_note
    from public.reports r left join public.profiles rp on rp.id = r.reporter_id
    where r.status = p_status order by r.created_at desc limit least(p_limit, 100) offset greatest(p_offset, 0);
end $$;

-- Public content lists for moderators (only content that is already public)
create or replace function public.admin_list_public_posts(p_limit int default 25, p_offset int default 0)
returns table (id uuid, author_username text, caption text, publication_status public.publication_status, created_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  perform public.require_permission('content.remove');
  return query select p.id, pr.username, left(p.caption, 200), p.publication_status, p.created_at from public.posts p join public.profiles pr on pr.id = p.author_id
    where p.visibility = 'public' and p.publication_status in ('published', 'removed') order by p.created_at desc limit least(p_limit, 100) offset greatest(p_offset, 0);
end $$;

create or replace function public.admin_list_public_trips(p_limit int default 25, p_offset int default 0)
returns table (id uuid, slug text, title text, owner_username text, status public.trip_status, stops bigint, published_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  perform public.require_permission('content.remove');
  return query select t.id, t.slug, t.title, pr.username, t.status, (select count(*) from public.trip_stops s where s.trip_id = t.id), t.published_at
    from public.trips t join public.profiles pr on pr.id = t.owner_id
    where t.visibility = 'public' and t.status in ('planned', 'active', 'completed') order by t.published_at desc nulls last limit least(p_limit, 100) offset greatest(p_offset, 0);
end $$;

create or replace function public.admin_list_recent_comments(p_limit int default 25, p_offset int default 0)
returns table (id uuid, post_id uuid, author_username text, body text, status public.comment_status, created_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  perform public.require_permission('comments.moderate');
  -- comments on public posts only
  return query select c.id, c.post_id, pr.username, left(c.body, 300), c.status, c.created_at from public.comments c
    join public.profiles pr on pr.id = c.author_id join public.posts p on p.id = c.post_id and p.visibility = 'public'
    order by c.created_at desc limit least(p_limit, 100) offset greatest(p_offset, 0);
end $$;
