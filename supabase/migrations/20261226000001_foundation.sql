-- Sistema Financiero 2027 · Fase 1 · Esquema base
-- Organización, usuarios, roles y permisos, negocios, monedas, tasas, auditoría e idempotencia.
-- Convenciones: docs/DATABASE.md. Nada de float para dinero; date para fechas de negocio.

create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;
create schema if not exists private;

-- ───────────────────────── monedas

create table public.currencies (
  code           char(3) primary key check (code ~ '^[A-Z]{3}$'),
  name           text not null,
  symbol         text not null,
  decimal_places smallint not null default 2 check (decimal_places between 0 and 4),
  active         boolean not null default true,
  sort_order     smallint not null default 100
);

-- USD es la moneda principal; HNL activa. EUR y MXN siembran activas según el prompt (D-032).
insert into public.currencies (code, name, symbol, decimal_places, sort_order) values
  ('USD', 'Dólar estadounidense', '$', 2, 1),
  ('HNL', 'Lempira hondureño', 'L', 2, 2),
  ('EUR', 'Euro', '€', 2, 3),
  ('MXN', 'Peso mexicano', 'MX$', 2, 4);

-- ───────────────────────── organización y perfiles

create table public.organizations (
  id                  uuid primary key default gen_random_uuid(),
  name                text not null check (length(trim(name)) between 1 and 120),
  reporting_currency  char(3) not null default 'USD' references public.currencies(code),
  timezone            text not null default 'America/Tegucigalpa',
  revenue_recognition text not null default 'service_period' check (revenue_recognition in ('service_period', 'issue_date')),
  settings            jsonb not null default '{}'::jsonb,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create table public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  full_name   text check (full_name is null or length(trim(full_name)) between 1 and 120),
  avatar_path text,
  locale      text not null default 'es-HN' check (locale in ('es-HN', 'es-MX', 'es-ES', 'en-US')),
  timezone    text,
  theme       text not null default 'dark' check (theme in ('dark', 'light', 'system')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- ───────────────────────── RBAC (catálogo sembrado; sin roles a medida en el MVP, D-015)

create table public.roles (
  key         text primary key,
  name        text not null,
  scope       text not null check (scope in ('organization', 'business', 'client')),
  description text not null
);

create table public.permissions (
  key         text primary key check (key ~ '^[a-z_]+\.[a-z_]+$'),
  description text not null,
  grantable   boolean not null default false  -- puede concederse suelto a un miembro (extra_permissions)
);

create table public.role_permissions (
  role_key       text not null references public.roles(key) on delete cascade,
  permission_key text not null references public.permissions(key) on delete cascade,
  primary key (role_key, permission_key)
);

insert into public.roles (key, name, scope, description) values
  ('owner', 'Propietario', 'organization', 'Acceso completo a la organización, todos los negocios, usuarios y auditoría'),
  ('finance_manager', 'Finanzas', 'business', 'Administración financiera de los negocios asignados'),
  ('team_member', 'Equipo', 'business', 'Acceso operativo mínimo, sin importes, gastos ni márgenes'),
  ('client_viewer', 'Cliente', 'client', 'Portal: facturas propias y descarga de documentos');

insert into public.permissions (key, description, grantable) values
  ('org.manage', 'Configurar la organización', false),
  ('members.manage', 'Invitar miembros y cambiar sus accesos', false),
  ('business.create', 'Crear negocios', false),
  ('business.read', 'Ver los datos básicos del negocio', false),
  ('business.settings', 'Configurar marca, prefijo, métodos, impuestos y categorías', true),
  ('invoice_sequence.manage', 'Cambiar la secuencia de numeración', false),
  ('audit.read', 'Ver la auditoría', true),
  ('import.run', 'Importar datos', false),
  ('clients.read', 'Ver la ficha completa de clientes', false),
  ('clients.read_basic', 'Ver nombre y tipo de clientes', false),
  ('clients.write', 'Crear y editar clientes', false),
  ('services.read', 'Ver servicios con precios', false),
  ('services.read_basic', 'Ver servicios sin precios', false),
  ('services.write', 'Crear y editar servicios', false),
  ('invoices.read', 'Ver facturas', false),
  ('invoices.read_amounts', 'Ver importes de facturas', false),
  ('invoices.read_deliverables', 'Ver entregables sin importes', false),
  ('invoices.write_draft', 'Crear y editar borradores', false),
  ('invoices.delete_draft', 'Eliminar borradores', false),
  ('invoices.issue', 'Emitir facturas', false),
  ('invoices.void', 'Anular facturas', true),
  ('invoices.share_public', 'Crear y revocar enlaces públicos', false),
  ('documents.download', 'Descargar documentos', false),
  ('payments.read', 'Ver pagos', false),
  ('payments.record', 'Registrar pagos', false),
  ('payments.allocate', 'Asignar pagos', false),
  ('payments.reverse_allocation', 'Revertir asignaciones', false),
  ('payments.void', 'Anular pagos', true),
  ('expenses.read', 'Ver gastos', false),
  ('expenses.write', 'Registrar y editar gastos', false),
  ('expenses.disburse', 'Registrar desembolsos', false),
  ('expenses.void', 'Anular gastos', true),
  ('fx.read', 'Ver tasas de cambio', false),
  ('fx.override', 'Registrar o sobrescribir tasas', false),
  ('analytics.read', 'Ver dashboard financiero y reportes', false),
  ('analytics.export', 'Exportar reportes', false),
  ('portal.read_own', 'Ver facturas propias en el portal', false);

-- Owner: todo excepto el permiso del portal.
insert into public.role_permissions (role_key, permission_key)
select 'owner', key from public.permissions where key <> 'portal.read_own';

insert into public.role_permissions (role_key, permission_key)
select 'finance_manager', unnest(array[
  'business.read', 'clients.read', 'clients.read_basic', 'clients.write', 'services.read', 'services.read_basic',
  'services.write', 'invoices.read', 'invoices.read_amounts', 'invoices.read_deliverables', 'invoices.write_draft',
  'invoices.delete_draft', 'invoices.issue', 'invoices.share_public', 'documents.download', 'payments.read',
  'payments.record', 'payments.allocate', 'payments.reverse_allocation', 'expenses.read', 'expenses.write',
  'expenses.disburse', 'fx.read', 'fx.override', 'analytics.read', 'analytics.export']);

insert into public.role_permissions (role_key, permission_key)
select 'team_member', unnest(array['business.read', 'clients.read_basic', 'services.read_basic', 'invoices.read_deliverables']);

insert into public.role_permissions (role_key, permission_key) values ('client_viewer', 'portal.read_own');

-- ───────────────────────── membresías y negocios

create table public.memberships (
  id              uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id         uuid not null references auth.users(id) on delete cascade,
  role_key        text not null references public.roles(key) check (role_key in ('owner', 'finance_manager', 'team_member')),
  status          text not null default 'active' check (status in ('active', 'suspended')),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (organization_id, user_id)
);
create index memberships_user on public.memberships (user_id);

create table public.businesses (
  id                   uuid primary key default gen_random_uuid(),
  organization_id      uuid not null references public.organizations(id) on delete restrict,
  name                 text not null check (length(trim(name)) between 1 and 120),
  slug                 text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) <= 60),
  kind                 text not null default 'services' check (kind in ('services', 'agency', 'consulting', 'other')),
  legal_name           text,
  tax_id               text,
  address              text,
  email                text check (email is null or email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  phone                text,
  logo_path            text,
  accent               text not null default '#2BD2C1' check (accent ~ '^#[0-9A-Fa-f]{6}$'),
  base_currency        char(3) not null default 'USD' references public.currencies(code),
  invoice_prefix       text not null check (invoice_prefix ~ '^[A-Z]{2,6}$'),
  default_due_days     smallint not null default 15 check (default_due_days between 0 and 365),
  default_terms        text,
  payment_instructions jsonb not null default '[]'::jsonb check (jsonb_typeof(payment_instructions) = 'array'),
  settings             jsonb not null default '{}'::jsonb,
  active               boolean not null default true,
  created_by           uuid references auth.users(id) on delete set null,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  unique (organization_id, slug),
  unique (organization_id, invoice_prefix),
  unique (organization_id, id)  -- destino de FK compuestas: impide mezclar organizaciones
);

create table public.business_members (
  id                uuid primary key default gen_random_uuid(),
  organization_id   uuid not null,
  business_id       uuid not null,
  user_id           uuid not null references auth.users(id) on delete cascade,
  role_key          text not null references public.roles(key) check (role_key in ('finance_manager', 'team_member')),
  extra_permissions text[] not null default '{}',
  status            text not null default 'active' check (status in ('active', 'suspended')),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  unique (business_id, user_id),
  foreign key (organization_id, business_id) references public.businesses (organization_id, id) on delete cascade
);
create index business_members_user on public.business_members (user_id);

create table public.invitations (
  id              uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  email           text not null check (email = lower(trim(email)) and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  role_key        text not null references public.roles(key) check (role_key in ('finance_manager', 'team_member')),
  business_ids    uuid[] not null check (cardinality(business_ids) between 1 and 50),
  token_hash      bytea not null unique,
  expires_at      timestamptz not null,
  accepted_at     timestamptz,
  accepted_by     uuid references auth.users(id) on delete set null,
  revoked_at      timestamptz,
  revoked_by      uuid references auth.users(id) on delete set null,
  invited_by      uuid references auth.users(id) on delete set null,
  created_at      timestamptz not null default now()
);
create index invitations_org on public.invitations (organization_id, created_at desc);

-- ───────────────────────── tasas de cambio (solo inserción, D-009)

create table public.exchange_rates (
  id              uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  base            char(3) not null references public.currencies(code),
  quote           char(3) not null references public.currencies(code),
  rate            numeric(20,10) not null check (rate > 0),  -- 1 base = rate quote
  effective_date  date not null,
  source          text not null check (source = 'manual' or source ~ '^provider:[a-z0-9_-]+$'),
  fetched_at      timestamptz,
  overrides_id    uuid references public.exchange_rates(id),
  note            text,
  created_by      uuid references auth.users(id) on delete set null,
  created_at      timestamptz not null default now(),
  check (base <> quote)
);
create index exchange_rates_lookup on public.exchange_rates (organization_id, base, quote, effective_date desc, created_at desc);

-- ───────────────────────── auditoría (solo inserción, D-022)

create table public.audit_logs (
  id              bigint generated always as identity primary key,
  organization_id uuid not null references public.organizations(id) on delete cascade,
  business_id     uuid,
  actor_user_id   uuid,
  action          text not null check (action in ('insert', 'update', 'delete', 'void', 'reverse', 'accept', 'revoke')),
  entity_type     text not null,
  entity_id       uuid,
  old_values      jsonb,
  new_values      jsonb,
  reason          text,
  created_at      timestamptz not null default now()
);
create index audit_logs_org on public.audit_logs (organization_id, created_at desc);
create index audit_logs_entity on public.audit_logs (entity_type, entity_id);

-- ───────────────────────── privado: idempotencia y límites de frecuencia

create table private.idempotency_keys (
  user_id        uuid not null,
  key            uuid not null,
  operation      text not null,
  request_sha256 bytea not null,
  result         jsonb,
  created_at     timestamptz not null default now(),
  primary key (user_id, key)
);

create table private.rate_limits (
  bucket       text not null,
  window_start timestamptz not null,
  hits         int not null default 0,
  primary key (bucket, window_start)
);
