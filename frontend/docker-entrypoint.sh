#!/bin/sh
set -eu

cd /app

if [ -f package.json ] && [ ! -x node_modules/.bin/vite ]; then
    echo "Installing npm dependencies..."
    if [ -f package-lock.json ]; then
        npm ci
    else
        npm install
    fi
fi

if [ -f .env.example ] && [ ! -f .env ]; then
    echo "Creating .env from .env.example..."
    cp .env.example .env
fi

exec "$@"
