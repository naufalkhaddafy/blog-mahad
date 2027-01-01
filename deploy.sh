#!/bin/bash
set -euo pipefail

# =============================================================================
# Zero-Touch Production Deployment with Tagging & Automatic Rollback
# Usage:
#   ./deploy.sh                  -> deploys IMAGE_TAG (default: latest)
#   ./deploy.sh <image-tag>      -> deploys specific GHCR image tag (e.g. abc1234)
#   ./deploy.sh --rollback       -> rolls back to .deploy_previous_tag
# =============================================================================

COMPOSE_FILE="docker-compose.prod.yaml"
ENV_FILE=".env"
EXAMPLE_ENV_FILE=".env.example"
STATE_CURRENT=".deploy_current_tag"
STATE_PREVIOUS=".deploy_previous_tag"
HISTORY_LOG=".deploy_history.log"
LOCK_FILE=".deploy.lock"
IMAGE_REPO="ghcr.io/naufalkhaddafy/blog-mahad"

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

log_info() { echo -e "${YELLOW}[$(date -u +%H:%M:%S)] $*${NC}"; }
log_ok()   { echo -e "${GREEN}[$(date -u +%H:%M:%S)] $*${NC}"; }
log_err()  { echo -e "${RED}[$(date -u +%H:%M:%S)] $*${NC}" >&2; }

record_history() {
    local status="$1"
    local tag="$2"
    local note="${3:-}"
    echo "$(date -u +%Y-%m-%dT%H:%M:%SZ) | ${status} | ${tag} | ${note}" >> "$HISTORY_LOG"
}

# Prevent overlapping deployments
if command -v flock >/dev/null 2>&1; then
    exec 9>"$LOCK_FILE"
    if ! flock -n 9; then
        log_err "Another deployment is already in progress. Aborting."
        exit 1
    fi
fi

# Determine target image tag
IS_ROLLBACK=false
if [ "${1:-}" = "--rollback" ]; then
    if [ ! -s "$STATE_PREVIOUS" ]; then
        log_err "No previous tag recorded in ${STATE_PREVIOUS}. Cannot rollback."
        exit 1
    fi
    TARGET_TAG="$(cat "$STATE_PREVIOUS" | tr -d '[:space:]')"
    IS_ROLLBACK=true
    log_info "Manual rollback requested -> target tag: ${TARGET_TAG}"
elif [ -n "${1:-}" ]; then
    TARGET_TAG="$1"
else
    TARGET_TAG="${IMAGE_TAG:-latest}"
fi

# Detect currently deployed tag for rollback fallback
PREV_TAG=""
if [ -s "$STATE_CURRENT" ]; then
    PREV_TAG="$(cat "$STATE_CURRENT" | tr -d '[:space:]')"
elif docker inspect blog-mahad >/dev/null 2>&1; then
    CURRENT_IMG="$(docker inspect --format='{{.Config.Image}}' blog-mahad 2>/dev/null || true)"
    if [[ "$CURRENT_IMG" == *:* ]]; then
        PREV_TAG="${CURRENT_IMG##*:}"
    fi
fi

log_ok "Starting Zero-Touch Production Deployment..."
log_info "Target tag: ${TARGET_TAG} | Previous tag: ${PREV_TAG:-<none>}"

# Helper: wait for HTTP 200 on app + healthy SSR + running workers
verify_health() {
    local max_attempts=30
    local delay=2
    local app_ok=false
    local ssr_ok=false

    log_info "Verifying app HTTP & SSR health (up to $((max_attempts * delay))s)..."
    for i in $(seq 1 "$max_attempts"); do
        if [ "$app_ok" = false ]; then
            local http_code
            http_code="$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:8001/ || echo '000')"
            if [ "$http_code" = "200" ]; then
                app_ok=true
                log_ok "App HTTP 200 OK (attempt ${i})"
            fi
        fi

        if [ "$ssr_ok" = false ]; then
            if docker compose -f "$COMPOSE_FILE" exec -T ssr node -e "fetch('http://127.0.0.1:13714/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))" >/dev/null 2>&1; then
                ssr_ok=true
                log_ok "SSR /health OK (attempt ${i})"
            fi
        fi

        if [ "$app_ok" = true ] && [ "$ssr_ok" = true ]; then
            break
        fi
        sleep "$delay"
    done

    if [ "$app_ok" != true ]; then
        log_err "Healthcheck FAILED: app did not return HTTP 200."
        return 1
    fi
    if [ "$ssr_ok" != true ]; then
        log_err "Healthcheck FAILED: SSR server did not pass /health."
        return 1
    fi

    # Verify SSR HTML actually contains server-rendered markup
    if ! curl -sf http://127.0.0.1:8001/ | grep -q "<h1"; then
        log_err "Healthcheck FAILED: homepage response missing SSR <h1> markup."
        return 1
    fi
    log_ok "SSR HTML render check OK (<h1 found)."

    # Verify supporting services are running
    for svc in reverb queue scheduler; do
        if ! docker compose -f "$COMPOSE_FILE" ps --status running --services | grep -qx "$svc"; then
            log_err "Healthcheck FAILED: service '${svc}' is not running."
            return 1
        fi
    done
    log_ok "Supporting services running (reverb, queue, scheduler)."

    # Log effective broadcast config (non-fatal informational)
    local bcast_info
    bcast_info="$(docker compose -f "$COMPOSE_FILE" exec -T app php artisan tinker --execute='echo json_encode(["driver"=>config("broadcasting.default"),"host"=>config("broadcasting.connections.reverb.options.host"),"scheme"=>config("broadcasting.connections.reverb.options.scheme")]);' 2>/dev/null | tail -n 1 || true)"
    log_info "Broadcast config: ${bcast_info}"
    return 0
}

