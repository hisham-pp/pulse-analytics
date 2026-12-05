-- Upgrade analytics RPCs with optional OS filtering and safe funnel matching guards.

drop function if exists public.get_analytics_retention(uuid, timestamptz, text, text, text, text, text, jsonb);
drop function if exists public.get_analytics_funnel(uuid, timestamptz, jsonb, text, text, text, text, jsonb);
drop function if exists public.get_analytics_path_transitions(uuid, timestamptz, text, text, text, text, jsonb);

create or replace function public.get_analytics_retention(
  p_app_id uuid,
  p_since timestamptz,
  p_country text default null,
  p_browser text default null,
  p_os text default null,
  p_device text default null,
  p_utm_source text default null,
  p_path text default null,
  p_props_filter jsonb default null
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_start_day date := (p_since at time zone 'UTC')::date;
  v_end_day date := (now() at time zone 'UTC')::date;
  v_activity jsonb;
  v_cohorts jsonb;
begin
  with filtered as (
    select
      e.visitor_id,
      (e.created_at at time zone 'UTC')::date as event_day,
      date_trunc('week', e.created_at at time zone 'UTC')::date as event_week
    from public.analytics_events e
    where e.app_id = p_app_id
      and e.created_at >= p_since - interval '30 days'
      and (p_country is null or e.country = p_country)
      and (p_browser is null or e.browser = p_browser)
      and (p_os is null or e.os = p_os)
      and (p_device is null or e.device_type = p_device)
      and (p_utm_source is null or e.utm_source = p_utm_source)
      and (p_path is null or e.path = p_path)
      and (p_props_filter is null or e.props @> p_props_filter)
  ),
  days as (
    select generate_series(v_start_day, v_end_day, interval '1 day')::date as day
  ),
  daily_counts as (
    select
      d.day,
      (select count(distinct f.visitor_id) from filtered f where f.event_day = d.day)::int as dau,
      (select count(distinct f.visitor_id) from filtered f where f.event_day between d.day - 6 and d.day)::int as wau,
      (select count(distinct f.visitor_id) from filtered f where f.event_day between d.day - 29 and d.day)::int as mau
    from days d
    order by d.day asc
  )
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'day', to_char(day, 'YYYY-MM-DD'),
        'dau', dau,
        'wau', wau,
        'mau', mau
      )
    ),
    '[]'::jsonb
  )
  into v_activity
  from daily_counts;

  with visitor_weeks as (
    select
      e.visitor_id,
      date_trunc('week', e.created_at at time zone 'UTC')::date as active_week
    from public.analytics_events e
    where e.app_id = p_app_id
      and e.created_at >= p_since - interval '56 days'
      and (p_country is null or e.country = p_country)
      and (p_browser is null or e.browser = p_browser)
      and (p_os is null or e.os = p_os)
      and (p_device is null or e.device_type = p_device)
      and (p_utm_source is null or e.utm_source = p_utm_source)
      and (p_path is null or e.path = p_path)
      and (p_props_filter is null or e.props @> p_props_filter)
    group by e.visitor_id, date_trunc('week', e.created_at at time zone 'UTC')::date
  ),
  first_weeks as (
    select
      visitor_id,
      min(active_week) as cohort_week
    from visitor_weeks
    group by visitor_id
  ),
  cohort_offsets as (
    select
      fw.cohort_week,
      ((vw.active_week - fw.cohort_week) / 7)::int as week_offset,
      count(distinct fw.visitor_id)::int as users
    from first_weeks fw
    join visitor_weeks vw
      on vw.visitor_id = fw.visitor_id
    where fw.cohort_week >= date_trunc('week', (now() - interval '56 days') at time zone 'UTC')::date
    group by fw.cohort_week, ((vw.active_week - fw.cohort_week) / 7)::int
  ),
  cohort_rows as (
    select
      cohort_week,
      max(case when week_offset = 0 then users else 0 end) as cohort_size,
      jsonb_object_agg(week_offset::text, users) filter (where week_offset between 0 and 7) as offsets
    from cohort_offsets
    group by cohort_week
    order by cohort_week desc
    limit 8
  )
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'cohortWeek', to_char(cohort_week, 'YYYY-MM-DD'),
        'cohortSize', cohort_size,
        'retention', offsets
      )
      order by cohort_week desc
    ),
    '[]'::jsonb
  )
  into v_cohorts
  from cohort_rows;

  return jsonb_build_object(
    'activity', v_activity,
    'cohorts', v_cohorts
  );
