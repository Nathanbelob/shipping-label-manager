# Plano de Implementação — USPS Shipping Label Manager (EasyPost)

Este documento define a arquitetura, modelagem de dados, contrato da API, estrutura de código (backend e frontend), estratégia de testes e plano incremental de execução para o desafio **"Generate and store a USPS Shipping Label"**.

---

## 1. Visão Geral e Decisões Arquiteturais

- **Monorepo Git:**
  - `/backend`: API REST em **Laravel 12** (PHP 8.5+, `declare(strict_types=1);`), seguindo o **Pragmatic Action Pattern**.
  - `/frontend`: SPA em **React + TypeScript + Vite + Tailwind CSS**, usando **TanStack Query** para server state.
  - Raiz: `compose.yaml` (zero dependências locais) + `Makefile` para comandos diários.
  - **Idioma padrão do repositório:** 100% em **inglês** (código, comentários, mensagens de erro da API, textos da UI, commits e `README.md`).
- **Infraestrutura Docker (`compose.yaml`):**
  - `db`: `mysql:8.4` com volume persistente (`mysql_data`), `healthcheck` (`mysqladmin ping`) e script de inicialização criando o banco principal (`shipping_labels`) e o banco de testes (`shipping_labels_test`).
  - `backend`: container PHP 8.5 (`php:8.5-cli` com `composer` e extensões `pdo_mysql`, `mbstring`, `zip`, `bcmath`, `curl`, `xml`) servindo a API via `php artisan serve --host=0.0.0.0 --port=8000` com volume montado para desenvolvimento ágil (`composer.json` com `"php": "^8.5"`).
  - `frontend`: container `node:22-alpine` executando Vite com `--host 0.0.0.0` na porta `5173` com hot reload.
  - **Sem Redis / Filas:** mantido fora do escopo para respeitar o recorte pragmático de 4h (será documentado no `README.md` como evolução futura para geração em lote / webhooks).
- **Segurança & Isolamento no Fluxo de 2 Passos:**
  - Todas as chamadas à EasyPost ocorrem exclusivamente no backend via `EasyPostClient` (`EASYPOST_API_KEY` nunca sai do servidor).
  - Persistimos a cotação do Passo 1 em `shipment_quotes` vinculada ao `user_id` (com `expires_at`). No Passo 2 (`POST /api/labels`), o backend valida: (1) ownership da cotação, (2) que a cotação ainda não foi comprada (`409 Conflict` em tentativa duplicada), (3) que a cotação não expirou (tratando `expires_at` e eventual expiração reportada pela EasyPost com `422`/`409` orientando gerar nova cotação) e (4) que o `rate_id` escolhido pertence à lista de tarifas **USPS** previamente filtradas (impedindo bypass client-side).
  - O arquivo da etiqueta (`PNG` padrão para preview inline e impressão consistente, com suporte opcional a `PDF`) é baixado da EasyPost para o disco local **privado** (`storage/app/private/labels/...`) e servido apenas via endpoint autenticado (`GET /api/labels/{label}/file`) protegido por `ShippingLabelPolicy`.

---

## 2. Modelagem do Banco de Dados (MySQL 8.x)

### 2.1 Diagrama de Relacionamento

```text
users (1) ────────< (N) shipment_quotes (1) ──────── (0..1) shipping_labels
  │                                                                ▲
  └───────────────────────────────< (N) ───────────────────────────┘
```

### 2.2 Tabelas, Colunas, Tipos, Índices e FKs

#### `users` (padrão Laravel)
| Coluna | Tipo MySQL | Restrições |
|---|---|---|
| `id` | `BIGINT UNSIGNED` | `PK`, `AUTO_INCREMENT` |
| `name` | `VARCHAR(255)` | `NOT NULL` |
| `email` | `VARCHAR(255)` | `NOT NULL`, `UNIQUE` |
| `email_verified_at` | `TIMESTAMP` | `NULL` |
| `password` | `VARCHAR(255)` | `NOT NULL` |
| `remember_token` | `VARCHAR(100)` | `NULL` |
| `created_at` / `updated_at` | `TIMESTAMP` | `NULL` |

#### `personal_access_tokens` (padrão Laravel Sanctum)
- Tabela padrão gerada pelo Sanctum para autenticação via Bearer Token.

#### `shipment_quotes` (cotações do Passo 1)
Armazena a cotação gerada na EasyPost para garantir isolamento por usuário, validação server-side de tarifas USPS e proteção contra compra duplicada no Passo 2.

