#!/usr/bin/env bash

set -euo pipefail

API_URL="${PRODUCTION_API_URL:?Missing production API URL}"
WEB_URL="${PRODUCTION_WEB_URL:?Missing production web URL}"

API_URL="${API_URL%/}"
WEB_URL="${WEB_URL%/}"

TEMP_DIR=$(mktemp -d)
trap 'rm -rf "$TEMP_DIR"' EXIT

request() {
  curl --fail --silent --show-error \
    --retry 3 \
    --retry-delay 5 \
    --max-time 90 \
    "$@"
}

echo "Checking frontend availability..."

request "$WEB_URL" > "$TEMP_DIR/index.html"

grep -qi '<html' "$TEMP_DIR/index.html"

echo "Checking PWA manifest..."

request "$WEB_URL/manifest.webmanifest" \
  | jq -e '.name == "Text Translator"' > /dev/null

echo "Checking service worker..."

request \
  -D "$TEMP_DIR/sw-headers" \
  "$WEB_URL/sw.js" \
  > "$TEMP_DIR/sw.js"

grep -Ei '^content-type: (application|text)/javascript' \
  "$TEMP_DIR/sw-headers" > /dev/null

echo "Checking supported languages..."

request \
  -H "Origin: $WEB_URL" \
  -D "$TEMP_DIR/api-headers" \
  "$API_URL/languages" \
  | jq -e '
    (.source | type == "array" and length > 0) and
    (.target | type == "array" and length > 0)
  ' > /dev/null

echo "Checking CORS..."

tr -d '\r' < "$TEMP_DIR/api-headers" \
  | grep -Fix "Access-Control-Allow-Origin: $WEB_URL" > /dev/null

echo "Checking translation quota..."

request "$API_URL/usage" \
  | jq -e '
    (.usedCharacters | type == "number") and
    (.limitCharacters | type == "number") and
    (.remainingCharacters | type == "number")
  ' > /dev/null

echo "All production smoke tests passed"
