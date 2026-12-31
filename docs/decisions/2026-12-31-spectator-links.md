# Spectator links

**Date** 2026-12-31

**Status** Accepted

## Watching a chase

At a shared table, open **Settings → At the table → Create spectator link**. Choose **Share spectator link** to send the link or **Watch the chase** to open it on a second screen. Anyone with the spectator link can watch for 24 hours. Keep the player invite private. It grants access to the game, including private game state.

The camera follows the action automatically. Use the camera button for a fixed overhead view. Captions are always visible. The speaker button appears when the device has a local voice for the selected language. Select a move in the strip to replay it, then use **Back to live** or wait for the replay to finish. Viewers with reduced motion get a steady camera and manual replays.

## Privacy boundary

A player requests a separate random token through `POST /api/games/:channel/broadcast`. PostgreSQL stores its game ID and channel in a `broadcast` entry in `table_state`. Each request checks the creation time and game ID, including after a restart. Creating another link leaves earlier links valid until their own expiry.

The `/watch/:token` page reads only `GET /api/broadcasts/:token`. It never joins a player socket, opens a call or takes a seat. The server builds a new public record from an ordered snapshot, counting each half of a double move toward the table’s reveal schedule. A hidden stop is always null. A secret ticket hides the transport. Only the winning side is added at the finish.

Cameras, captions, narration and replays use the same public record. A pursuit refers to the last official sighting. No route connects two sightings. During a replay, detective positions come from moves up to that point. The viewer remembers public starting stops for detectives who had yet to move when it joined. For anyone who had already moved, the first recorded destination is the earliest known stop. The tracking camera frames the squad, the route and the dated sighting. The distance in the caption measures stops to that sighting, which can be several rounds old.

## Trade-offs

A visible page polls about every 2.5 seconds, backs off on errors and stops at the result or expiry. A fast sequence can arrive in one update. The live caption follows the latest move and the strip keeps every move. The director prioritizes a public sighting when choosing a replay during a lull. This keeps viewers independent of the player WebSocket protocol. For large audiences, measure database load before reducing the interval.