| Coluna | Tipo MySQL | Restrições / Observações |
|---|---|---|
| `id` | `BIGINT UNSIGNED` | `PK`, `AUTO_INCREMENT` |
| `user_id` | `BIGINT UNSIGNED` | `NOT NULL`, `FK -> users(id) ON DELETE CASCADE` |
| `easypost_shipment_id` | `VARCHAR(100)` | `NOT NULL`, `UNIQUE` (ex: `shp_...`) |
| `status` | `VARCHAR(20)` | `NOT NULL`, `DEFAULT 'quoted'` (`quoted`, `purchased`, `expired`) |
| `label_format` | `VARCHAR(10)` | `NOT NULL`, `DEFAULT 'PNG'` (`PNG` ou `PDF`) |
| `from_address` | `JSON` | `NOT NULL` — snapshot validado (US-only) |
| `to_address` | `JSON` | `NOT NULL` — snapshot validado (US-only) |
| `parcel` | `JSON` | `NOT NULL` — `length`, `width`, `height` (in), `weight` (oz) |
| `usps_rates` | `JSON` | `NOT NULL` — tarifas USPS filtradas e ordenadas por preço |
| `expires_at` | `TIMESTAMP` | `NULL` |
| `created_at` / `updated_at` | `TIMESTAMP` | `NULL` |

- **Índices:**
  - `UNIQUE uq_shipment_quotes_easypost_id (easypost_shipment_id)`
  - `INDEX idx_shipment_quotes_user_status (user_id, status)`

#### `shipping_labels` (etiquetas compradas do Passo 2)
Armazena um snapshot imutável e auditável da etiqueta comprada (sem joins para leitura de endereços e sem N+1).

| Coluna | Tipo MySQL | Restrições / Observações |
|---|---|---|
| `id` | `BIGINT UNSIGNED` | `PK`, `AUTO_INCREMENT` |
| `user_id` | `BIGINT UNSIGNED` | `NOT NULL`, `FK -> users(id) ON DELETE CASCADE` |
| `shipment_quote_id` | `BIGINT UNSIGNED` | `NULL`, `UNIQUE`, `FK -> shipment_quotes(id) ON DELETE SET NULL` |
| `easypost_shipment_id` | `VARCHAR(100)` | `NOT NULL`, `UNIQUE` |
| `easypost_rate_id` | `VARCHAR(100)` | `NOT NULL` |
| `easypost_postage_label_id` | `VARCHAR(100)` | `NULL` |
| `carrier` | `VARCHAR(50)` | `NOT NULL`, `DEFAULT 'USPS'` |
| `service` | `VARCHAR(100)` | `NOT NULL` (ex: `GroundAdvantage`, `Priority`, `Express`) |
| `rate_cents` | `INT UNSIGNED` | `NOT NULL` (valor em centavos para precisão monetária) |
| `currency` | `CHAR(3)` | `NOT NULL`, `DEFAULT 'USD'` |
| `delivery_days` | `TINYINT UNSIGNED` | `NULL` |
| `tracking_code` | `VARCHAR(100)` | `NOT NULL` |
| `tracker_public_url` | `VARCHAR(500)` | `NULL` |
| `label_format` | `VARCHAR(10)` | `NOT NULL`, `DEFAULT 'PNG'` (`PNG` ou `PDF`) |
| `label_url` | `VARCHAR(1000)` | `NOT NULL` (URL original da EasyPost como referência) |
| `label_file_path` | `VARCHAR(500)` | `NOT NULL` (caminho no storage local privado) |
| `label_mime_type` | `VARCHAR(100)` | `NOT NULL` (`image/png` ou `application/pdf`) |
| `from_name` | `VARCHAR(255)` | `NOT NULL` |
| `from_company` | `VARCHAR(255)` | `NULL` |
| `from_street1` | `VARCHAR(255)` | `NOT NULL` |
| `from_street2` | `VARCHAR(255)` | `NULL` |
| `from_city` | `VARCHAR(100)` | `NOT NULL` |
| `from_state` | `CHAR(2)` | `NOT NULL` |
| `from_zip` | `VARCHAR(10)` | `NOT NULL` |
| `from_country` | `CHAR(2)` | `NOT NULL`, `DEFAULT 'US'` |
| `from_phone` | `VARCHAR(30)` | `NULL` |
| `to_name` | `VARCHAR(255)` | `NOT NULL` |
| `to_company` | `VARCHAR(255)` | `NULL` |
| `to_street1` | `VARCHAR(255)` | `NOT NULL` |
| `to_street2` | `VARCHAR(255)` | `NULL` |
| `to_city` | `VARCHAR(100)` | `NOT NULL` |
| `to_state` | `CHAR(2)` | `NOT NULL` |
| `to_zip` | `VARCHAR(10)` | `NOT NULL` |
| `to_country` | `CHAR(2)` | `NOT NULL`, `DEFAULT 'US'` |
| `to_phone` | `VARCHAR(30)` | `NULL` |
| `parcel_length` | `DECIMAL(8,2)` | `NOT NULL` (inches) |
| `parcel_width` | `DECIMAL(8,2)` | `NOT NULL` (inches) |
| `parcel_height` | `DECIMAL(8,2)` | `NOT NULL` (inches) |
| `parcel_weight` | `DECIMAL(8,2)` | `NOT NULL` (oz) |
| `purchased_at` | `TIMESTAMP` | `NOT NULL` |
| `created_at` / `updated_at` | `TIMESTAMP` | `NULL` |

