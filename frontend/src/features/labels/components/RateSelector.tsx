import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  CreditCard,
  RefreshCw,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import type { ApiError } from '../../../api/client';
import { Alert } from '../../../components/ui/Alert';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../../components/ui/Card';
import {
  formatAddressCompact,
  formatCurrencyFromCents,
  formatParcelDimensions,
  formatServiceName,
} from '../../../utils/formatters';
import type {
  GetUspsRatesInput,
  ShipmentRatesResponse,
} from '../types';

interface RateSelectorProps {
  shipmentInput: GetUspsRatesInput;
  quote: ShipmentRatesResponse;
  selectedRateId: string;
  onSelectRate: (rateId: string) => void;
  onBack: () => void;
  onRefreshRates: () => void;
  onPurchase: () => void;
  isBuying: boolean;
  isRefreshing: boolean;
  buyError: ApiError | null;
}

export function RateSelector({
  shipmentInput,
  quote,
  selectedRateId,
  onSelectRate,
  onBack,
  onRefreshRates,
  onPurchase,
  isBuying,
  isRefreshing,
  buyError,
}: RateSelectorProps) {
  const sortedRates = [...quote.rates].sort(
    (a, b) => a.rate_cents - b.rate_cents,
  );
  const lowestRateCents = sortedRates[0]?.rate_cents ?? null;
  const selectedRate =
    sortedRates.find((rate) => rate.id === selectedRateId) ?? null;

  const needsRequote =
    buyError?.errorCode === 'quote_expired' ||
    buyError?.errorCode === 'quote_already_purchased';

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-slate-900">
                {formatAddressCompact(shipmentInput.from_address)}
              </span>
              <span className="text-slate-400" aria-hidden="true">
                →
              </span>
              <span className="font-semibold text-slate-900">
                {formatAddressCompact(shipmentInput.to_address)}
              </span>
              <Badge variant="blue">{quote.label_format} Label</Badge>
            </div>
            <p className="text-xs text-slate-600">
              Package:{' '}
              {formatParcelDimensions({
                ...shipmentInput.parcel,
                dimension_unit: 'in',
                weight_unit: 'oz',
              })}{' '}
              · Quote ID:{' '}
              <code className="font-mono text-[11px] text-slate-700">
                {quote.shipment_id}
              </code>
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={isBuying || isRefreshing}
              icon={<ArrowLeft className="h-3.5 w-3.5" />}
              onClick={onBack}
            >
              Edit details
            </Button>
            <Button
              variant="ghost"
              size="sm"
              loading={isRefreshing}
              disabled={isBuying}
              icon={<RefreshCw className="h-3.5 w-3.5" />}
              onClick={onRefreshRates}
            >
              Refresh rates
            </Button>
          </div>
        </CardContent>
      </Card>

      {buyError && (
        <Alert
          variant="error"
          title={
            needsRequote
              ? 'Quote needs to be refreshed'
              : 'Unable to purchase shipping label'
          }
          action={
            needsRequote ? (
              <Button
                variant="secondary"
                size="sm"
                loading={isRefreshing}
                icon={<RefreshCw className="h-3.5 w-3.5" />}
                onClick={onRefreshRates}
              >
                Get fresh rates
              </Button>
            ) : undefined
          }
        >
          {buyError.message}
        </Alert>
      )}

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-start gap-2.5">
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                <Truck className="h-4 w-4" />
              </div>
              <div>
                <CardTitle>Choose a USPS Service</CardTitle>
                <CardDescription>
                  Rates are sorted from lowest to highest price. Select one to purchase and generate your label.
                </CardDescription>
              </div>
            </div>
            <Badge variant="slate">
              {sortedRates.length}{' '}
              {sortedRates.length === 1 ? 'rate' : 'rates'} available
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-3">
          {sortedRates.length === 0 ? (
            <Alert variant="warning" title="No USPS rates available">
              No USPS shipping options were returned for this shipment. Go back to
              review the addresses or package dimensions.
            </Alert>
          ) : (
            <div role="radiogroup" aria-label="USPS shipping rates" className="space-y-3">
              {sortedRates.map((rate) => {
                const isSelected = rate.id === selectedRateId;
                const isBestValue =
                  lowestRateCents !== null && rate.rate_cents === lowestRateCents;

                return (
                  <label
                    key={rate.id}
                    className={`flex cursor-pointer flex-col gap-3 rounded-xl border p-4 transition-all sm:flex-row sm:items-center sm:justify-between ${
                      isSelected
                        ? 'border-blue-600 bg-blue-50/50 ring-1 ring-blue-600'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50'
                    } ${isBuying ? 'pointer-events-none opacity-70' : ''}`}
                  >
                    <div className="flex items-start gap-3">
                      <input
                        type="radio"
                        name="usps_rate"
                        value={rate.id}
                        checked={isSelected}
                        disabled={isBuying}
                        onChange={() => onSelectRate(rate.id)}
                        className="mt-1 h-4 w-4 accent-blue-600"
                      />

                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-slate-900">
                            {rate.carrier} · {formatServiceName(rate.service)}
                          </span>
                          {isBestValue && (
                            <Badge variant="emerald">Lowest price</Badge>
                          )}
                          {rate.delivery_date_guaranteed && (
                            <Badge variant="blue">
                              <ShieldCheck className="mr-1 h-3 w-3" />
                              Guaranteed
                            </Badge>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 text-xs text-slate-600">
                          <Clock className="h-3.5 w-3.5 text-slate-400" />
                          <span>
                            {rate.delivery_days !== null
                              ? `Estimated ${rate.delivery_days} ${
                                  rate.delivery_days === 1 ? 'business day' : 'business days'
                                }`
                              : 'Estimated delivery window depends on USPS transit'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pl-7 sm:justify-end sm:gap-3 sm:pl-0">
                      <div className="text-right">
                        <div className="text-lg font-bold text-slate-900">
                          {formatCurrencyFromCents(rate.rate_cents, rate.currency)}
                        </div>
                        <div className="text-[11px] uppercase tracking-wide text-slate-500">
                          {rate.currency}
                        </div>
                      </div>
                      {isSelected && (
                        <CheckCircle2 className="h-5 w-5 shrink-0 text-blue-600" />
                      )}
                    </div>
                  </label>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="border-slate-200 bg-slate-900 text-white">
        <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Selected Shipping Rate
            </div>
            {selectedRate ? (
              <div className="mt-1 flex flex-wrap items-baseline gap-2">
                <span className="text-base font-semibold text-white">
                  {selectedRate.carrier} {formatServiceName(selectedRate.service)}
                </span>
                <span className="text-lg font-bold text-blue-400">
                  {formatCurrencyFromCents(
                    selectedRate.rate_cents,
                    selectedRate.currency,
                  )}
                </span>
              </div>
            ) : (
              <p className="mt-1 text-sm text-slate-300">
                Select a USPS service above to continue.
              </p>
            )}
          </div>

          <Button
            size="lg"
            loading={isBuying}
            disabled={!selectedRate || isRefreshing || needsRequote}
            icon={<CreditCard className="h-4 w-4" />}
            onClick={onPurchase}
          >
            {isBuying ? 'Purchasing label...' : 'Purchase & Generate Label'}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
