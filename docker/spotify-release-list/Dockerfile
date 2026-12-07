# syntax=docker/dockerfile:1
# Builds the spotify-release-list frontend (upstream source, ISC license) and serves it
# with nginx. The two CRA build-time values (SPOTIFY_CLIENT_ID, APP_URL) are baked in as
# placeholders and patched at container start by entrypoint.sh, so no rebuild is needed
# when they change.
FROM node:20-alpine AS build
WORKDIR /app

# git — used by the "build" npm script (rev-parse); python3/make/g++ — fallback for any
# transitive native module built from source.
RUN apk add --no-cache git python3 make g++ \
    && corepack prepare yarn@1.22.22 --activate

COPY package.json yarn.lock ./
RUN yarn install --frozen-lockfile

COPY . .

ENV CI=false \
    REACT_APP_URL=__RUNTIME_APP_URL__ \
    REACT_APP_SPOTIFY_CLIENT_ID=__RUNTIME_SPOTIFY_CLIENT_ID__

RUN yarn build

FROM nginx:1.27-alpine
COPY --from=build /app/build /usr/share/nginx/html
COPY docker/spotify-release-list/nginx.conf /etc/nginx/conf.d/default.conf
COPY docker/spotify-release-list/entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=5s --retries=3 --start-period=10s \
    CMD wget -qO- http://127.0.0.1/ >/dev/null 2>&1 || exit 1
ENTRYPOINT ["/entrypoint.sh"]
