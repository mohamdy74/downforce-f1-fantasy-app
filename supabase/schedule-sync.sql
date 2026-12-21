-- DOWNFORCE results sync schedule — OWNER-RUN, after deploying the
-- sync-results Edge Function and setting its SYNC_SECRET.
-- pg_cron + pg_net are available on the Supabase free tier.
-- Replace <PROJECT_REF> and <SYNC_SECRET> before running; never
-- commit the filled-in version.
--
-- Alternative without pg_cron: a GitHub Actions cron workflow that
-- POSTs the same URL with the same header every 10 minutes (the
-- function throttles itself via claim_sync either way), plus the
-- app-open trigger already wired in the client.

create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.schedule(
  'downforce-sync-results',
  '*/10 * * * *',
  $$
  select net.http_post(
    url := 'https://<PROJECT_REF>.supabase.co/functions/v1/sync-results',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-sync-secret', '<SYNC_SECRET>'
    ),
    body := '{}'::jsonb
  );
  $$
);
