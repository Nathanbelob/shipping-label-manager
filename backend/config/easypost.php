<?php

declare(strict_types=1);

return [
    'api_key' => (string) env('EASYPOST_API_KEY', ''),
    'base_url' => rtrim((string) env('EASYPOST_BASE_URL', 'https://api.easypost.com/v2'), '/'),
    'timeout' => (int) env('EASYPOST_TIMEOUT', 15),
    'quote_ttl_minutes' => (int) env('EASYPOST_QUOTE_TTL_MINUTES', 60),
];