# Helper: wait for MariaDB readiness
wait_for_db() {
    local max_attempts=30
    local delay=2
    log_info "Waiting for database connection..."
    for i in $(seq 1 "$max_attempts"); do
        if docker compose -f "$COMPOSE_FILE" exec -T app php -r '
            try {
                new PDO(
                    "mysql:host=".getenv("DB_HOST").";port=".(getenv("DB_PORT")?:3306).";dbname=".getenv("DB_DATABASE"),
                    getenv("DB_USERNAME"),
                    getenv("DB_PASSWORD"),
                    [PDO::ATTR_TIMEOUT => 3]
                );
                exit(0);
            } catch (Throwable $e) {
                exit(1);
            }
        ' >/dev/null 2>&1; then
            log_ok "Database ready (attempt ${i})."
            return 0
        fi
        sleep "$delay"
    done
    log_err "Database did not become ready in time."
    return 1
}

# Automatic rollback handler
rollback() {
    local reason="$1"
    log_err "=========================================="
    log_err "DEPLOYMENT FAILED: ${reason}"
    if [ "$IS_ROLLBACK" = true ] || [ -z "$PREV_TAG" ] || [ "$PREV_TAG" = "$TARGET_TAG" ]; then
        log_err "No distinct previous tag available for automatic rollback."
        record_history "FAILED" "$TARGET_TAG" "${reason} (no rollback)"
        exit 1
    fi

    log_err "Initiating AUTOMATIC ROLLBACK to tag: ${PREV_TAG}"
    log_err "=========================================="
    export IMAGE_TAG="$PREV_TAG"
    docker compose -f "$COMPOSE_FILE" pull app ssr reverb scheduler queue || true
    docker compose -f "$COMPOSE_FILE" up -d --remove-orphans || true

    if verify_health; then
        log_ok "Rollback to ${PREV_TAG} succeeded! Production restored."
        echo "$PREV_TAG" > "$STATE_CURRENT"
        record_history "ROLLED_BACK" "$TARGET_TAG" "reason=${reason}; restored=${PREV_TAG}"
    else
        log_err "CRITICAL: Rollback to ${PREV_TAG} also failed health checks! Check logs immediately."
        record_history "ROLLBACK_FAILED" "$TARGET_TAG" "reason=${reason}; attempted=${PREV_TAG}"
    fi
    exit 1
}

# 1. Networks (public_network is external in docker-compose.prod.yaml)
log_info "Checking Docker networks..."
if [ -z "$(docker network ls -q -f name='^public_network$')" ]; then
    log_info "Creating external network: public_network..."
    docker network create public_network
fi

# 2. Environment file check
if [ ! -f "$ENV_FILE" ]; then
    if [ -f "$EXAMPLE_ENV_FILE" ]; then
        log_info "File .env not found. Copying from ${EXAMPLE_ENV_FILE}..."
        cp "$EXAMPLE_ENV_FILE" "$ENV_FILE"
        chmod 600 "$ENV_FILE"
    else
        log_err "Neither .env nor .env.example found!"
        exit 1
    fi
fi

# 3. Ensure APP_KEY exists
APP_KEY="$(grep '^APP_KEY=' "$ENV_FILE" | cut -d '=' -f2- || true)"
if [ -z "$APP_KEY" ] || [[ "$APP_KEY" == *"GENERATE_YOUR_OWN_KEY_HERE"* ]]; then
    log_info "Generating new APP_KEY..."
    KEY="base64:$(openssl rand -base64 32)"
    ESCAPED_KEY="$(printf '%s\n' "$KEY" | sed -e 's/[\/&]/\\&/g')"
    if grep -q '^APP_KEY=' "$ENV_FILE"; then
        sed -i "s/^APP_KEY=.*/APP_KEY=${ESCAPED_KEY}/" "$ENV_FILE"
    else
        echo "APP_KEY=${KEY}" >> "$ENV_FILE"
    fi
    log_ok "APP_KEY generated."