- **Índices:**
  - `UNIQUE uq_shipping_labels_easypost_shipment (easypost_shipment_id)`
  - `UNIQUE uq_shipping_labels_quote (shipment_quote_id)`
  - `INDEX idx_shipping_labels_user_created (user_id, created_at)`
  - `INDEX idx_shipping_labels_user_tracking (user_id, tracking_code)`

---

## 3. Contrato da API REST

Prefixo base: `/api`
Headers padrão: `Accept: application/json`, `Content-Type: application/json`
Autenticação: `Authorization: Bearer <token>` (Laravel Sanctum)

### 3.1 Tabela de Endpoints

| Método | Endpoint | Auth | Descrição |
|---|---|---|---|
| `GET` | `/api/health` | Pública | Healthcheck da aplicação e conexão com o MySQL |
| `POST` | `/api/auth/register` | Pública | Registra usuário e retorna Bearer token |
| `POST` | `/api/auth/login` | Pública | Autentica usuário e retorna Bearer token |
| `POST` | `/api/auth/logout` | Bearer | Revoga o token atual |
| `GET` | `/api/auth/me` | Bearer | Retorna dados do usuário autenticado |
| `POST` | `/api/shipments/rates` | Bearer | **Passo 1:** cria shipment na EasyPost, filtra USPS, ordena por preço e retorna `shipment_id` + `rates` |
| `POST` | `/api/labels` | Bearer | **Passo 2:** compra tarifa USPS escolhida, baixa etiqueta para storage privado e persiste no MySQL |
| `GET` | `/api/labels` | Bearer | Lista paginada das etiquetas do usuário (`?page=1&per_page=10&search=...`) |
| `GET` | `/api/labels/{label}` | Bearer + Policy | Detalhes de uma etiqueta do usuário |
| `GET` | `/api/labels/{label}/file` | Bearer + Policy | Stream autenticado da etiqueta (`inline` por padrão; `?download=1` força `attachment`) |

### 3.2 Payloads Principais

#### `POST /api/auth/register`
- **Request:**
```json
{
  "name": "Jane Doe",
  "email": "jane@example.com",
  "password": "password123",
  "password_confirmation": "password123"
}
```
- **Response (`201 Created`):**
```json
{
  "data": {
    "user": {
      "id": 1,
      "name": "Jane Doe",
      "email": "jane@example.com",
      "created_at": "2026-12-23T18:30:00Z"
    },
    "token": "1|laravel_sanctum_token..."
  }
}
```

#### `POST /api/shipments/rates` (Passo 1 — Cotação USPS)
- **Request:**
```json
{
  "from_address": {
    "name": "Dr. Steve Brule",
    "company": "EasyPost",
    "street1": "417 Montgomery Street",
    "street2": "5th Floor",
    "city": "San Francisco",
    "state": "CA",
    "zip": "94104",
    "country": "US",
    "phone": "415-528-7555"
  },
  "to_address": {
    "name": "George Costanza",
    "company": null,
    "street1": "179 N Harbor Dr",
    "street2": null,
    "city": "Redondo Beach",
    "state": "CA",
    "zip": "90277-1234",
    "country": "US",
    "phone": "310-808-5243"
  },
  "parcel": {
    "length": 10.5,
    "width": 8.0,
    "height": 4.0,
    "weight": 15.5
  },
  "label_format": "PNG"
}
```
- **Validações obrigatórias (`422`):**
  - `from_address.country` e `to_address.country`: estritamente `'US'`.
  - `from_address.state` e `to_address.state`: Backed Enum `UsState` (50 estados + `DC`).
  - `from_address.zip` e `to_address.zip`: regex `/^\d{5}(-\d{4})?$/`.
  - `parcel.length`, `width`, `height` (inches) e `weight` (oz): numéricos, `> 0`, limites razoáveis.
  - `label_format`: opcional, `PNG` ou `PDF` (padrão `PNG`).
