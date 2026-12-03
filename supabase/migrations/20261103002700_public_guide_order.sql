-- Fecha de primera publicación y agregado público para ordenar el índice.
alter table public.legal_resources add column published_at timestamptz;

-- El historial distingue la primera publicación de una edición posterior.
-- No inventar una fecha si no quedó un evento histórico.
-- La carga de metadatos no es una nueva edición del contenido.
alter table public.legal_resources disable trigger legal_resources_touch;
with first_publication as (
  select target_id, min(created_at) as published_at
  from public.moderation_events
  where target_type = 'legal_resource' and new_status = 'publicado'
  group by target_id
)
update public.legal_resources as r
set published_at = p.published_at
from first_publication as p
where p.target_id = r.id;
alter table public.legal_resources enable trigger legal_resources_touch;

create function private.capture_guide_publication()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' then
    new.published_at := old.published_at;
  else
    new.published_at := null;
  end if;
  if new.status = 'publicado' then
    new.published_at := coalesce(new.published_at, now());
  end if;
  return new;
end;
$$;

revoke all on function private.capture_guide_publication() from public, anon, authenticated;
create trigger legal_resources_capture_publication
  before insert or update of status, published_at on public.legal_resources
  for each row execute function private.capture_guide_publication();

-- Se comparten solo totales de guías publicadas. Ni el historial de
-- moderación ni la tabla interna de estadísticas se vuelven públicos.
create function public.public_guide_order()
returns table (resource_id uuid, published_at timestamptz, views bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select r.id, r.published_at, coalesce(s.views, 0::bigint)
  from public.legal_resources as r
  left join public.legal_resource_stats as s on s.resource_id = r.id
  where r.status = 'publicado'
  order by r.id;
$$;

revoke all on function public.public_guide_order() from public, anon, authenticated;
grant execute on function public.public_guide_order() to anon, authenticated;
