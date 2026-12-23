import type { AddressData, ParcelSummary } from '../features/labels/types';

export function formatCurrencyFromCents(
  cents: number,
  currency = 'USD',
): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
  }).format(cents / 100);
}

export function formatDateTime(isoString: string | null | undefined): string {
  if (!isoString) {
    return '—';
  }

  const date = new Date(isoString);

  if (Number.isNaN(date.getTime())) {
    return isoString;
  }

  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function formatServiceName(service: string): string {
  return service
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/_/g, ' ')
    .trim();
}

export function formatAddressCompact(address: AddressData): string {
  return `${address.city}, ${address.state} ${address.zip}`;
}

export function formatAddressMultiline(address: AddressData): string[] {
  const lines = [address.name];

  if (address.company) {
    lines.push(address.company);
  }

  lines.push(address.street1);

  if (address.street2) {
    lines.push(address.street2);
  }

  lines.push(`${address.city}, ${address.state} ${address.zip}`);
  lines.push(address.country);

  if (address.phone) {
    lines.push(address.phone);
  }

  return lines;
}

export function formatParcelDimensions(parcel: ParcelSummary): string {
  return `${parcel.length} × ${parcel.width} × ${parcel.height} ${parcel.dimension_unit ?? 'in'} · ${parcel.weight} ${parcel.weight_unit ?? 'oz'}`;
}