- **Response (`200 OK`):**
```json
{
  "data": {
    "shipment_id": "shp_abc123",
    "label_format": "PNG",
    "rates": [
      {
        "id": "rate_001",
        "carrier": "USPS",
        "service": "GroundAdvantage",
        "rate": "5.93",
        "rate_cents": 593,
        "currency": "USD",
        "delivery_days": 3,
        "delivery_date_guaranteed": false
      },
      {
        "id": "rate_002",
        "carrier": "USPS",
        "service": "Priority",
        "rate": "8.45",
        "rate_cents": 845,
        "currency": "USD",
        "delivery_days": 2,
        "delivery_date_guaranteed": false
      }
    ]
  }
}
```

#### `POST /api/labels` (Passo 2 — Compra e Geração)
- **Request:**
```json
{
  "shipment_id": "shp_abc123",
  "rate_id": "rate_001"
}
```
- **Response (`201 Created`):**
```json
{
  "data": {
    "id": 42,
    "easypost_shipment_id": "shp_abc123",
    "easypost_rate_id": "rate_001",
    "carrier": "USPS",
    "service": "GroundAdvantage",
    "rate": "5.93",
    "rate_cents": 593,
    "currency": "USD",
    "delivery_days": 3,
    "tracking_code": "9400100109361130031130",
    "tracker_public_url": "https://track.easypost.com/djE6...",
    "label_format": "PNG",
    "label_mime_type": "image/png",
    "label_url": "https://easypost-files.s3.us-west-2.amazonaws.com/...",
    "file_url": "/api/labels/42/file",
    "from_address": {
      "name": "Dr. Steve Brule",
      "company": "EasyPost",
      "street1": "417 Montgomery Street",
      "street2": "5th Floor",
      "city": "San Francisco",
      "state": "CA",
      "zip": "94104",
      "country": "US",
      "phone": "415-528-7555"
    },
    "to_address": {
      "name": "George Costanza",
      "company": null,
      "street1": "179 N Harbor Dr",
      "street2": null,
      "city": "Redondo Beach",
      "state": "CA",
      "zip": "90277-1234",
      "country": "US",
      "phone": "310-808-5243"
    },
    "parcel": {
      "length": 10.5,
      "width": 8.0,
      "height": 4.0,
      "weight": 15.5,
      "dimension_unit": "in",
      "weight_unit": "oz"
    },
    "purchased_at": "2026-12-23T18:35:00Z",
    "created_at": "2026-12-23T18:35:00Z"
  }
}
```

### 3.3 Padronização de Erros HTTP
- `401 Unauthorized`: token ausente, expirado ou inválido.
- `403 Forbidden`: tentativa de acessar, baixar ou comprar recurso de outro usuário.
- `404 Not Found`: recurso não encontrado.
- `409 Conflict`: cotação já foi comprada anteriormente ou expirou (orientando o usuário a gerar uma nova cotação).
- `422 Unprocessable Entity`: erros de validação (US-only, ZIP, dimensões, rate inválida, ou nenhuma tarifa USPS disponível).
- `502 Bad Gateway`: erro na integração com a EasyPost (mensagem amigável sanitizada, sem expor API key nem stacktrace).

---

## 4. Estrutura Backend (`/backend/app`)

Todos os arquivos PHP usarão `declare(strict_types=1);` e tipagem estrita PHP 8.5+.

### 4.1 `Enums/`
- `UsState.php`: Backed Enum (`string`) com os 50 estados americanos + `DC`.
- `LabelFormat.php`: Backed Enum (`PNG = 'PNG'`, `PDF = 'PDF'`) com helpers `extension(): string` e `mimeType(): string`.
- `QuoteStatus.php`: Backed Enum (`QUOTED = 'quoted'`, `PURCHASED = 'purchased'`, `EXPIRED = 'expired'`).

