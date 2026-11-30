create table identity_credentials.verification_codes (
    id           uuid         primary key default uuidv7(),
    phone_number varchar(20)  not null,
    code_hash    varchar(128) not null,   -- HMAC-SHA256, never the clear code
    issued_at    timestamptz  not null,
    expires_at   timestamptz  not null,
    attempts     integer      not null default 0,
    consumed_at  timestamptz,
    created_at   timestamptz  not null default now(),
    updated_at   timestamptz  not null default now(),
    version      bigint       not null default 0
);

create index idx_verification_codes_phone_issued
    on identity_credentials.verification_codes (phone_number, issued_at desc);
