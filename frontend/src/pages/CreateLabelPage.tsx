import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Check, RotateCcw, Sparkles } from 'lucide-react';
import { Alert } from '../components/ui/Alert';
import { Button } from '../components/ui/Button';
import { AddressFieldset } from '../features/labels/components/AddressFieldset';
import { ParcelFieldset } from '../features/labels/components/ParcelFieldset';
import { RateSelector } from '../features/labels/components/RateSelector';
import { useBuyLabelMutation } from '../features/labels/hooks/useBuyLabelMutation';
import { useUspsRatesMutation } from '../features/labels/hooks/useUspsRatesMutation';
import type {
  GetUspsRatesInput,
  LabelFormat,
  ShipmentRatesResponse,
} from '../features/labels/types';
import {
  INITIAL_SHIPMENT_FORM,
  SAMPLE_SHIPMENT_FORM,
  toGetUspsRatesPayload,
  validateShipmentForm,
  type AddressFormValues,
  type CreateShipmentFormValues,
  type ParcelFormValues,
  type ValidationErrors,
} from '../features/labels/utils/validation';

type WizardStep = 1 | 2;

export function CreateLabelPage() {
  const navigate = useNavigate();
  const ratesMutation = useUspsRatesMutation();
  const buyMutation = useBuyLabelMutation();

  const [step, setStep] = useState<WizardStep>(1);
  const [formValues, setFormValues] = useState<CreateShipmentFormValues>(
    INITIAL_SHIPMENT_FORM,
  );
  const [localErrors, setLocalErrors] = useState<ValidationErrors>({});
  const [submittedPayload, setSubmittedPayload] =
    useState<GetUspsRatesInput | null>(null);
  const [quote, setQuote] = useState<ShipmentRatesResponse | null>(null);
  const [selectedRateId, setSelectedRateId] = useState<string>('');

  const clearLocalError = (fieldKey: string) => {
    setLocalErrors((prev) => {
      if (!prev[fieldKey]) {
        return prev;
      }
      const next = { ...prev };
      delete next[fieldKey];
      return next;
    });
  };

  const handleAddressChange = (
    prefix: 'from_address' | 'to_address',
    field: keyof AddressFormValues,
    nextValue: string,
  ) => {
    setFormValues((prev) => ({
      ...prev,
      [prefix]: {
        ...prev[prefix],
        [field]: nextValue,
      },
    }));
    clearLocalError(`${prefix}.${field}`);
  };

  const handleParcelChange = (
    field: keyof ParcelFormValues,
    nextValue: string,
  ) => {
    setFormValues((prev) => ({
      ...prev,
      parcel: {
        ...prev.parcel,
        [field]: nextValue,
      },
    }));
    clearLocalError(`parcel.${field}`);
  };

  const handleFormatChange = (format: LabelFormat) => {
    setFormValues((prev) => ({
      ...prev,
      label_format: format,
    }));
    clearLocalError('label_format');
  };

  const handleFillSample = () => {
    setFormValues({
      from_address: { ...SAMPLE_SHIPMENT_FORM.from_address },
      to_address: { ...SAMPLE_SHIPMENT_FORM.to_address },
      parcel: { ...SAMPLE_SHIPMENT_FORM.parcel },
      label_format: SAMPLE_SHIPMENT_FORM.label_format,
    });
    setLocalErrors({});
    ratesMutation.reset();
  };

  const handleResetForm = () => {
    setFormValues({
      from_address: { ...INITIAL_SHIPMENT_FORM.from_address },
      to_address: { ...INITIAL_SHIPMENT_FORM.to_address },
      parcel: { ...INITIAL_SHIPMENT_FORM.parcel },
      label_format: INITIAL_SHIPMENT_FORM.label_format,
    });
    setLocalErrors({});
    setQuote(null);
    setSubmittedPayload(null);
    setSelectedRateId('');
    setStep(1);
    ratesMutation.reset();
    buyMutation.reset();
  };

  const requestRates = (payload: GetUspsRatesInput) => {
    buyMutation.reset();

    ratesMutation.mutate(payload, {
      onSuccess: (response) => {
        const sorted = [...response.rates].sort(
          (a, b) => a.rate_cents - b.rate_cents,
        );
        setSubmittedPayload(payload);
        setQuote(response);
        setSelectedRateId(sorted[0]?.id ?? '');
        setStep(2);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      },
    });
  };

  const handleStep1Submit = (event: FormEvent) => {
    event.preventDefault();

    const validationErrors = validateShipmentForm(formValues);
    setLocalErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    const payload = toGetUspsRatesPayload(formValues);
    requestRates(payload);
  };

  const handleRefreshRates = () => {
    if (!submittedPayload) {
      return;
    }
    requestRates(submittedPayload);
  };

  const handleBackToDetails = () => {
    buyMutation.reset();
    setStep(1);
  };

  const handlePurchase = () => {
    if (!quote || !selectedRateId) {
      return;
    }

    buyMutation.mutate(
      {
        shipment_id: quote.shipment_id,
        rate_id: selectedRateId,
      },
      {
        onSuccess: (label) => {
          navigate(`/labels/${label.id}`, {
            replace: true,
            state: { justPurchased: true },
          });
        },
      },
    );
  };

  const apiFieldErrors = ratesMutation.error?.fieldErrors ?? {};
  const getFieldError = (fieldKey: string): string | undefined =>
    localErrors[fieldKey] ?? apiFieldErrors[fieldKey]?.[0];

  const hasLocalValidationErrors = Object.keys(localErrors).length > 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Create USPS Shipping Label
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Compare live USPS domestic rates via EasyPost and purchase a printable label.
          </p>
        </div>

        {step === 1 && (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              icon={<Sparkles className="h-3.5 w-3.5" />}
              onClick={handleFillSample}
              disabled={ratesMutation.isPending}
            >
              Fill sample US addresses
            </Button>
            <Button
              variant="ghost"
              size="sm"
              icon={<RotateCcw className="h-3.5 w-3.5" />}
              onClick={handleResetForm}
              disabled={ratesMutation.isPending}
            >
              Clear
            </Button>
          </div>
        )}
      </div>

      {/* Two-step progress indicator */}
      <nav aria-label="Label creation progress">
        <ol className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <li
            className={`flex items-center gap-3 rounded-xl border px-4 py-3 ${
              step === 1
                ? 'border-blue-600 bg-blue-50/60'
                : 'border-emerald-200 bg-emerald-50/50'
            }`}
          >
            <span
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                step === 1
                  ? 'bg-blue-600 text-white'
                  : 'bg-emerald-600 text-white'
              }`}
            >
              {step > 1 ? <Check className="h-4 w-4" /> : '1'}
            </span>
            <div className="leading-tight">
              <div className="text-sm font-semibold text-slate-900">
                1. Addresses &amp; Package
              </div>
              <div className="text-xs text-slate-600">
                US origin, US destination, dimensions &amp; weight
              </div>
            </div>
          </li>

          <li
            className={`flex items-center gap-3 rounded-xl border px-4 py-3 ${
              step === 2
                ? 'border-blue-600 bg-blue-50/60'
                : 'border-slate-200 bg-white'
            }`}
          >
            <span
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                step === 2
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-200 text-slate-600'
              }`}
            >
              2
            </span>
            <div className="leading-tight">
              <div className="text-sm font-semibold text-slate-900">
                2. Select USPS Rate &amp; Buy
              </div>
              <div className="text-xs text-slate-600">
                Pick a service level and generate your label
              </div>
            </div>
          </li>
        </ol>
      </nav>

      {step === 1 && (
        <form onSubmit={handleStep1Submit} className="space-y-6" noValidate>
          {ratesMutation.error && (
            <Alert variant="error" title="Could not retrieve USPS rates">
              {ratesMutation.error.message}
            </Alert>
          )}

          {hasLocalValidationErrors && (
            <Alert variant="warning" title="Please review highlighted fields">
              Some required US address or package fields need attention before fetching
              USPS rates.
            </Alert>
          )}

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <AddressFieldset
              title="From Address (Origin)"
              description="Sender location in the United States."
              prefix="from_address"
              value={formValues.from_address}
              onChange={(field, nextValue) =>
                handleAddressChange('from_address', field, nextValue)
              }
              getFieldError={getFieldError}
              disabled={ratesMutation.isPending}
            />

            <AddressFieldset
              title="To Address (Destination)"
              description="Recipient location in the United States."
              prefix="to_address"
              value={formValues.to_address}
              onChange={(field, nextValue) =>
                handleAddressChange('to_address', field, nextValue)
              }
              getFieldError={getFieldError}
              disabled={ratesMutation.isPending}
            />
          </div>

          <ParcelFieldset
            parcel={formValues.parcel}
            labelFormat={formValues.label_format}
            onParcelChange={handleParcelChange}
            onFormatChange={handleFormatChange}
            getFieldError={getFieldError}
            disabled={ratesMutation.isPending}
          />

          <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-slate-500">
              No charge is made at this step. You will review and confirm the USPS rate next.
            </p>
            <Button
              type="submit"
              size="lg"
              loading={ratesMutation.isPending}
              icon={<ArrowRight className="h-4 w-4" />}
            >
              {ratesMutation.isPending ? 'Fetching USPS rates...' : 'Get USPS Rates'}
            </Button>
          </div>
        </form>
      )}

      {step === 2 && quote && submittedPayload && (
        <RateSelector
          shipmentInput={submittedPayload}
          quote={quote}
          selectedRateId={selectedRateId}
          onSelectRate={setSelectedRateId}
          onBack={handleBackToDetails}
          onRefreshRates={handleRefreshRates}
          onPurchase={handlePurchase}
          isBuying={buyMutation.isPending}
          isRefreshing={ratesMutation.isPending}
          buyError={buyMutation.error}
        />
      )}
    </div>
  );
}