### 4.2 `DTOs/` (`final readonly class`)
- `AddressData.php`: dados de endereço validado + `toEasyPostArray()`, `toArray()`, `fromArray()`.
- `ParcelData.php`: dimensões em `inches` e peso em `oz` + `toEasyPostArray()`, `toArray()`, `fromArray()`.
- `CreateRatesData.php`: agrega `fromAddress`, `toAddress`, `parcel` e `labelFormat`.
- `UspsRateData.php`: tarifa USPS normalizada (`id`, `carrier`, `service`, `rate`, `rateCents`, `currency`, `deliveryDays`, `deliveryDateGuaranteed`).
- `QuoteRatesResultData.php`: resultado do Passo 1 (`shipmentId`, `labelFormat`, `rates`).
- `BuyLabelData.php`: entrada do Passo 2 (`shipmentId`, `rateId`).
- `PurchasedShipmentData.php`: retorno tipado do `buy` da EasyPost (`shipmentId`, `rateId`, `postageLabelId`, `carrier`, `service`, `rateCents`, `currency`, `deliveryDays`, `trackingCode`, `trackerPublicUrl`, `labelUrl`, `labelFormat`).

### 4.3 `Services/EasyPost/`
- `EasyPostClient.php`: cliente HTTP dedicado baseado em `Illuminate\Support\Facades\Http` (configurado via `config/easypost.php`, facilmente mockável via `Http::fake()`).
  - `createShipment(CreateRatesData $data): array` -> `POST /v2/shipments` (enviando `options.label_format`).
  - `buyShipment(string $shipmentId, string $rateId): PurchasedShipmentData` -> `POST /v2/shipments/{id}/buy`.
  - `downloadLabelFile(string $labelUrl): string` -> baixa o arquivo binário da etiqueta.
  - Tratamento centralizado de erros HTTP/timeout lançando `EasyPostException` sem vazar headers, API key ou payload sensível.

### 4.4 `Actions/` (Casos de Uso Puros — sem dependência de HTTP)
- `Auth/RegisterUserAction.php`: cria `User` com senha hash e emite token Sanctum.
- `Auth/LoginUserAction.php`: valida credenciais e emite token Sanctum.
- `Shipments/GetUspsRatesAction.php`:
  1. Chama `EasyPostClient::createShipment($dto)`.
  2. Filtra estritamente `strtoupper($rate['carrier'] ?? '') === 'USPS'`.
  3. Ordena por preço (`rate_cents`) crescente.
  4. Lança `NoUspsRatesAvailableException` se nenhuma tarifa USPS retornar.
  5. Persiste `ShipmentQuote` associada ao `User` e retorna `QuoteRatesResultData`.
- `Labels/BuyShippingLabelAction.php`:
  1. Carrega `ShipmentQuote` pelo `easypost_shipment_id` (404 se inexistente).
  2. Garante autorização (`$quote->user_id === $user->id`), que o status ainda é `QUOTED` (`QuoteAlreadyPurchasedException` -> `409`) e que a cotação não expirou via `expires_at` (`QuoteExpiredException` -> `422`/`409`, marcando status `EXPIRED` e orientando gerar nova cotação).
  3. Valida que `rate_id` existe nas `usps_rates` salvas na cotação (`InvalidRateSelectionException` caso contrário).
  4. Chama `EasyPostClient::buyShipment($shipmentId, $rateId)` (tratando também erro de expiração da EasyPost com mensagem clara para gerar nova cotação).
  5. Baixa o arquivo via `EasyPostClient::downloadLabelFile(...)` e salva no disco `local` (`labels/user_{user_id}/{shipment_id}.{ext}`).
  6. Em transação DB: cria `ShippingLabel` e marca `ShipmentQuote` como `PURCHASED` (remove arquivo em caso de falha na transação).
- `Labels/ListUserLabelsAction.php`: query paginada escopada por `user_id` com filtro opcional `search` (tracking, destinatário, cidade ou serviço).

### 4.5 `Models/` e `Policies/`
- `Models/User.php`: `HasApiTokens`, relações `shipmentQuotes()` e `shippingLabels()`.
- `Models/ShipmentQuote.php`: casts (`QuoteStatus`, `LabelFormat`, `array` nos JSONs), relação `user()` e `shippingLabel()`.
- `Models/ShippingLabel.php`: casts (`LabelFormat`, `decimal:2`, `datetime`), scope `forUser(User $user)`, accessor `rateFormatted`.
- `Policies/ShippingLabelPolicy.php`: `view(User $user, ShippingLabel $label)` e `download(User $user, ShippingLabel $label)` exigindo `$label->user_id === $user->id`.
- `Policies/ShipmentQuotePolicy.php`: `purchase(User $user, ShipmentQuote $quote)` exigindo `$quote->user_id === $user->id`.