end;
$$;

revoke all on function public.get_analytics_retention(uuid, timestamptz, text, text, text, text, text, text, jsonb)
  from public, anon;
grant execute on function public.get_analytics_retention(uuid, timestamptz, text, text, text, text, text, text, jsonb)
  to authenticated;

create or replace function public.get_analytics_funnel(
  p_app_id uuid,
  p_since timestamptz,
  p_steps jsonb,
  p_country text default null,
  p_browser text default null,
  p_os text default null,
  p_device text default null,
  p_utm_source text default null,
  p_props_filter jsonb default null
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_step_count int;
  v_idx int;
  v_step jsonb;
  v_match_type text;
  v_value text;
  v_label text;
  v_prev_count int := 0;
  v_first_count int := 0;
  v_curr_count int := 0;
  v_avg_sec numeric := 0;
  v_result jsonb := '[]'::jsonb;
begin
  if p_steps is null or jsonb_typeof(p_steps) <> 'array' then
    return '[]'::jsonb;
  end if;

  v_step_count := least(jsonb_array_length(p_steps), 10);
  if v_step_count = 0 then
    return '[]'::jsonb;
  end if;

  create temporary table if not exists pg_temp.funnel_progress (
    session_id text primary key,
    last_ts timestamptz not null,
    last_id bigint not null,
    delta_ms numeric default 0,
    matched_current boolean not null default true
  ) on commit drop;
  truncate table pg_temp.funnel_progress;

  create temporary table if not exists pg_temp.funnel_events (
    id bigint not null,
    session_id text not null,
    event_type text not null,
    event_name text,
    path text not null,
    click_text text,
    click_selector text,
    click_href text,
    created_at timestamptz not null
  ) on commit drop;
  truncate table pg_temp.funnel_events;

  insert into pg_temp.funnel_events (
    id, session_id, event_type, event_name, path, click_text, click_selector, click_href, created_at
  )
  select
    e.id,
    e.session_id,
    e.event_type,
    e.event_name,
    e.path,
    e.click_text,
    e.click_selector,
    e.click_href,
    e.created_at
  from public.analytics_events e
  where e.app_id = p_app_id
    and e.created_at >= p_since
    and (p_country is null or e.country = p_country)
    and (p_browser is null or e.browser = p_browser)
    and (p_os is null or e.os = p_os)
    and (p_device is null or e.device_type = p_device)
    and (p_utm_source is null or e.utm_source = p_utm_source)
    and (p_props_filter is null or e.props @> p_props_filter);

  for v_idx in 0..(v_step_count - 1) loop
    v_step := p_steps -> v_idx;
    v_label := coalesce(nullif(trim(v_step ->> 'label'), ''), format('Step %s', v_idx + 1));
    v_match_type := coalesce(v_step ->> 'matchType', 'path');
    v_value := coalesce(trim(v_step ->> 'value'), '');

    if v_idx = 0 then
      insert into pg_temp.funnel_progress (session_id, last_ts, last_id, delta_ms, matched_current)
      select distinct on (fe.session_id)
        fe.session_id,
        fe.created_at,
        fe.id,
        0::numeric,
        true
      from pg_temp.funnel_events fe
      where v_value <> ''
        and (
          (v_match_type = 'path' and fe.event_type = 'pageview' and fe.path = v_value)
          or (v_match_type = 'event' and (fe.event_name = v_value or fe.event_type = v_value))
          or (v_match_type = 'click' and fe.event_type in ('click', 'outbound', 'download') and (
            coalesce(fe.click_text, '') ilike '%' || v_value || '%'
            or coalesce(fe.click_selector, '') ilike '%' || v_value || '%'
            or coalesce(fe.click_href, '') ilike '%' || v_value || '%'
          ))
        )
      order by fe.session_id, fe.created_at asc, fe.id asc;
    else
      update pg_temp.funnel_progress set matched_current = false;

      with next_matches as (
        select distinct on (fp.session_id)
          fp.session_id,
          fe.created_at as matched_ts,
          fe.id as matched_id,
          fp.last_ts as prev_ts
        from pg_temp.funnel_progress fp
        join pg_temp.funnel_events fe
          on fe.session_id = fp.session_id
         and (fe.created_at, fe.id) > (fp.last_ts, fp.last_id)
        where v_value <> ''
          and (
            (v_match_type = 'path' and fe.event_type = 'pageview' and fe.path = v_value)
            or (v_match_type = 'event' and (fe.event_name = v_value or fe.event_type = v_value))
            or (v_match_type = 'click' and fe.event_type in ('click', 'outbound', 'download') and (
              coalesce(fe.click_text, '') ilike '%' || v_value || '%'
              or coalesce(fe.click_selector, '') ilike '%' || v_value || '%'
              or coalesce(fe.click_href, '') ilike '%' || v_value || '%'
            ))
          )
        order by fp.session_id, fe.created_at asc, fe.id asc
      )
      update pg_temp.funnel_progress fp
      set
        last_ts = nm.matched_ts,
        last_id = nm.matched_id,
        delta_ms = extract(epoch from (nm.matched_ts - nm.prev_ts)) * 1000,
        matched_current = true
      from next_matches nm
      where fp.session_id = nm.session_id;

      delete from pg_temp.funnel_progress where not matched_current;
    end if;

    select count(*)::int, coalesce(round(avg(delta_ms) / 1000.0, 1), 0)
    into v_curr_count, v_avg_sec
    from pg_temp.funnel_progress;

    if v_idx = 0 then
      v_first_count := v_curr_count;
      v_prev_count := v_curr_count;
    end if;

    v_result := v_result || jsonb_build_array(
      jsonb_build_object(
        'step', v_idx + 1,
        'label', v_label,
        'matchType', v_match_type,
        'value', v_value,
        'sessions', v_curr_count,
        'conversionPct', case when v_first_count > 0 then round((v_curr_count::numeric / v_first_count) * 100, 1) else 0 end,
        'dropOffPct', case when v_idx = 0 or v_prev_count = 0 then 0 else round(((v_prev_count - v_curr_count)::numeric / v_prev_count) * 100, 1) end,
        'avgStepSeconds', v_avg_sec
      )
    );

    v_prev_count := v_curr_count;
  end loop;

  return v_result;
end;
$$;

revoke all on function public.get_analytics_funnel(uuid, timestamptz, jsonb, text, text, text, text, text, jsonb)
  from public, anon;
grant execute on function public.get_analytics_funnel(uuid, timestamptz, jsonb, text, text, text, text, text, jsonb)
  to authenticated;

create or replace function public.get_analytics_path_transitions(
  p_app_id uuid,
  p_since timestamptz,
  p_country text default null,
  p_browser text default null,
  p_os text default null,
  p_device text default null,
  p_utm_source text default null,
  p_props_filter jsonb default null
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_transitions jsonb;
begin
  with ordered_views as (
    select
      e.session_id,
      e.visitor_id,
      e.path,
      lead(e.path) over (partition by e.session_id order by e.created_at asc, e.id asc) as next_path
    from public.analytics_events e
    where e.app_id = p_app_id
      and e.event_type = 'pageview'
      and e.created_at >= p_since
      and (p_country is null or e.country = p_country)
      and (p_browser is null or e.browser = p_browser)
      and (p_os is null or e.os = p_os)
      and (p_device is null or e.device_type = p_device)
      and (p_utm_source is null or e.utm_source = p_utm_source)
      and (p_props_filter is null or e.props @> p_props_filter)
  ),
  edges as (
    select
      path as from_path,
      coalesce(next_path, '(exit)') as to_path,
      count(*)::int as transitions,
      count(distinct visitor_id)::int as unique_visitors
    from ordered_views
    where next_path is null or next_path <> path
    group by path, coalesce(next_path, '(exit)')
    order by transitions desc
    limit 60
  )
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'fromPath', from_path,
        'toPath', to_path,
        'count', transitions,
        'uniqueVisitors', unique_visitors
      )
    ),
    '[]'::jsonb
  )
  into v_transitions
  from edges;

  return v_transitions;
end;
$$;

revoke all on function public.get_analytics_path_transitions(uuid, timestamptz, text, text, text, text, text, jsonb)
  from public, anon;
grant execute on function public.get_analytics_path_transitions(uuid, timestamptz, text, text, text, text, text, jsonb)
  to authenticated;
