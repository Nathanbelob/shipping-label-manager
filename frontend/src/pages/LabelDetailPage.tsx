import { Link, useLocation, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, CheckCircle2, PackageCheck, PlusCircle } from 'lucide-react';
import { getShippingLabel } from '../api/labels';
import { Alert } from '../components/ui/Alert';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Spinner } from '../components/ui/Spinner';
import {
  formatAddressCompact,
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

  const labelQuery = useQuery({
    queryKey: ['labels', id],
    queryFn: () => getShippingLabel(id!),
    enabled: Boolean(id),
  });

  if (labelQuery.isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <div className="flex items-center gap-3 text-sm text-slate-600">
          <Spinner size="md" className="text-blue-600" />
          <span>Loading shipping label...</span>
        </div>
      </div>
    );
  }

  if (labelQuery.error || !labelQuery.data) {
    return (
      <div className="space-y-4">
        <Alert variant="error" title="Could not load shipping label">
          {labelQuery.error?.message ?? 'The requested shipping label was not found.'}
        </Alert>
        <Link to="/labels/new">
          <Button variant="secondary" icon={<ArrowLeft className="h-4 w-4" />}>
            Back to Create Label
          </Button>
        </Link>
      </div>
    );
  }

  const label = labelQuery.data;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Shipping Label #{label.id}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Purchased {formatDateTime(label.purchased_at ?? label.created_at)}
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
          Your label has been generated and stored securely. Full authenticated preview
          and print controls will be added in Step 6.
        </Alert>
      )}

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <PackageCheck className="h-5 w-5 text-emerald-600" />
              <CardTitle>
                {label.carrier} · {formatServiceName(label.service)}
              </CardTitle>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="blue">{label.label_format}</Badge>
              <Badge variant="emerald">
                <CheckCircle2 className="mr-1 h-3 w-3" />
                {formatCurrencyFromCents(label.rate_cents, label.currency)}
              </Badge>
            </div>
          </div>
        </CardHeader>

        <CardContent className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
          <div>
            <div className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Tracking Code
            </div>
            <div className="mt-1 font-mono font-semibold text-slate-900">
              {label.tracking_code}
            </div>
          </div>

          <div>
            <div className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Package
            </div>
            <div className="mt-1 text-slate-900">
              {formatParcelDimensions(label.parcel)}
            </div>
          </div>

          <div>
            <div className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Origin
            </div>
            <div className="mt-1 text-slate-900">
              {label.from_address.name} — {formatAddressCompact(label.from_address)}
            </div>
          </div>

          <div>
            <div className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Destination
            </div>
            <div className="mt-1 text-slate-900">
              {label.to_address.name} — {formatAddressCompact(label.to_address)}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
