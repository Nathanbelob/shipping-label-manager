.PHONY: help up down restart build logs ps migrate seed fresh test shell-backend shell-frontend frontend-build

DOCKER_COMPOSE := docker compose

help: ## Show available commands
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-18s\033[0m %s\n", $$1, $$2}'

up: ## Build and start all containers in detached mode
	$(DOCKER_COMPOSE) up -d --build

down: ## Stop and remove containers
	$(DOCKER_COMPOSE) down

restart: ## Restart all services
	$(DOCKER_COMPOSE) restart

build: ## Rebuild container images without cache
	$(DOCKER_COMPOSE) build --no-cache

logs: ## Follow logs from all services
	$(DOCKER_COMPOSE) logs -f

ps: ## Show running container status
	$(DOCKER_COMPOSE) ps

migrate: ## Run Laravel database migrations
	$(DOCKER_COMPOSE) exec backend php artisan migrate

seed: ## Run Laravel database seeders
	$(DOCKER_COMPOSE) exec backend php artisan db:seed

fresh: ## Reset database, re-run migrations and seeders
	$(DOCKER_COMPOSE) exec backend php artisan migrate:fresh --seed

test: ## Run backend PHPUnit test suite
	$(DOCKER_COMPOSE) exec backend php artisan test

shell-backend: ## Open a bash shell inside the backend container
	$(DOCKER_COMPOSE) exec backend bash

shell-frontend: ## Open a shell inside the frontend container
	$(DOCKER_COMPOSE) exec frontend sh

frontend-build: ## Type-check and build the frontend for production
	$(DOCKER_COMPOSE) exec frontend npm run build
