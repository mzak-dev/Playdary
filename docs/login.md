# Login screen

- `routes/login.tsx` owns the form and auth calls; `components/login/login-stage.tsx` owns the background, headline and demos.
- Background: `CoverWall` (design system, built on `GridMotion`). Picking a cover opens it in the "Premiery" or "Oceny" demo. The wall is `aria-hidden`; the same games are reachable from the demos. The pause button stops the motion, and `prefers-reduced-motion` disables it.
- Data: `login_showcase()` is the only function that reads `games` for `anon`. It returns 12 upcoming and 28 acclaimed games, columns fixed, no parameters. The `games` table itself stays closed to `anon`.
- When the call fails, `OFFLINE_SHOWCASE` renders typographic covers and hides the "Premiery" demo.
- Demos keep state in memory only; nothing a visitor rates or follows is saved. "Kasia" and her scores are sample data, and the match uses the same formula as `taste_match`.
