-- submit_request only saves coordinates, the map filters on lat/lng
create or replace function public.fill_care_resource_latlng()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.lat := public.st_y(new.coordinates::public.geometry);
  new.lng := public.st_x(new.coordinates::public.geometry);
  return new;
end;
$$;

drop trigger if exists fill_care_resource_latlng on public.care_resources;
create trigger fill_care_resource_latlng
  before insert on public.care_resources
  for each row
  when (new.coordinates is not null and (new.lat is null or new.lng is null))
  execute function public.fill_care_resource_latlng();
