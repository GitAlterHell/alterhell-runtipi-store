#!/bin/sh
set -e

HTML_DIR=/usr/share/nginx/html

replace_placeholder() {
    placeholder="$1"
    value="$2"
    if [ -n "$value" ]; then
        escaped=$(printf '%s' "$value" | sed 's/[&|/\]/\\&/g')
        find "$HTML_DIR" -type f \( -name '*.js' -o -name '*.html' \) \
            -exec sed -i "s|${placeholder}|${escaped}|g" {} +
        echo "entrypoint: ${placeholder} -> set"
    fi
}

replace_placeholder '__RUNTIME_SPOTIFY_CLIENT_ID__' "${SPOTIFY_CLIENT_ID:-}"
replace_placeholder '__RUNTIME_APP_URL__' "${APP_URL:-}"

if [ -z "${SPOTIFY_CLIENT_ID:-}" ]; then
    echo "entrypoint: WARNING: SPOTIFY_CLIENT_ID is not set — Spotify authorization will not work" >&2
fi
if [ -z "${APP_URL:-}" ]; then
    echo "entrypoint: WARNING: APP_URL is not set — Spotify redirect URI will be broken" >&2
fi

exec nginx -g 'daemon off;'
