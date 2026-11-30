create table identity_credentials.identities (
    id          uuid        primary key default uuidv7(),
    role        varchar(20) not null check (role in ('DRIVER', 'ADMIN')),
    status      varchar(20) not null check (status in ('ACTIVE', 'SUSPENDED')),
    created_at  timestamptz not null default now(),
    updated_at  timestamptz not null default now(),
    version     bigint      not null default 0
);

create table identity_credentials.credentials (
    id          uuid         primary key default uuidv7(),
    identity_id uuid         not null references identity_credentials.identities (id) on delete cascade,
    method      varchar(20)  not null check (method in ('PHONE', 'EMAIL', 'GOOGLE')),
    identifier  varchar(320) not null,   -- E.164 phone, lower-case e-mail or Google subject
    verified_at timestamptz,
    constraint uq_credentials_method_identifier unique (method, identifier)
);

create index idx_credentials_identity_id on identity_credentials.credentials (identity_id);
