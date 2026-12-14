-- Local seed: single admin (not shown on public login UI) + optional demo user/broker.
-- Defaults match README local credentials.
-- CRITICAL: Change these passwords before ANY shared, staging, or production use.
-- Production must never rely on seed.sql demo accounts.

create extension if not exists pgcrypto with schema extensions;

-- Fixed UUIDs for reproducible local seeds
-- admin:   a0000000-0000-4000-8000-000000000001
-- broker:  a0000000-0000-4000-8000-000000000002
-- user:    a0000000-0000-4000-8000-000000000003
-- service: a0000000-0000-4000-8000-000000000004

create or replace function public.seed_auth_user(
  p_id uuid,
  p_email text,
  p_password text,
  p_name text
)
returns void
language plpgsql
security definer
set search_path = public, auth, extensions
as $$
begin
  if exists (select 1 from auth.users where id = p_id) then
    return;
  end if;

  insert into auth.users (
    instance_id,
    id,
    aud,
    role,
    email,
    encrypted_password,
    email_confirmed_at,
    raw_app_meta_data,
    raw_user_meta_data,
    created_at,
    updated_at,
    confirmation_token,
    recovery_token,
    email_change_token_new,
    email_change
  ) values (
    '00000000-0000-0000-0000-000000000000',
    p_id,
    'authenticated',
    'authenticated',
    p_email,
    extensions.crypt(p_password, extensions.gen_salt('bf')),
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    jsonb_build_object('name', p_name),
    now(),
    now(),
    '',
    '',
    '',
    ''
  );

  if not exists (
    select 1 from auth.identities
    where user_id = p_id and provider = 'email'
  ) then
    insert into auth.identities (
      id,
      user_id,
      identity_data,
      provider,
      provider_id,
      last_sign_in_at,
      created_at,
      updated_at
    ) values (
      gen_random_uuid(),
      p_id,
      jsonb_build_object('sub', p_id::text, 'email', p_email),
      'email',
      p_id::text,
      now(),
      now(),
      now()
    );
  end if;
end;
$$;

select public.seed_auth_user(
  'a0000000-0000-4000-8000-000000000001'::uuid,
  'admin@sqftgo.com',
  'sqftgo26',
  'Super Admin'
);

select public.seed_auth_user(
  'a0000000-0000-4000-8000-000000000002'::uuid,
  'broker@sqftgo.com',
  'sqftgo26',
  'Rajesh Mehta'
);

select public.seed_auth_user(
  'a0000000-0000-4000-8000-000000000003'::uuid,
  'user@sqftgo.com',
  'sqftgo26',
  'Arjun Sharma'
);

select public.seed_auth_user(
  'a0000000-0000-4000-8000-000000000004'::uuid,
  'service@sqftgo.com',
  'sqftgo26',
  'Meera Patel'
);

-- Promote the single seeded admin (trigger always inserts role=user)
update public.profiles
set
  role = 'admin',
  name = 'Super Admin'
where id = 'a0000000-0000-4000-8000-000000000001'::uuid;

update public.profiles
set
  role = 'broker',
  name = 'Rajesh Mehta'
where id = 'a0000000-0000-4000-8000-000000000002'::uuid;

update public.profiles
set name = 'Arjun Sharma'
where id = 'a0000000-0000-4000-8000-000000000003'::uuid;

-- Service provider: role stays user; mobile OTP unlocks /services/login
update public.profiles
set
  name = 'Meera Patel',
  phone = '9876501234',
  country_code = '91',
  mobile_verified = true,
  mobile_verified_at = now()
where id = 'a0000000-0000-4000-8000-000000000004'::uuid;

-- Demo service directory profile (Interior Decorator — not a dealer category)
insert into public.directory_profiles (
  user_id,
  firm_name,
  owner_name,
  category,
  city,
  address,
  email,
  website,
  mobile,
  description,
  intro,
  experience,
  specialties,
  services_offered,
  team_size,
  verification_status,
  listing_active,
  slug,
  service_type_id
)
select
  'a0000000-0000-4000-8000-000000000004'::uuid,
  'Heritage Interiors Studio',
  'Meera Patel',
  'Interior Decorator',
  'Udaipur',
  'Saheliyon Ki Bari Road, Udaipur',
  'service@sqftgo.com',
  'https://sqftgo.com',
  '+91 9876501234',
  '[demo-seed] Boutique interior studio for heritage homes and lake-facing apartments.',
  'Thoughtful interiors for Udaipur homes — from mood boards to turnkey fit-outs.',
  '9 years',
  array['Heritage restoration', 'Modular kitchens', 'Lighting design'],
  array['Full-home interiors', 'Kitchen remodel', 'Consultation'],
  4,
  'verified',
  true,
  'heritage-interiors-studio-demo',
  st.id
from public.service_types st
where st.name = 'Interior Decorator'
on conflict (user_id) do nothing;

-- If the unique slug path already exists from a prior seed, ensure the row is linked.
update public.directory_profiles
set
  user_id = 'a0000000-0000-4000-8000-000000000004'::uuid,
  firm_name = 'Heritage Interiors Studio',
  owner_name = 'Meera Patel',
  category = 'Interior Decorator',
  email = 'service@sqftgo.com',
  mobile = '+91 9876501234',
  verification_status = 'verified',
  listing_active = true
where slug = 'heritage-interiors-studio-demo'
   or (
     email = 'service@sqftgo.com'
     and user_id is distinct from 'a0000000-0000-4000-8000-000000000004'::uuid
   );

drop function public.seed_auth_user(uuid, text, text, text);
