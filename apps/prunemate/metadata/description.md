# PruneMate

A sleek, lightweight web interface to **automatically clean up Docker resources** on a schedule. Built by [anoniemerd](https://github.com/anoniemerd/PruneMate) with Python (Flask), Docker SDK, APScheduler and Gunicorn.

## What it does

- **Flexible scheduling** — daily, weekly or monthly cleanup runs, or manual-only mode.
- **Prune preview** — inspect exactly what will be deleted before running a manual cleanup.
- **Selective cleanup** — stopped containers, unused images, unused networks, unused volumes and build cache.
- **Protection rules** — skip resources with the `prunemate.keep` label and/or resources younger than a set number of hours.
- **Run history & statistics** — dashboard with reclaimed space chart, per-run history and all-time totals.
- **Notifications** — Gotify, ntfy, Discord and Telegram (configure them in the web UI).
- **Optional login** — scrypt password hashing, CSRF protection and brute-force lockout.

> **Warning:** Docker `prune` permanently deletes unused resources. If you enable **volume pruning**, all named volumes not attached to a container are deleted too. Protect important volumes before enabling scheduled runs:
> ```bash
> sudo docker volume create --label prunemate.keep my_important_data
> ```
> Test with **Preview & run** first and keep backups of important data.

> **Safe first start:** upstream PruneMate enables a daily schedule at `03:00` with image pruning turned on by default. To avoid surprises, this store package creates an initial `config.json` on the very first start with **scheduling disabled** and **all cleanup types off**. Nothing is deleted until you explicitly enable options in the web UI. On later restarts and updates your saved settings are left untouched.

## Setup in Runtipi

1. Add this store in Runtipi (**Settings → App stores**) and click **Install** on PruneMate — all fields are optional, so the defaults work out of the box (port `7676`, timezone `UTC`).
2. Set **Timezone** to your IANA timezone (e.g. `Asia/Novosibirsk` or `Europe/Moscow`) if you plan to use scheduled runs.
3. *(Recommended)* Set a **Login password hash** so anyone on the LAN cannot wipe Docker resources (see below).
4. Save and start the app, then open `http://<runtipi-ip>:7676` (or `https://prunemate-alterhell.tipi.local` when local HTTPS exposure is enabled).

### Enabling login (optional but recommended)

Authentication is disabled until you provide a Base64-encoded scrypt hash. Generate it over SSH on your Runtipi host:

```bash
sudo docker run --rm anoniemerd/prunemate:2.0.0 python prunemate.py --gen-hash 'your_password'
```

Copy the single Base64 string from the output into **Login password hash** in the app settings, set **Login username** (default `admin`), save and restart the app.

- Avoid `!` and `$` in the password itself (shell expansion). Characters like `# @ % * & ^` are fine.
- For Homepage / Dashy widgets, use HTTP Basic Auth with your real password (not the hash).

### HTTPS and secure cookies

Runtipi can expose PruneMate locally at `https://prunemate-alterhell.tipi.local` (requires installing the Runtipi root CA certificate on client devices, just like other HTTPS apps).

- Leave **Secure cookies (HTTPS only)** **off** if you also open PruneMate via plain `http://<runtipi-ip>:7676` — otherwise the browser will refuse to send the session cookie over HTTP.
- Turn it **on** only when you access PruneMate exclusively via HTTPS.

## How Docker access is secured

Instead of mounting `/var/run/docker.sock` directly into the web container, this package runs a locked-down [`tecnativa/docker-socket-proxy`](https://github.com/Tecnativa/docker-socket-proxy) sidecar on an internal Docker network:

- Only the endpoints needed by PruneMate (`CONTAINERS`, `IMAGES`, `NETWORKS`, `VOLUMES`, `BUILD`, `SYSTEM`, `POST`) are allowed.
- The proxy publishes no ports to the host.
- The PruneMate container itself runs with a read-only root filesystem (`/tmp` in tmpfs), `no-new-privileges` and `cap_drop: ALL`.

## Persistent data

Configuration, statistics, run history, session secret and logs are stored in Runtipi's app data directory:

- `app-data/alterhell/prunemate/data/config/` → `/config` (`config.json`, `stats.json`, `history.json`, `secret_key`)
- `app-data/alterhell/prunemate/data/logs/` → `/var/log` (`prunemate.log`, rotating 5 MB × 4)

These folders survive app restarts and updates.

## Updating

The store checks [`anoniemerd/PruneMate`](https://github.com/anoniemerd/PruneMate) releases automatically every Monday (and on manual workflow runs). A version is bumped only after the matching tag appears on [Docker Hub](https://hub.docker.com/r/anoniemerd/prunemate/tags). Once updated in the store, Runtipi will show an available update for the app.

## Links

- [Upstream repository](https://github.com/anoniemerd/PruneMate)
- [Configuration reference](https://github.com/anoniemerd/PruneMate/blob/main/docs/configuration.md)
- [License: AGPL-3.0](https://github.com/anoniemerd/PruneMate/blob/main/LICENSE)
