create table identity_sessions.sessions (
    id                          uuid         primary key default uuidv7(),
    user_id                     uuid         not null,   -- no foreign key: the identity lives in another schema
    audience                    varchar(30)  not null check (audience in ('MOBILE', 'ADMIN')),
    device_name                 varchar(100),
    refresh_token_hash          varchar(128) not null,
    previous_refresh_token_hash varchar(128),            -- kept to detect a replayed token
    opened_at                   timestamptz  not null,
    last_rotated_at             timestamptz,
    expires_at                  timestamptz  not null,
    revoked_at                  timestamptz,
    created_at                  timestamptz  not null default now(),
    updated_at                  timestamptz  not null default now(),
    version                     bigint       not null default 0
);

create index idx_sessions_user_id on identity_sessions.sessions (user_id);
create index idx_sessions_expires_at on identity_sessions.sessions (expires_at);
