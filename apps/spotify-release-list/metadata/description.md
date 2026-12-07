# Spotify Release List

Display list of Spotify releases from artists you follow — day by day, with text/date filters,
export to playlists, CSV export, installable PWA with offline support. All data is stored locally
in your browser; the server only hosts the static frontend.

Project homepage: <https://spotifyreleaselist.netlify.app>

## Setup

The app talks to the Spotify Web API with PKCE authorization and needs a **Spotify Client ID**.
It is injected into the frontend at container start, so you can change it at any time without
rebuilding the image.

1. Open the [Spotify Developer Dashboard](https://developer.spotify.com/dashboard) and create an app.
2. In the app settings, add a **Redirect URI**: `APP_URL` + `/auth`
   (e.g. `http://192.168.1.10:8385/auth`). It must match the **App URL** field exactly —
   including `http`/`https`, port and domain.
3. In Runtipi, fill in the app settings:
   - **Spotify Client ID** — from the dashboard;
   - **App URL** — exactly how you open the app in the browser (e.g. `http://192.168.1.10:8385`,
     or `https://spotify.example.com` if you expose it through Traefik).
4. Restart the app and open it — it will ask you to log in with Spotify.

If you change how the app is accessed (LAN address → domain, or enabling Expose), update the
**App URL** field and restart the app so the Redirect URI stays in sync.

## Notes

- Everything the app stores (settings, favorites, auth token) lives in the browser's local
  storage — nothing is written on the server.
- The source code of the app is not modified: the upstream build is served by nginx, and the two
  `REACT_APP_*` values are patched into the built bundle on container start.
