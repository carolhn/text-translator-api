#!/usr/bin/env bash

set -euo pipefail

SERVICE_ID="${1:?Missing Render service ID}"
COMMIT_SHA="${GITHUB_SHA:?Missing commit SHA}"
API_KEY="${RENDER_API_KEY:?Missing Render API key}"

BASE_URL="https://api.render.com/v1/services/${SERVICE_ID}/deploys"

echo "Starting deployment for commit ${COMMIT_SHA}"

DEPLOY_ID=$(curl --fail --silent --show-error \
  --max-time 30 \
  --request POST \
  --url "${BASE_URL}" \
  --header "Authorization: Bearer ${API_KEY}" \
  --header "Content-Type: application/json" \
  --data "$(jq -n --arg commit "$COMMIT_SHA" '{commitId: $commit}')" \
  | jq -er '.id')

echo "Deployment started: ${DEPLOY_ID}"

for attempt in {1..90}; do
  RESPONSE=$(curl --fail --silent --show-error \
    --max-time 30 \
    --retry 3 \
    --url "${BASE_URL}/${DEPLOY_ID}" \
    --header "Authorization: Bearer ${API_KEY}")

  STATUS=$(echo "$RESPONSE" | jq -er '.status')

  echo "Attempt ${attempt}: ${STATUS}"

  case "$STATUS" in
    live)
      DEPLOYED_COMMIT=$(echo "$RESPONSE" | jq -er '.commit.id')

      if [[ "$DEPLOYED_COMMIT" != "$COMMIT_SHA" ]]; then
        echo "Unexpected deployed commit"
        exit 1
      fi

      echo "Deployment completed successfully"
      exit 0
      ;;

    build_failed|update_failed|pre_deploy_failed|canceled|deactivated)
      echo "Deployment failed: ${STATUS}"
      exit 1
      ;;
  esac

  sleep 10
done

echo "Deployment timed out"
exit 1
