-- set when the address only geocoded to a neighbourhood or street: the map draws a circle this wide instead of a pin
alter table public.care_resources
  add column if not exists radius_m integer check (radius_m > 0);
