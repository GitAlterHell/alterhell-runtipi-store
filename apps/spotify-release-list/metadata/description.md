# Spotify Release List

Display list of Spotify releases from artists you follow — day by day, with text/date filters,
export to playlists, CSV export, installable PWA with offline support. All data is stored locally
in your browser; the server only hosts the static frontend.

Project homepage: <https://spotifyreleaselist.netlify.app>

## Requirements

- **Spotify Developer app** (free) — create one at
  <https://developer.spotify.com/dashboard> and take its **Client ID**.
- **Spotify Premium on the developer account.** Since 2025 Spotify requires an active
  Premium subscription for the *owner* of the developer app. Without it, every API call
  fails with `HTTP 403 — Active premium subscription required for the owner of the app`
  (the login itself still succeeds). End users of the app don't need Premium.
- **HTTPS.** Browsers only expose the Web Crypto API (required for the PKCE login) in a
  secure context: HTTPS or `http://localhost`. If you open the app as plain
  `http://<server-ip>:<port>`, the login fails with
  `can't access property "digest", window.crypto.subtle is undefined`. This is a browser
  limitation, not a configuration error.

## Setup

1. In the Spotify Dashboard create an app and add a **Redirect URI**:
   `APP_URL` + `/auth` (e.g. `https://spotify-release-list-mystore.tipi.local/auth`).
   It must match the **App URL** field *exactly* — scheme, domain and port.
2. In Runtipi, fill in the app settings:
   - **Spotify Client ID** — from the dashboard;
   - **App URL** — exactly the URL you will open in the browser.
3. Serve the app over HTTPS, e.g. enable **Expose locally** in the app settings and open
   `https://<app-id>-<store-name>.tipi.local` (requires the Runtipi root CA
   `traefik/tls/ca.pem` to be trusted on the device, and a DNS/hosts record pointing the
   name to the server). A public domain with the regular Expose option works too.
4. Restart the app and open it — it will ask you to log in with Spotify.

If you later change how the app is accessed (another domain, port, http→https), update both
the **App URL** field (and restart) and the Redirect URI in the Spotify Dashboard.

## Notes

- Everything the app stores (settings, favorites, auth token) lives in the browser's local
  storage — nothing is written on the server.
- The upstream sources are not modified: the build is served by nginx, and the two
  `REACT_APP_*` values (`SPOTIFY_CLIENT_ID`, `APP_URL`) are patched into the built bundle
  by the container entrypoint on start — no image rebuild is needed when they change.
