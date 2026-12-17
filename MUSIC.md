# Shared Music Player

The Music Player uses the Node server in this repository. Run it with Node.js 22 or later. It serves the campaign website and the shared music API on the same origin.

For local development from PowerShell, set the DM password and start the server.

```powershell
$env:MUSIC_DM_PASSWORD = Read-Host 'Music Player DM password' -MaskInput
node server.mjs
```

Open `http://127.0.0.1:3000`. Everyone joining a session needs to use the same running server.

For hosting, set `MUSIC_DM_PASSWORD` in the server’s environment and run `node server.mjs`. Set `PORT` and `HOST` to the values your host expects, and set `PUBLIC_ORIGIN` to the public HTTPS origin, such as `https://campaign.example.com`. Use one running instance and point `MUSIC_STATE_FILE` at a writable file on persistent storage to preserve the queue across restarts. The default state file is `.music-state.json` in the repository root. The static site needs to be served by this instance for its Music Player to connect.

The DM can sign in, add video links, and set shared playback and volume. Each listener selects **Join playback**. If their browser blocks automatic playback, they can select **Start playback**. The visible player stays open as they navigate the site and pauses locally if the browser tab is hidden. The DM’s player supplies each video’s duration to the room so the queue can advance automatically. A DM can also skip manually at any point.
