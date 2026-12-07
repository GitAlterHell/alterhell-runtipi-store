# AlterHell Runtipi Store

Custom [Runtipi](https://runtipi.io) app store.

## Apps

| App | Description | Version |
| --- | --- | --- |
| [Spotify Release List](apps/spotify-release-list) | List of new Spotify releases from artists you follow | 3.10.0 |

## Usage

In your Runtipi dashboard go to **Settings → App stores → Add app store**:

- Name: `alterhell`
- URL: `https://github.com/GitAlterHell/alterhell-runtipi-store`

## Repository layout

- `apps/<app-id>/` — app definitions for Runtipi (`config.json`, `docker-compose.yml`, `metadata/`)
- `docker/<app-id>/` — Docker build overlays for apps that need a custom image
  (Dockerfile + nginx config + entrypoint). Images are built from unmodified upstream
  sources and published to `ghcr.io/gitalterhell/alterhell-runtipi-store/*` by
  [GitHub Actions](.github/workflows/docker-publish.yml) on every push to `main`.

## Development

- `bun install && bun test` — validates every app definition.
- Adding a new app: create `apps/<app-id>/` following the
  [official guide](https://runtipi.io/docs/guides/create-your-own-app-store); if the app
  needs a custom image, add a `docker/<app-id>/` overlay and extend the workflow.
