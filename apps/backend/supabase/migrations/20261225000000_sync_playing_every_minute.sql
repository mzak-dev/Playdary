select cron.schedule('sync-playing', '* * * * *', 'select public.request_play_sync()');
