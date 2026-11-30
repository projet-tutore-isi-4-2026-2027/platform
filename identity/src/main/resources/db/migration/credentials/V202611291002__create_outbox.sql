create table identity_credentials.outbox (
    id             uuid         primary key default uuidv7(),   -- becomes the eventId
    event_type     varchar(100) not null,
    event_version  integer      not null,
    producer       varchar(50)  not null,
    correlation_id varchar(64)  not null,
    causation_id   varchar(64),
    payload        jsonb        not null,
    occurred_at    timestamptz  not null,
    published_at   timestamptz,
    created_at     timestamptz  not null default now()
);

create index idx_outbox_unpublished on identity_credentials.outbox (created_at) where published_at is null;
