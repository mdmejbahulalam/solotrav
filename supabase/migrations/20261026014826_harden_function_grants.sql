-- Copied from the hosted project's migration history (harden_function_grants).
do $$
declare r record;
begin
  -- trigger functions are never meant to be called through the API
  for r in select p.oid::regprocedure as sig from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.prorettype = 'trigger'::regtype loop
    execute format('revoke execute on function %s from public, anon, authenticated', r.sig);
  end loop;
  -- signed-in-only operations: anonymous callers get no access
  for r in select p.oid::regprocedure as sig from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and (p.proname like 'admin\_%' or p.proname in (
             'request_account_deletion','cancel_account_deletion','create_direct_conversation','ensure_destination','track_event',
             'staff_read_journey_points','recompute_journey_stats','sync_journey_points','start_journey','finish_journey',
             'export_my_data','mark_notifications_read','get_home_feed','suggest_users','reorder_trip_stops','require_permission')) loop
    execute format('revoke execute on function %s from public, anon', r.sig);
    execute format('grant execute on function %s to authenticated', r.sig);
  end loop;
end $$;

alter function public.set_updated_at() set search_path = public;
alter function public.is_privileged_context() set search_path = public;
alter function public.trip_progress(uuid) set search_path = public;
alter function public.haversine_m(double precision, double precision, double precision, double precision) set search_path = public;