### 4.6 `Http/` (Controllers, Requests, Resources)
- **Controllers (magros):**
  - `Api/HealthController.php`
  - `Api/AuthController.php` (`register`, `login`, `logout`, `me`)
  - `Api/ShipmentRateController.php` (`__invoke`)
  - `Api/ShippingLabelController.php` (`index`, `store`, `show`)
  - `Api/ShippingLabelFileController.php` (`__invoke`)
- **FormRequests (validação + `toDto()`):**
  - `Auth/RegisterRequest.php`
  - `Auth/LoginRequest.php`
  - `Shipments/GetUspsRatesRequest.php` -> `toDto(): CreateRatesData`
  - `Labels/BuyLabelRequest.php` -> `toDto(): BuyLabelData`
- **Resources:**
  - `UserResource.php`, `UspsRateResource.php`, `ShipmentRatesResource.php`, `ShippingLabelResource.php`.

### 4.7 `Exceptions/`
- `EasyPostException.php`: encapsula falhas de rede ou respostas 4xx/5xx da EasyPost (renderiza JSON padronizado `502` ou `422` se erro de validação da API externa, sem stacktrace nem API key).
- `NoUspsRatesAvailableException.php` (`422`).
- `QuoteAlreadyPurchasedException.php` (`409`).
- `QuoteExpiredException.php` (`422` / `409` — orienta o usuário a gerar uma nova cotação).
- `InvalidRateSelectionException.php` (`422`).

---

## 5. Estrutura Frontend (`/frontend/src`)

Stack: **React + TypeScript + Vite + Tailwind CSS + TanStack Query + React Router + Axios**.

```text
frontend/src/
├── api/
│   ├── client.ts                # Axios instance + Bearer token interceptor + normalização de ApiError (401/422/5xx)
│   ├── auth.ts                  # register, login, logout, me
│   └── labels.ts                # getUspsRates, buyLabel, listLabels, getLabel, getLabelFileBlob
├── components/
│   └── ui/                      # Button, Input, Select, Card, Alert, Badge, Spinner, EmptyState, AppLayout
├── features/
│   ├── auth/
│   │   ├── components/          # ProtectedRoute, LoginForm, RegisterForm
│   │   ├── context/             # AuthContext (token persistence + usuário autenticado)
│   │   ├── hooks/               # useAuth, useLoginMutation, useRegisterMutation, useLogoutMutation
│   │   └── types.ts
│   └── labels/
│       ├── components/
│       │   ├── AddressFieldset.tsx    # US-only (country fixo US, select 50 estados+DC, ZIP 5 ou ZIP+4)
│       │   ├── ParcelFieldset.tsx     # Campos claramente rotulados em inches (in) e ounces (oz) + formato PNG/PDF
│       │   ├── RateSelector.tsx       # Lista tarifas USPS ordenadas, seleção, prazo, resumo e confirmação
│       │   ├── LabelListTable.tsx     # Tabela/cards do histórico com tracking, destino, serviço, valor e ações
│       │   └── LabelPreviewPrint.tsx  # Carrega blob autenticado, exibe preview PNG/PDF, botão Imprimir e Baixar
│       ├── constants/
│       │   └── usStates.ts            # Lista completa dos 50 estados + DC
│       ├── hooks/
│       │   ├── useUspsRatesMutation.ts
│       │   ├── useBuyLabelMutation.ts
│       │   ├── useLabelsQuery.ts
│       │   ├── useLabelQuery.ts
│       │   └── useLabelFileQuery.ts   # Baixa arquivo via Bearer token e gerencia ObjectURL (cleanup)
│       ├── utils/
│       │   └── validation.ts          # Validação client-side US-only (country, state, ZIP regex, parcel > 0)
│       └── types.ts
├── pages/
│   ├── LoginPage.tsx
│   ├── RegisterPage.tsx
│   ├── CreateLabelPage.tsx      # Fluxo guiado de 2 passos (Passo 1: Dados -> Passo 2: Tarifas USPS -> Compra)
│   ├── LabelHistoryPage.tsx     # Histórico paginado + busca + empty/loading/error states
│   └── LabelDetailPage.tsx      # Detalhes completos + preview + impressão dedicada (@media print) + download
└── utils/
    └── formatters.ts            # formatCurrency, formatDate, formatAddress, formatParcel
```

