# AlterHell Runtipi Store

Custom [Runtipi](https://runtipi.io) app store.

## Apps

| App | Description | Version |
| --- | --- | --- |
| [Spotify Release List](apps/spotify-release-list) | List of new Spotify releases from artists you follow | 3.10.0 |
| [PruneMate](apps/prunemate) | Scheduled Docker image & resource cleanup helper | 2.0.0 |

## Usage

In your Runtipi dashboard go to **Settings → App stores → Add app store**:

- Name: `alterhell`
- URL: `https://github.com/GitAlterHell/alterhell-runtipi-store`

## Repository layout

- `apps/<app-id>/` — app definitions for Runtipi (`config.json`, `docker-compose.yml`, `metadata/`)
- `docker/<app-id>/` — Docker build overlays for apps that have no official image
  (Dockerfile + nginx config + entrypoint). Images are built from unmodified upstream
  sources and published to `ghcr.io/gitalterhell/alterhell-runtipi-store/*` by
  [GitHub Actions](.github/workflows/docker-publish.yml). Apps with an official
  multi-arch image (like PruneMate) use the upstream image directly.

## Automatic updates

[`.github/workflows/update-apps.yml`](.github/workflows/update-apps.yml) runs
[`scripts/update-apps.mjs`](scripts/update-apps.mjs) every Monday at 06:00 UTC and can
also be started manually in GitHub → **Actions → Check upstream app updates → Run workflow**.

For each app the script:

1. Fetches the latest GitHub release of the upstream repository.
2. For PruneMate, verifies that the matching tag has already been published on Docker Hub
   (so the store never points to a not-yet-built image).
3. Bumps `version`, `tipi_version` and `updated_at` in `config.json`, updates the image tag
   in `docker-compose.yml`, updates `UPSTREAM_REF` for custom-built images and refreshes
   the version table above.
4. Commits and pushes the change, which runs the test suite and (for custom-built apps)
   publishes the new image. Runtipi then offers the new version as an in-place app update.

## Development

- `bun install && bun test` — validates every app definition.
- Adding a new app: create `apps/<app-id>/` following the
  [official guide](https://runtipi.io/docs/guides/create-your-own-app-store), add the app
  to `APPS` in `scripts/update-apps.mjs`, and add a `docker/<app-id>/` overlay only if the
  app needs a custom-built image.
