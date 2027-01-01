#!/bin/bash
set -e

case "$1" in
  octane)
    echo "Clearing stale cache..."
    php artisan optimize:clear
    php artisan package:discover
    echo "Rebuilding optimized cache..."
    php artisan optimize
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
    # Scheduler juga perlu config fresh
    php artisan optimize:clear
    php artisan package:discover
    php artisan optimize
    exec php artisan schedule:work
    ;;
  queue)
    # Queue worker juga perlu config fresh
    php artisan optimize:clear
    php artisan package:discover
    php artisan optimize
    exec php artisan horizon
    ;;
  *)
    exec "$@"
    ;;
esac
