import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Copy, Eye, Printer } from 'lucide-react';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import {
  formatAddressCompact,
  formatCurrencyFromCents,
  formatDateTime,
  formatServiceName,
} from '../../../utils/formatters';
import type { ShippingLabel } from '../types';

interface LabelListTableProps {
  labels: ShippingLabel[];
  isFetching?: boolean;
}

export function LabelListTable({
  labels,
  isFetching = false,
}: LabelListTableProps) {
  const [copiedId, setCopiedId] = useState<number | null>(null);

  const handleCopyTracking = async (label: ShippingLabel) => {
    try {
      await navigator.clipboard.writeText(label.tracking_code);
      setCopiedId(label.id);
      window.setTimeout(() => {
        setCopiedId((current) => (current === label.id ? null : current));
      }, 1800);
    } catch {
      // Clipboard API may be unavailable in restricted contexts.
    }
  };

  return (
    <div
      className={`transition-opacity ${isFetching ? 'opacity-65' : 'opacity-100'}`}
    >
      {/* Desktop Table */}
      <div className="hidden overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs md:block">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th scope="col" className="px-5 py-3.5">
                  Tracking &amp; Date
                </th>
                <th scope="col" className="px-5 py-3.5">
                  Recipient &amp; Route
                </th>
                <th scope="col" className="px-5 py-3.5">
                  USPS Service
                </th>
                <th scope="col" className="px-5 py-3.5 text-right">
                  Cost
                </th>
                <th scope="col" className="px-5 py-3.5 text-right">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 bg-white">
              {labels.map((label) => {
                const isCopied = copiedId === label.id;

                return (
                  <tr
                    key={label.id}
                    className="transition-colors hover:bg-slate-50/75"
                  >
                    <td className="whitespace-nowrap px-5 py-4 align-top">
                      <div className="flex items-center gap-1.5">
                        <Link
                          to={`/labels/${label.id}`}
                          className="font-mono text-xs font-semibold text-blue-700 hover:text-blue-800 hover:underline"
                        >
                          {label.tracking_code}
                        </Link>
                        <button
                          type="button"
                          onClick={() => void handleCopyTracking(label)}
                          title="Copy tracking code"
                          aria-label={`Copy tracking code ${label.tracking_code}`}
                          className="rounded p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                        >
                          {isCopied ? (
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                      <div className="mt-1 text-xs text-slate-500">
                        {formatDateTime(label.purchased_at ?? label.created_at)}
                      </div>
                    </td>

                    <td className="px-5 py-4 align-top">
                      <div className="font-medium text-slate-900">
                        {label.to_address.name}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-600">
                        {formatAddressCompact(label.from_address)}{' '}
                        <span className="text-slate-400" aria-hidden="true">
                          →
                        </span>{' '}
                        {formatAddressCompact(label.to_address)}
                      </div>
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 align-top">
                      <div className="font-medium text-slate-900">
                        {formatServiceName(label.service)}
                      </div>
                      <div className="mt-1 flex items-center gap-1.5">
                        <Badge variant="slate">{label.carrier}</Badge>
                        <Badge variant="blue">{label.label_format}</Badge>
                      </div>
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 text-right align-top font-semibold text-slate-900">
                      {formatCurrencyFromCents(label.rate_cents, label.currency)}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 text-right align-top">
                      <Link to={`/labels/${label.id}`}>
                        <Button
                          variant="secondary"
                          size="sm"
                          icon={<Printer className="h-3.5 w-3.5" />}
                        >
                          View &amp; Print
                        </Button>
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Cards */}
      <div className="space-y-3 md:hidden">
        {labels.map((label) => {
          const isCopied = copiedId === label.id;

          return (
            <div
              key={label.id}
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <Link
                      to={`/labels/${label.id}`}
                      className="truncate font-mono text-xs font-semibold text-blue-700 hover:underline"
                    >
                      {label.tracking_code}
                    </Link>
                    <button
                      type="button"
                      onClick={() => void handleCopyTracking(label)}
                      aria-label={`Copy tracking code ${label.tracking_code}`}
                      className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                    >
                      {isCopied ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                  <div className="mt-0.5 text-xs text-slate-500">
                    {formatDateTime(label.purchased_at ?? label.created_at)}
                  </div>
                </div>

                <div className="text-right font-semibold text-slate-900">
                  {formatCurrencyFromCents(label.rate_cents, label.currency)}
                </div>
              </div>

              <div className="mt-3 space-y-1 text-sm">
                <div className="font-medium text-slate-900">
                  To: {label.to_address.name}
                </div>
                <div className="text-xs text-slate-600">
                  {formatAddressCompact(label.from_address)} →{' '}
                  {formatAddressCompact(label.to_address)}
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge variant="slate">
                    {formatServiceName(label.service)}
                  </Badge>
                  <Badge variant="blue">{label.label_format}</Badge>
                </div>

                <Link to={`/labels/${label.id}`}>
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={<Eye className="h-3.5 w-3.5" />}
                  >
                    Open
                  </Button>
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
