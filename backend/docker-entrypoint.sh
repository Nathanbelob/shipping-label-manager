#!/usr/bin/env bash
set -euo pipefail

cd /var/www/html

if [ -f composer.json ] && [ ! -f vendor/autoload.php ]; then
    echo "Installing Composer dependencies..."
    composer install --no-interaction --prefer-dist
fi

if [ -f .env.example ] && [ ! -f .env ]; then
    echo "Creating .env from .env.example..."
    cp .env.example .env
fi

if [ -f artisan ] && [ -f .env ] && grep -qE '^APP_KEY=$' .env; then
    echo "Generating Laravel application key..."
    php artisan key:generate --force --no-interaction
fi

mkdir -p storage/app/private/labels storage/framework/cache storage/framework/sessions storage/framework/views storage/logs bootstrap/cache

exec "$@"
