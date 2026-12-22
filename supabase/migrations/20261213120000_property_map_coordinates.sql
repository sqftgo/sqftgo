-- Persist property map pins so public map never re-geocodes listings.
alter table public.properties
  add column if not exists latitude double precision,
  add column if not exists longitude double precision,
  add column if not exists formatted_address text,
  add column if not exists place_id text,
  add column if not exists pin_adjusted boolean not null default false;

alter table public.properties
  drop constraint if exists properties_latitude_range;
alter table public.properties
  add constraint properties_latitude_range
  check (latitude is null or (latitude >= -90 and latitude <= 90));

alter table public.properties
  drop constraint if exists properties_longitude_range;
alter table public.properties
  add constraint properties_longitude_range
  check (longitude is null or (longitude >= -180 and longitude <= 180));

comment on column public.properties.latitude is 'Property pin latitude (WGS84). Saved at list time; do not re-geocode on read.';
comment on column public.properties.longitude is 'Property pin longitude (WGS84). Saved at list time; do not re-geocode on read.';
comment on column public.properties.formatted_address is 'Human-readable address from Places / Geocoding at pin time.';
comment on column public.properties.place_id is 'Google Place ID when selected via Places Autocomplete.';
comment on column public.properties.pin_adjusted is 'True when the lister dragged the pin away from the Places default.';

create index if not exists properties_map_active_coords_idx
  on public.properties (status, latitude, longitude)
  where status = 'active'
    and latitude is not null
    and longitude is not null;
