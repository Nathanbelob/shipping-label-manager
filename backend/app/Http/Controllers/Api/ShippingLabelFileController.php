<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ShippingLabel;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

final class ShippingLabelFileController extends Controller
{
    public function __invoke(Request $request, ShippingLabel $label): StreamedResponse|JsonResponse
    {
        Gate::authorize('download', $label);

        $disk = Storage::disk('local');

        if (! $disk->exists($label->label_file_path)) {
            return response()->json([
                'message' => 'The shipping label file could not be found on the server.',
                'error' => 'label_file_not_found',
            ], Response::HTTP_NOT_FOUND);
        }

        $safeTracking = preg_replace('/[^A-Za-z0-9_\-]/', '', $label->tracking_code) ?: (string) $label->id;
        $filename = sprintf('usps-label-%s.%s', $safeTracking, $label->label_format->extension());

        $headers = [
            'Content-Type' => $label->label_mime_type,
            'Cache-Control' => 'private, max-age=3600',
            'X-Content-Type-Options' => 'nosniff',
        ];

        if ($request->boolean('download')) {
            return $disk->download($label->label_file_path, $filename, $headers);
        }

        return $disk->response($label->label_file_path, $filename, $headers, 'inline');
    }
}
