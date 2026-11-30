-- Password login (e-mail), brute-force counters, and e-mail confirmation codes.
alter table identity_credentials.credentials
    add column password_hash   varchar(100),                 -- BCrypt, null for phone / Google
    add column failed_attempts integer not null default 0,
    add column locked_until    timestamptz;

create table identity_credentials.email_verification_codes (
    id          uuid         primary key default uuidv7(),
    identity_id uuid         not null references identity_credentials.identities (id) on delete cascade,
    code_hash   varchar(128) not null,   -- HMAC-SHA256, never the clear code
    issued_at   timestamptz  not null,
    expires_at  timestamptz  not null,
    attempts    integer      not null default 0,
    consumed_at timestamptz,
    created_at  timestamptz  not null default now(),
    updated_at  timestamptz  not null default now(),
    version     bigint       not null default 0
);

create index idx_email_verification_codes_identity_issued
    on identity_credentials.email_verification_codes (identity_id, issued_at desc);
