-- Conserva las firmas HTTP y los permisos de cada RPC. Las implementaciones
-- privilegiadas quedan en un esquema dedicado que no se expone a PostgREST.
create schema tvl_internal;
revoke all on schema tvl_internal from public, anon, authenticated, service_role;
grant usage on schema tvl_internal to anon, authenticated, service_role;

do $migrate$
declare
  f record;
  params text;
  stmt text;
  role_name text;
  migrated integer := 0;
begin
  for f in
    select p.oid, p.proname, p.pronargs, p.proretset, p.provolatile, p.proisstrict,
      pg_get_function_arguments(p.oid) as args,
      pg_get_function_result(p.oid) as result,
      oidvectortypes(p.proargtypes) as types,
      obj_description(p.oid, 'pg_proc') as doc
    from pg_proc p
    where p.pronamespace = 'public'::regnamespace and p.prokind = 'f' and p.prosecdef
      and p.proname in (
      'admin_set_role',
      'cancel_account_deletion',
      'claim_tracked_experience',
      'company_profile',
      'delete_legal_resource',
      'delete_my_comment',
      'editorial_add_suggestion',
      'editorial_apply_proposal',
      'editorial_delete_suggestion',
      'editorial_existing_guides',
      'editorial_guide_content',
      'editorial_save_draft',
      'editorial_save_proposal',
      'editorial_search_gaps',
      'editorial_set_status',
      'experience_engagement',
      'get_public_experience',
      'get_tracked_experience',
      'list_comments',
      'list_experiences',
      'log_search',
      'mark_notifications_read',
      'merge_companies',
      'moderate_comment',
      'moderate_experience',
      'moderation_comments',
      'moderation_queue',
      'my_experience_history',
      'my_experiences',
      'my_notifications',
      'process_account_deletion',
      'public_guide_order',
      'publish_company_response',
      'purge_expired_records',
      'register_guide_view',
      'request_account_deletion',
      'resolve_appeal',
      'resolve_claim',
      'resolve_company_suggestion',
      'resolve_report',
      'search_companies',
      'search_guides',
      'set_account_suspension',
      'set_comments_enabled',
      'submit_anonymous_experience',
      'unread_notifications_count',
      'withdraw_my_experience'
      )
  loop
    select string_agg('$' || i, ', ' order by i) into params from generate_series(1, f.pronargs) i;
    stmt := format('select %stvl_internal.%I(%s)', case when f.proretset then '* from ' else '' end,
                    f.proname, coalesce(params, ''));
    execute format('alter function public.%I(%s) set schema tvl_internal', f.proname, f.types);
    execute format('create function public.%I(%s) returns %s language sql security invoker %s %s set search_path = %L as %L',
      f.proname, f.args, f.result,
      case f.provolatile when 's' then 'stable' when 'i' then 'immutable' else 'volatile' end,
      case when f.proisstrict then 'strict' else '' end, '', stmt);
    execute format('revoke all on function public.%I(%s) from public, anon, authenticated, service_role', f.proname, f.types);
    foreach role_name in array array['anon','authenticated','service_role'] loop
      if has_function_privilege(role_name, f.oid, 'execute') then
        execute format('grant execute on function public.%I(%s) to %I', f.proname, f.types, role_name);
      end if;
    end loop;
    if f.doc is not null then
      execute format('comment on function public.%I(%s) is %L', f.proname, f.types, f.doc);
    end if;
    migrated := migrated + 1;
  end loop;
  if migrated <> 47 then raise exception 'Catálogo de RPC inesperado (%)', migrated; end if;
end $migrate$;

-- Separar lectura anónima de lectura autenticada sin ampliar el acceso.
alter policy "experiencias públicas" on public.experiences to anon;
alter policy "experiencias propias" on public.experiences
  using (status in ('publicada', 'en_disputa') or author_id = (select auth.uid()) or (select private.is_moderator()));
drop policy "experiencias para moderación" on public.experiences;

-- La lectura para administradores ya está en las dos políticas SELECT.
drop policy "guías gestionadas por administración" on public.legal_resources;
drop policy "fuentes gestionadas por administración" on public.legal_resource_sources;
do $policies$
declare
  t text;
  p record;
  q text;
begin
  foreach t in array array['legal_resources','legal_resource_sources'] loop
    execute format('create policy admin_insert on public.%I for insert to authenticated with check ((select private.is_admin()))', t);
    execute format('create policy admin_update on public.%I for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()))', t);
    execute format('create policy admin_delete on public.%I for delete to authenticated using ((select private.is_admin()))', t);
  end loop;

  -- Una consulta por sentencia. Mantener nombres, roles, condiciones y
  -- el carácter restrictivo de las políticas existentes.
  for p in select * from pg_policies where schemaname='public'
    and tablename in ('admin_roles','appeals','company_claims','company_suggestions','content_reports',
      'experience_comments','experience_reactions','experiences','notifications','profiles')
    and policyname <> 'experiencias propias'
    and (qual like '%auth.uid()%' or with_check like '%auth.uid()%')
  loop
    q := format('alter policy %I on public.%I', p.policyname, p.tablename);
    if p.qual is not null then q := q || ' using (' || replace(p.qual,'auth.uid()', '(select auth.uid())') || ')'; end if;
    if p.with_check is not null then q := q || ' with check (' || replace(p.with_check,'auth.uid()', '(select auth.uid())') || ')'; end if;
    execute q;
  end loop;
end $policies$;
notify pgrst, 'reload schema';
