-- Las guías jurídicas y las notas de actualidad se revisan de forma distinta.
-- Sin reclasificar el contenido anterior ni ampliar el acceso de escritura.
alter table public.legal_resources
  add column content_kind text not null default 'legal'
    constraint legal_resources_content_kind_check check (content_kind in ('legal', 'informativa')),
  add column editorial_reviewed_at date;

alter table public.legal_resources
  drop constraint legal_resources_publish_requires_verification,
  add constraint legal_resources_publish_requires_verification
    check (status <> 'publicado' or
      (content_kind = 'legal' and last_verified_at is not null)
      or (content_kind = 'informativa' and editorial_reviewed_at is not null)),
  add constraint legal_resources_distinct_review_types
    check ((content_kind <> 'informativa' or (last_verified_at is null and verified_by is null))
      and (content_kind <> 'legal' or editorial_reviewed_at is null));

-- Misma autorización, funciones RPC y transacción para redactar; el parámetro
-- opcional conserva los clientes anteriores, que crean guías jurídicas.
drop function public.editorial_save_draft(uuid, text, text, text, text, text, jsonb, text);

create function public.editorial_save_draft(
  p_id uuid, p_slug text, p_title text, p_summary text, p_content text, p_category_slug text default null,
  p_sources jsonb default '[]'::jsonb, p_topic text default null, p_content_kind text default 'legal'
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_suggestion public.guide_suggestions;
  v_slug text;
  v_resource uuid;
  v_source jsonb;
  attempt int := 0;
begin
  if not private.is_redactor() then
    raise exception using errcode = '42501', message = 'VL403: solo la redacción guarda borradores';
  end if;
  select * into v_suggestion from public.guide_suggestions where id = p_id for update;
  if v_suggestion.id is null or v_suggestion.status <> 'pedida' or v_suggestion.kind <> 'nueva' then
    perform private.raise_business_error('VL085', 'Solo se redacta una sugerencia de guía nueva que la administración pidió.');
  end if;
  if jsonb_typeof(coalesce(p_sources, '[]'::jsonb)) <> 'array' or jsonb_array_length(coalesce(p_sources, '[]'::jsonb)) = 0 then
    perform private.raise_business_error('VL086', 'La guía necesita al menos una fuente.');
  end if;
  if not private.valid_suggestion_sources(p_sources) then
    perform private.raise_business_error('VL080', 'Cada fuente necesita un nombre y una dirección http(s).');
  end if;

  loop
    v_slug := case when attempt = 0 then p_slug else left(p_slug, 75) || '-' || (attempt + 1) end;
    exit when not exists (select 1 from public.legal_resources where slug = v_slug);
    attempt := attempt + 1;
    if attempt > 5 then
      perform private.raise_business_error('VL072', 'Ya existe una guía con una dirección muy parecida.');
    end if;
  end loop;

  insert into public.legal_resources (slug, title, summary, content, category_slug, topic, status, content_kind)
  values (v_slug, trim(p_title), trim(p_summary), trim(p_content), nullif(p_category_slug, ''),
          coalesce(nullif(p_topic, ''), v_suggestion.topic, ''), 'borrador', p_content_kind)
  returning id into v_resource;

  for v_source in select * from jsonb_array_elements(p_sources) loop
    insert into public.legal_resource_sources (resource_id, label, publisher, url, accessed_at)
    values (v_resource, trim(v_source ->> 'label'), coalesce(nullif(trim(v_source ->> 'publisher'), ''), 'Fuente'),
            v_source ->> 'url', coalesce((v_source ->> 'accessed_at')::date, current_date))
    on conflict (resource_id, url) do nothing;
  end loop;

  update public.guide_suggestions
     set status = 'redactada', draft_resource_id = v_resource, drafted_at = now()
   where id = p_id;
  return v_resource;
end;
$$;

revoke all on function public.editorial_save_draft(uuid, text, text, text, text, text, jsonb, text, text) from public, anon;
grant execute on function public.editorial_save_draft(uuid, text, text, text, text, text, jsonb, text, text) to authenticated;
