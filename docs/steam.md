# Steam connection

Links a Steam account to show the running game, list recent games and fill the "Gram" list.

## Setup

1. Get a key at https://steamcommunity.com/dev/apikey for the domain `mzak-dev.github.io`.
2. `supabase secrets set STEAM_API_KEY=...` (or Dashboard, Edge Functions, Secrets). Without it `steam-link` answers 503 and the site says linking is not enabled.
3. Once per project, tell the database where the functions live: `select vault.create_secret('https://<ref>.supabase.co', 'project_url');`. Without it the sync job does nothing.
4. `APP_URL` (function secret) overrides the return address, for example `http://localhost:5173/` in development.

The migration creates `sync_playing_secret` in Vault; `pg_cron` sends it to `sync-playing`, which has `verify_jwt = false`.

## Linking

- Steam uses OpenID 2.0, which Supabase Auth does not support, so `steam-link` handles it. It is a link, not a way to sign in.
- `start` stores a one-time state for the signed-in user (15 minutes). `finish` consumes it, checks the return address, provider and signed fields, and asks Steam to confirm the signature.
- One Steam account belongs to one Playdary account.
- `/connect/steam` then shows recent games to put on "Gram". Automatic adding starts only after this step (`linked_accounts.reviewed`).

## Synchronisation

- Every minute: status of up to 1000 accounts, 100 per call. A status older than 15 minutes is hidden.
- Opening or returning to your own profile checks Steam at once, at most every 30 seconds.
- Play time: daily, hourly while playing, and after a game ends.
- Steam allows 100,000 calls a day.
- Games are matched by `details.steamId`. Unmatched ones keep the Steam title and no link.

## "Gram" list rules

- At least 60 minutes in 2 weeks adds a game that is on no list or on the wishlist.
- `done` and `dropped` never change on their own; another hour of play asks "Wracasz do tej gry?".
- Taking a game off "Gram" by hand marks it `dismissed`, so it is not added again.
- 30 days without play asks whether the game is finished or dropped.

## Privacy

- Play time and account number are readable only by the owner. Friends get the running game through `friend_cards`, filtered by `can_view` and the "Pokazuj, w co teraz gram" switch.
- Unlinking deletes the account row, status and play time.
- The Steam Web API terms require the policy at `/privacy`; update it when the stored data or its region changes.
- An answer without `total_count` is read as hidden game details. Steam does not document this, so check it with a private account.
