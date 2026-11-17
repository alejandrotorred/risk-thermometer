-- Risk Thermometer: tables for the live 8-K risk events feed (decision 005).
--
-- How to run it (once): Supabase dashboard -> SQL Editor -> New query -> paste -> Run.
-- (Or from Python with the DATABASE_URL connection, as we did on 2026-11-17.)
-- Filled by pipeline/load_events.py from data/processed/events/<day>.json.
--
--   event_types --< risk_events.items       (the item numbers, e.g. '1.05')
--   companies.cik ... risk_events.cik       (a JOIN, not a foreign key: most 8-K
--                                            companies are not in our list)
--   event_days                              (one row per day we checked)

-- The fixed list of risk items (filled from RISK_ITEMS in pipeline/events.py,
-- never typed here), like topics is filled from topics.py.
create table event_types (
    item  text primary key,                   -- e.g. '1.05'
    label text not null                       -- e.g. 'Material cyberattack'
);

-- One row per 8-K that has at least one risk item.
create table risk_events (
    id           bigint generated always as identity primary key,
    accession_no text    not null unique,     -- the SEC's ID for the filing: never twice
    cik          integer not null,            -- the SEC's ID for the company
    company      text    not null,            -- name as the SEC writes it
    filed_at     date    not null,
    items        text[]  not null check (cardinality(items) > 0),  -- e.g. {1.02,4.02}
    url          text    not null             -- SEC page with all documents of the filing
);
create index risk_events_filed_at on risk_events (filed_at desc);  -- the feed: newest first
create index risk_events_cik      on risk_events (cik);            -- a company's timeline
create index risk_events_items    on risk_events using gin (items); -- "all 1.05 events"

-- One row per day the script checked, so the site can say "382 8-Ks checked" and we
-- can see a bad day (many failed headers) at a glance.
create table event_days (
    day      date    primary key,
    n_8k     integer not null,                -- all 8-Ks filed that day
    n_failed integer not null,                -- headers we could not read
    n_events integer not null                 -- 8-Ks with a risk item
);

-- Row Level Security: the website (public key) can read, never write. Second lock
-- (security review, fix A): the public roles get only SELECT on these tables.
alter table event_types enable row level security;
alter table risk_events enable row level security;
alter table event_days  enable row level security;

create policy "anyone can read" on event_types for select to anon, authenticated using (true);
create policy "anyone can read" on risk_events for select to anon, authenticated using (true);
create policy "anyone can read" on event_days  for select to anon, authenticated using (true);

revoke all on event_types, risk_events, event_days from anon, authenticated;
grant select on event_types, risk_events, event_days to anon, authenticated;
