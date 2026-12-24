import { useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Box,
  Check,
  Copy,
  ExternalLink,
  MapPin,
  PackageCheck,
  PlusCircle,
  RefreshCw,
} from 'lucide-react';
import { Alert } from '../components/ui/Alert';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '../components/ui/Card';
import { Spinner } from '../components/ui/Spinner';
import { LabelPreviewPrint } from '../features/labels/components/LabelPreviewPrint';
import { useLabelQuery } from '../features/labels/hooks/useLabelQuery';
import {
  formatAddressMultiline,
  formatCurrencyFromCents,
  formatDateTime,
  formatParcelDimensions,
  formatServiceName,
} from '../utils/formatters';

interface DetailLocationState {
  justPurchased?: boolean;
}

export function LabelDetailPage() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const justPurchased = Boolean(
    (location.state as DetailLocationState | null)?.justPurchased,
  );

  const [copiedTracking, setCopiedTracking] = useState(false);
  const labelQuery = useLabelQuery(id);

  const handleCopyTracking = async (trackingCode: string) => {
    try {
      await navigator.clipboard.writeText(trackingCode);
      setCopiedTracking(true);
      window.setTimeout(() => setCopiedTracking(false), 1800);
    } catch {
      // Clipboard API may be unavailable in restricted contexts.
    }
  };

  if (labelQuery.isLoading) {
    return (
      <div className="flex min-h-[300px] items-center justify-center">
        <div className="flex items-center gap-3 text-sm text-slate-600">
          <Spinner size="md" className="text-blue-600" />
          <span>Loading shipping label details...</span>
        </div>
      </div>
    );
  }

  if (labelQuery.isError || !labelQuery.data) {
    return (
      <div className="space-y-4">
        <Alert
          variant="error"
          title={
            labelQuery.error?.status === 403
              ? 'Access denied'
              : 'Could not load shipping label'
          }
          action={
            labelQuery.error?.status !== 403 &&
            labelQuery.error?.status !== 404 ? (
              <Button
                variant="secondary"
                size="sm"
                icon={<RefreshCw className="h-3.5 w-3.5" />}
                onClick={() => void labelQuery.refetch()}
              >
                Retry
              </Button>
            ) : undefined
          }
        >
          {labelQuery.error?.message ??
            'The requested shipping label could not be found.'}
        </Alert>

        <Link to="/labels">
          <Button variant="secondary" icon={<ArrowLeft className="h-4 w-4" />}>
            Back to Label History
          </Button>
        </Link>
      </div>
    );
  }

  const label = labelQuery.data;

  return (
    <div className="space-y-6">
      {/* Header chrome (hidden when printing) */}
      <div className="space-y-4 print:hidden">
        <Link
          to="/labels"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Label History</span>
        </Link>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                {label.carrier} · {formatServiceName(label.service)}
              </h1>
              <Badge variant="emerald">
                {formatCurrencyFromCents(label.rate_cents, label.currency)}
              </Badge>
              <Badge variant="blue">{label.label_format}</Badge>
            </div>
            <p className="mt-1 text-sm text-slate-600">
              Label #{label.id} · Purchased{' '}
              {formatDateTime(label.purchased_at ?? label.created_at)}
            </p>
          </div>

          <Link to="/labels/new">
            <Button icon={<PlusCircle className="h-4 w-4" />}>
              Create Another Label
            </Button>
          </Link>
        </div>

        {justPurchased && (
          <Alert variant="success" title="USPS shipping label purchased">
            Your label has been generated and saved to private storage. You can print
            or download it below anytime.
          </Alert>
        )}
      </div>

      {/* Tracking bar (hidden when printing) */}
      <Card className="print:hidden">
        <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <PackageCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xs font-medium uppercase tracking-wider text-slate-500">
                USPS Tracking Code
              </div>
              <div className="mt-0.5 break-all font-mono text-base font-bold text-slate-900">
                {label.tracking_code}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              icon={
                copiedTracking ? (
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )
              }
              onClick={() => void handleCopyTracking(label.tracking_code)}
            >
              {copiedTracking ? 'Copied!' : 'Copy tracking'}
            </Button>

            {label.tracker_public_url && (
              <a
                href={label.tracker_public_url}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<ExternalLink className="h-3.5 w-3.5" />}
                >
                  Track package
                </Button>
              </a>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Main layout: label preview + shipment details */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 print:block">
        <div className="lg:col-span-7 print:w-full">
          <LabelPreviewPrint label={label} />
        </div>

        <div className="space-y-6 lg:col-span-5 print:hidden">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-blue-600" />
                <CardTitle>Addresses</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-5 text-sm">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  From (Origin)
                </div>
                <address className="mt-1.5 not-italic leading-relaxed text-slate-800">
                  {formatAddressMultiline(label.from_address).map((line, index) => (
                    <div
                      key={`from-${index}`}
                      className={index === 0 ? 'font-semibold text-slate-900' : ''}
                    >
                      {line}
                    </div>
                  ))}
                </address>
              </div>

              <div className="border-t border-slate-100 pt-4">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  To (Destination)
                </div>
                <address className="mt-1.5 not-italic leading-relaxed text-slate-800">
                  {formatAddressMultiline(label.to_address).map((line, index) => (
                    <div
                      key={`to-${index}`}
                      className={index === 0 ? 'font-semibold text-slate-900' : ''}
                    >
                      {line}
                    </div>
                  ))}
                </address>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Box className="h-4 w-4 text-blue-600" />
                <CardTitle>Shipment Details</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <dl className="space-y-3 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-500">Package</dt>
                  <dd className="text-right font-medium text-slate-900">
                    {formatParcelDimensions(label.parcel)}
                  </dd>
                </div>

                <div className="flex justify-between gap-4">
                  <dt className="text-slate-500">Service</dt>
                  <dd className="text-right font-medium text-slate-900">
                    {label.carrier} {formatServiceName(label.service)}
                  </dd>
                </div>

                <div className="flex justify-between gap-4">
                  <dt className="text-slate-500">Estimated Delivery</dt>
                  <dd className="text-right font-medium text-slate-900">
                    {label.delivery_days !== null
                      ? `${label.delivery_days} ${
                          label.delivery_days === 1 ? 'business day' : 'business days'
                        }`
                      : 'Standard USPS transit'}
                  </dd>
                </div>

                <div className="flex justify-between gap-4">
                  <dt className="text-slate-500">Total Cost</dt>
                  <dd className="text-right font-semibold text-slate-900">
                    {formatCurrencyFromCents(label.rate_cents, label.currency)}{' '}
                    <span className="text-xs font-normal text-slate-500">
                      {label.currency}
                    </span>
                  </dd>
                </div>

                <div className="flex justify-between gap-4 border-t border-slate-100 pt-3">
                  <dt className="text-slate-500">EasyPost Shipment</dt>
                  <dd className="truncate font-mono text-xs text-slate-700">
                    {label.easypost_shipment_id}
                  </dd>
                </div>

                <div className="flex justify-between gap-4">
                  <dt className="text-slate-500">EasyPost Rate</dt>
                  <dd className="truncate font-mono text-xs text-slate-700">
                    {label.easypost_rate_id}
                  </dd>
                </div>
              </dl>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
