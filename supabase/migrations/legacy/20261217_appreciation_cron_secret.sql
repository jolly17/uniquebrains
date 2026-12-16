-- the appreciation job was being turned away (401), send the vault secret like the rest
-- needs send-appreciation-emails deployed with --no-verify-jwt first
select cron.schedule('send-appreciation-emails', '0 17 * * *', $cmd$
  select net.http_post(
    url := 'https://wxfxvuvlpjxnyxhpquyw.supabase.co/functions/v1/send-appreciation-emails',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret',
      (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')));
$cmd$);
