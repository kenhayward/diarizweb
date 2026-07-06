#!/usr/bin/env bash
set -euo pipefail

# Load config (DEPLOY_HOST, DEPLOY_DIR, WEB_PORT, IMAGE)
if [ -f .env ]; then set -a; . ./.env; set +a; fi
: "${DEPLOY_HOST:?set DEPLOY_HOST in .env}"
: "${DEPLOY_DIR:=~/diariz-web}"
: "${IMAGE:=diariz-web:latest}"

echo "==> Building site"
npm ci
npm run build

echo "==> Building image $IMAGE"
docker build -t "$IMAGE" .

echo "==> Shipping image to $DEPLOY_HOST"
docker save "$IMAGE" | gzip | ssh "$DEPLOY_HOST" 'gunzip | docker load'

echo "==> Copying compose + env"
ssh "$DEPLOY_HOST" "mkdir -p $DEPLOY_DIR"
scp docker-compose.yml "$DEPLOY_HOST:$DEPLOY_DIR/docker-compose.yml"
scp .env "$DEPLOY_HOST:$DEPLOY_DIR/.env"

echo "==> Starting container"
ssh "$DEPLOY_HOST" "cd $DEPLOY_DIR && docker compose up -d"

echo "==> Done. Container listening on port ${WEB_PORT:-8088} on the node."