### Comportamentos de UX Obrigatórios
- **Unidades explícitas:** todos os campos e resumos do pacote exibem claramente `in` (inches) e `oz` (ounces).
- **Estados explícitos na UI:**
  - *Loading:* spinners e botões desabilitados durante cotação, compra, listagem e carregamento do arquivo da etiqueta.
  - *Empty State:* mensagem clara com CTA "Criar minha primeira etiqueta" quando o usuário ainda não tem etiquetas.
  - *Validation Errors:* validação imediata client-side (US-only, ZIP, valores > 0) + mapeamento de erros `422` retornados campo a campo pelo Laravel.
  - *API Errors:* banner de erro amigável (`Alert`) com possibilidade de tentar novamente (ex: indisponibilidade da EasyPost).
- **Impressão limpa:** botão "Imprimir Etiqueta" que isola a imagem/PDF da etiqueta via `@media print` (para PNG) ou janela dedicada (para PDF), garantindo saída pronta para impressão sem menus da aplicação.

---

## 6. Estratégia de Testes

Todos os Feature Tests do backend rodarão contra o banco de testes MySQL (`RefreshDatabase`) usando `Http::fake()` e `Storage::fake('local')`, garantindo zero dependência de internet ou créditos reais da EasyPost.

| Suíte de Teste | Cenários Cobertos |
|---|---|
| `AuthTest` | Registro com sucesso (`201` + token); email duplicado (`422`); login válido (`200`); credenciais inválidas (`422`); `GET /api/auth/me` autenticado (`200`) e anônimo (`401`); logout revoga token (`204` e acesso subsequente retorna `401`). |
| `ShipmentRatesTest` | **Filtro USPS-only:** payload fake da EasyPost contendo `USPS`, `UPS`, `FedEx` e `DHL` retorna **apenas** `USPS` ordenado por preço crescente; **Validação US-only (`422`):** rejeita `country != 'US'`, estado inválido (`XX`), ZIP inválido (`1234`, `ABCDE`), peso/dimensões `<= 0`; aceita ZIP 5 dígitos e ZIP+4 (`90277-1234`); erro `422` quando não há tarifas USPS; erro `502` sanitizado quando EasyPost falha (garantindo que a API key não aparece na resposta); bloqueia usuário não autenticado (`401`). |
| `BuyShippingLabelTest` | Compra bem-sucedida (`201`): envia `POST /v2/shipments/{id}/buy`, baixa arquivo para storage local privado, persiste `shipping_labels` com `user_id` correto e marca `shipment_quotes` como `purchased`; rejeita `rate_id` não pertencente às tarifas USPS da cotação (`422`); impede compra de cotação de outro usuário (`403`); impede compra duplicada da mesma cotação (`409`); trata cotação expirada (`expires_at` no passado ou erro da EasyPost) com erro claro orientando nova cotação; falha da EasyPost na compra retorna `502` sem persistir registro órfão. |
| `ShippingLabelHistoryAndIsolationTest` | `GET /api/labels` retorna apenas etiquetas do usuário logado (com paginação e filtro `search`); **Isolamento rigoroso:** Usuário B tentando `GET /api/labels/{labelA}` recebe `403`; Usuário B tentando `GET /api/labels/{labelA}/file` recebe `403`; ID inexistente retorna `404`; Usuário A baixa sua própria etiqueta via `/api/labels/{labelA}/file` recebendo `200`, `Content-Type` correto e bytes esperados (inline e `?download=1`). |

### Unit Tests (enxutos e com propósito real)
- Conversão monetária precisa (string decimal -> `rate_cents` inteiro) nos DTOs (`UspsRateData` / `PurchasedShipmentData`).
- Helpers dos Enums (`LabelFormat::extension()`, `LabelFormat::mimeType()`, `UsState` values/validation).
- Normalização, filtro estrito `USPS` e ordenação crescente de tarifas.
- Sanitização de mensagens na `EasyPostException` (garantindo ausência de API key, headers ou stacktrace).

No frontend, validaremos compilação estrita TypeScript (`tsc --noEmit`), build de produção (`npm run build`) e roteiro de verificação ponta a ponta no navegador.

---

## 7. Plano de Execução em Etapas Incrementais

A execução será feita **uma etapa por vez**. Ao concluir cada etapa, pararemos com instruções exatas de como subir e testar localmente, aguardando sua autorização para avançar.

