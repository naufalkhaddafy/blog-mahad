#!/bin/bash
set -e

# Serialize shared bootstrap/cache rebuilds across app, queue, and scheduler
# so concurrent optimize:clear calls never delete routes-v7.php mid-boot.
warm_cache_locked() {
  mkdir -p /app/bootstrap/cache
  if command -v flock >/dev/null 2>&1; then
    (
      flock -x 200
      echo "Clearing stale cache..."
      php artisan optimize:clear
      php artisan package:discover
      echo "Rebuilding optimized cache..."
      php artisan optimize
    ) 200>/app/bootstrap/cache/.bootstrap.lock
  else
    php artisan optimize:clear
    php artisan package:discover
    php artisan optimize
  fi
}

wait_for_cache() {
  for i in $(seq 1 30); do
    if [ -f /app/bootstrap/cache/config.php ] && [ -f /app/bootstrap/cache/routes-v7.php ]; then
      return 0
    fi
    sleep 1
  done
  return 0
}

case "$1" in
  octane)
    warm_cache_locked
    echo "Starting Octane..."
    exec php artisan octane:start --server=frankenphp --host=0.0.0.0 --port=80 --admin-port=2019 --caddyfile=/app/docker/production/Caddyfile
    ;;
  ssr)
    if [ ! -f /app/bootstrap/ssr/ssr.js ] && [ ! -f /app/bootstrap/ssr/ssr.mjs ]; then
      echo "SSR bundle not found in /app/bootstrap/ssr!" >&2
      exit 1
    fi
    SSR_ENTRY="/app/bootstrap/ssr/ssr.js"
    [ -f /app/bootstrap/ssr/ssr.mjs ] && SSR_ENTRY="/app/bootstrap/ssr/ssr.mjs"
    echo "Starting Inertia SSR server (${SSR_ENTRY})..."
    exec node "$SSR_ENTRY"
    ;;
  reverb)
    exec php artisan reverb:start --host=0.0.0.0 --port=8080
    ;;
  scheduler)
    wait_for_cache
    exec php artisan schedule:work
    ;;
  queue)
    wait_for_cache
    exec php artisan horizon
    ;;
  *)
    exec "$@"
    ;;
esac
