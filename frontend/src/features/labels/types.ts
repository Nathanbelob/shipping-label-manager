export type LabelFormat = 'PNG' | 'PDF';

export interface AddressData {
  name: string;
  company?: string | null;
  street1: string;
  street2?: string | null;
  city: string;
  state: string;
  zip: string;
  country: 'US';
  phone?: string | null;
}

export interface ParcelInput {
  length: number;
  width: number;
  height: number;
  weight: number;
}

export interface ParcelSummary extends ParcelInput {
  dimension_unit?: string;
  weight_unit?: string;
}

export interface GetUspsRatesInput {
  from_address: AddressData;
  to_address: AddressData;
  parcel: ParcelInput;
  label_format: LabelFormat;
}

export interface UspsRate {
  id: string;
  carrier: string;
  service: string;
  rate: string;
  rate_cents: number;
  currency: string;
  delivery_days: number | null;
  delivery_date_guaranteed: boolean;
}

export interface ShipmentRatesResponse {
  shipment_id: string;
  label_format: LabelFormat;
  rates: UspsRate[];
}

export interface BuyLabelInput {
  shipment_id: string;
  rate_id: string;
}

export interface ShippingLabel {
  id: number;
  easypost_shipment_id: string;
  easypost_rate_id: string;
  carrier: string;
  service: string;
  rate: string;
  rate_cents: number;
  currency: string;
  delivery_days: number | null;
  tracking_code: string;
  tracker_public_url: string | null;
  label_format: LabelFormat;
  label_mime_type: string;
  label_url: string;
  file_url: string;
  from_address: AddressData;
  to_address: AddressData;
  parcel: ParcelSummary;
  purchased_at: string | null;
  created_at: string | null;
}

export interface ListLabelsParams {
  page?: number;
  per_page?: number;
  search?: string;
}

export interface PaginationMeta {
  current_page: number;
  from: number | null;
  last_page: number;
  per_page: number;
  to: number | null;
  total: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginationMeta;
}