fi

# 4. Ensure host directories exist with safe permissions (non-interactive sudo -n)
log_info "Ensuring storage & cache directories..."
mkdir -p storage/app/public storage/framework/{cache,sessions,views} storage/logs bootstrap/cache
if [ "$(id -u)" -eq 0 ]; then
    chown -R 82:82 storage bootstrap/cache
    chmod -R 775 storage bootstrap/cache
    mkdir -p /mnt/hdd500/blog-mahad-recordings
    chown -R 82:82 /mnt/hdd500/blog-mahad-recordings
    chmod -R 775 /mnt/hdd500/blog-mahad-recordings
elif command -v sudo >/dev/null 2>&1 && sudo -n true 2>/dev/null; then
    sudo -n chown -R 82:82 storage bootstrap/cache
    sudo -n chmod -R 775 storage bootstrap/cache
    sudo -n mkdir -p /mnt/hdd500/blog-mahad-recordings
    sudo -n chown -R 82:82 /mnt/hdd500/blog-mahad-recordings
    sudo -n chmod -R 775 /mnt/hdd500/blog-mahad-recordings
else
    log_info "Skipping chown (no passwordless sudo); assuming host permissions are already configured."
fi

# 5. Pull target tagged image
export IMAGE_TAG="$TARGET_TAG"
log_info "Pulling image ${IMAGE_REPO}:${IMAGE_TAG}..."
if ! docker compose -f "$COMPOSE_FILE" pull; then
    log_err "Failed to pull image tag: ${TARGET_TAG}"
    record_history "PULL_FAILED" "$TARGET_TAG" "image pull error"
    exit 1
fi

# 6. Recreate & start services
log_info "Starting services with IMAGE_TAG=${IMAGE_TAG}..."
if ! docker compose -f "$COMPOSE_FILE" up -d --remove-orphans; then
    rollback "docker compose up failed"
fi

# 7. Wait for DB & run migrations
if ! wait_for_db; then
    rollback "database not ready"
fi

if [ "$IS_ROLLBACK" = false ]; then
    log_info "Waiting for app cache warmup before migrations..."
    docker compose -f "$COMPOSE_FILE" exec -T app sh -c '
        for i in $(seq 1 30); do
            if [ -f /app/bootstrap/cache/config.php ] && [ -f /app/bootstrap/cache/routes-v7.php ]; then
                exit 0
            fi
            sleep 1
        done
        exit 0
    ' || true

    log_info "Running database migrations..."
    if ! docker compose -f "$COMPOSE_FILE" exec -T app php artisan migrate --force; then
        rollback "php artisan migrate failed"
    fi

    # Seed once if DB has no users
    HAS_USERS="$(docker compose -f "$COMPOSE_FILE" exec -T app php artisan tinker --execute='echo App\Models\User::exists() ? "1" : "0";' 2>/dev/null | grep -o '[01]' | tail -n 1 || echo '1')"
    if [ "$HAS_USERS" = "0" ]; then
        log_info "No users found. Running DatabaseSeeder..."
        docker compose -f "$COMPOSE_FILE" exec -T app php artisan db:seed --force || rollback "db:seed failed"
    fi
fi

# 8. Ensure storage symlink exists (idempotent)
docker compose -f "$COMPOSE_FILE" exec -T app sh -c '[ -L public/storage ] || php artisan storage:link' || true

# 9. Strict health & SSR verification (triggers automatic rollback on failure)
if ! verify_health; then
    rollback "post-deploy health checks failed"
fi

# 10. Persist tag state for future rollback
if [ -n "$PREV_TAG" ] && [ "$PREV_TAG" != "$TARGET_TAG" ]; then
    echo "$PREV_TAG" > "$STATE_PREVIOUS"
fi
echo "$TARGET_TAG" > "$STATE_CURRENT"
record_history "$([ "$IS_ROLLBACK" = true ] && echo 'MANUAL_ROLLBACK_OK' || echo 'SUCCESS')" "$TARGET_TAG" "prev=${PREV_TAG:-none}"

# 11. Prune dangling images to keep homelab disk clean
log_info "Pruning unused dangling Docker images..."
docker image prune -f >/dev/null 2>&1 || true

log_ok "=========================================="
log_ok "Deployment SUCCESS! Active tag: ${TARGET_TAG}"
log_ok "Previous tag (rollback target): ${PREV_TAG:-<none>}"
log_ok "Manual rollback command: ./deploy.sh --rollback"
log_ok "=========================================="