### Etapa 1 — Infraestrutura Docker, Scaffolding do Monorepo e `Makefile`
- Criar `compose.yaml` (`db` MySQL 8.4 com healthcheck e volume, `backend` `php:8.5-cli`, `frontend` Node 22).
- Criar Dockerfiles de backend (`php:8.5-cli` + Composer + extensões necessárias) e frontend, script init do MySQL (banco principal + banco de testes) e `Makefile` (`up`, `down`, `logs`, `migrate`, `seed`, `test`).
- Inicializar projeto Laravel em `/backend` (`composer.json` com `"php": "^8.5"`) e projeto React + TypeScript + Vite + Tailwind em `/frontend`.
- Configurar `.env.example` claros no backend e frontend, CORS e endpoint `GET /api/health`.
- **Critério de validação:** `make up` sobe os 3 containers saudáveis; `GET http://localhost:8000/api/health` responde `200 OK` (com DB conectado) e `http://localhost:5173` abre a SPA.

### Etapa 2 — Banco de Dados (Migrations, Enums, Models, Seeder) e Autenticação Sanctum
- Configurar Laravel Sanctum (Bearer token) em modo API-only.
- Criar Enums (`UsState`, `LabelFormat`, `QuoteStatus`), migrations (`shipment_quotes`, `shipping_labels`), Models com relacionamentos/casts/scopes e `DatabaseSeeder` (usuário demo).
- Implementar `AuthController`, `RegisterUserAction`, `LoginUserAction`, FormRequests e `UserResource`.
- **Critério de validação:** `make migrate` e `make seed` executam limpos; registro, login, `me` e logout funcionam via `curl`/HTTP client.

### Etapa 3 — Integração EasyPost, Fluxo de 2 Passos (Cotação/Compra), Storage Privado e Policies
- Criar `config/easypost.php`, DTOs `readonly`, `EasyPostClient` e Exceptions de domínio com renderização sanitizada.
- Implementar `GetUspsRatesAction`, `BuyShippingLabelAction`, `ListUserLabelsAction`.
- Implementar `ShippingLabelPolicy`, `ShipmentQuotePolicy`, FormRequests com validação US-only e `toDto()`, Controllers (`ShipmentRateController`, `ShippingLabelController`, `ShippingLabelFileController`) e Resources.
- **Critério de validação:** testar com a `EASYPOST_API_KEY` de teste o fluxo completo via API: cotar tarifas USPS -> comprar etiqueta -> listar histórico -> baixar arquivo autenticado.

### Etapa 4 — Suíte Completa de Feature & Unit Tests Backend (`Http::fake()`)
- Criar Factories (`ShipmentQuoteFactory`, `ShippingLabelFactory`) e configurar `phpunit.xml` para o banco de testes MySQL.
- Escrever Unit Tests enxutos (conversão monetária para centavos, helpers de Enums, filtro/ordenação USPS e sanitização da `EasyPostException`).
- Escrever Feature Tests (`AuthTest`, `ShipmentRatesTest`, `BuyShippingLabelTest` incluindo expiração de cotação, e `ShippingLabelHistoryAndIsolationTest` provando `403`/`404` de isolamento).
- **Critério de validação:** `make test` executa toda a suíte com 100% de aprovação sem depender da API real da EasyPost.

### Etapa 5 — Frontend: Fundação, Autenticação e Fluxo de 2 Passos (Create Label)
- Configurar Axios client com interceptor de Bearer token, TanStack Query, React Router e biblioteca de componentes em `src/components/ui/`.
- Implementar `AuthContext`, `ProtectedRoute`, `LoginPage` e `RegisterPage`.
- Implementar `CreateLabelPage` com fluxo explícito de 2 passos (Passo 1: endereços US-only + pacote em `in`/`oz` + formato; Passo 2: escolha de tarifa USPS + confirmação de compra), incluindo validação client-side, erros `422` do backend e estados de loading/erro.
- **Critério de validação:** cadastrar/logar pela UI, preencher endereços US + pacote, visualizar tarifas USPS ordenadas e concluir a compra de uma etiqueta de teste.

### Etapa 6 — Frontend: Histórico, Detalhe/Impressão Segura e Documentação Final (`README.md`)
- Implementar `LabelHistoryPage` (listagem paginada, busca, loading, empty state e erro de API).
- Implementar `LabelDetailPage` e `LabelPreviewPrint` (preview autenticado via blob, impressão limpa via `@media print`, botão de download e cópia de tracking code).
- Validar build de produção (`npm run build`), checar isolamento criando um segundo usuário na UI e escrever o `README.md` (1–2 páginas) com Quick Start, arquitetura, premissas e seção *"What I'd do next"* (incluindo Redis/filas para batch labels, webhooks de rastreamento, validação de endereço via EasyPost Verify e S3 para storage em produção).
- **Critério de validação:** fluxo ponta a ponta completo na UI (2 usuários isolados, impressão funcionando, `make test` verde e `README.md` revisado).
