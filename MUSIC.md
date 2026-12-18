# Music Player

## Sessions and playback

Open **Music Player** to create a session with a name and an 8 to 128 character password. The site issues the creator a host credential in an HTTP-only cookie. Share the invite link and password with players. The password grants listener access. The host can end the session, and listeners can leave or rejoin using the invite.

Reconnects use the session cookie and an authenticated Server-Sent Events connection. If the host disconnects, listeners see that the site is waiting for the host. The server closes the session after the configured grace period and notifies connected listeners. Refreshing in the same browser restores the host or listener role.

The host adds individual YouTube videos by link. The first video becomes current and later additions appear in the upcoming queue. The host can play, pause, stop, advance manually, seek, or set the shared volume. A track name is optional. The host can also play, pause, and seek in the corner YouTube player, or select **Next video** beside it to advance the shared queue.

Select **Start audio** to listen. A visible YouTube player stays open across the campaign’s tabs. Each listener can set personal volume, which is saved in their browser and multiplied by the shared volume. If the browser blocks playback, the player offers a second **Start audio** prompt. If a video is unavailable in one browser, that browser shows the error without changing the room state. Playback pauses locally when the browser tab is hidden and catches up when it becomes visible.

## Website deployment

The campaign is a single HTML page with JavaScript navigation. Run its Node entry point on the website host with Node.js 22.13 or later. The host administrator configures the service once. Campaign DMs and players interact entirely in the browser.

- Start command is `node server.mjs`.
- Set `HOST=0.0.0.0` on a managed Node host and use its supplied `PORT`.
- Set `PUBLIC_ORIGIN` to the website's HTTPS origin so the session uses secure cookies. Serve the page and `/api/music` from that same origin.
- Point `MUSIC_DATABASE_FILE` at a file on a persistent, writable volume. The default is `.music-sessions.sqlite`. Start with one server instance sharing that volume. SQLite creates the room, membership, and playback tables on startup.
- `MUSIC_HOST_GRACE_SECONDS` defaults to 300 seconds. The server allows a short presence detection window before the grace period begins.
- Choose a host that supports streaming HTTP responses for `/api/music/events`. If a reverse proxy is configured, preserve its streaming behavior.

For development, run `node server.mjs` and open `http://127.0.0.1:3000`. Node supplies SQLite and the HTTP runtime, so this stage adds no npm dependencies. Static hosting such as GitHub Pages can serve the pages, but the shared session needs the Node runtime. The former standalone player used a different room format. New sessions begin in the SQLite store.

## Playback controls still to build

1. Add queue removal, reordering, play-now, and previous-track navigation.
2. Validate an end-of-video signal against the authoritative track and position, then advance automatically.
3. Explore playlist import through the YouTube Data API. It may require an API key configured by the site administrator.

The client sends commands with HTTP requests and receives one-way room updates through Server-Sent Events. WebSockets or Socket.IO would add a bidirectional connection and a dependency without simplifying this session's broadcast flow. An HTTP snapshot supplies the current session state on refresh or reconnect.
