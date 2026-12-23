import { apiClient } from './client';
import type {
  BuyLabelInput,
  GetUspsRatesInput,
  ListLabelsParams,
  PaginatedResponse,
  ShipmentRatesResponse,
  ShippingLabel,
} from '../features/labels/types';

interface Envelope<T> {
  data: T;
}

export async function getUspsRates(
  input: GetUspsRatesInput,
): Promise<ShipmentRatesResponse> {
  const response = await apiClient.post<Envelope<ShipmentRatesResponse>>(
    '/shipments/rates',
    input,
  );
  return response.data.data;
}

export async function buyShippingLabel(
  input: BuyLabelInput,
): Promise<ShippingLabel> {
  const response = await apiClient.post<Envelope<ShippingLabel>>('/labels', input);
  return response.data.data;
}

export async function listShippingLabels(
  params: ListLabelsParams = {},
): Promise<PaginatedResponse<ShippingLabel>> {
  const response = await apiClient.get<PaginatedResponse<ShippingLabel>>('/labels', {
    params: {
      page: params.page ?? 1,
      per_page: params.per_page ?? 10,
      ...(params.search && params.search.trim() !== ''
        ? { search: params.search.trim() }
        : {}),
    },
  });
  return response.data;
}

export async function getShippingLabel(id: number | string): Promise<ShippingLabel> {
  const response = await apiClient.get<Envelope<ShippingLabel>>(`/labels/${id}`);
  return response.data.data;
}

export async function getShippingLabelFileBlob(
  id: number | string,
  options?: { download?: boolean },
): Promise<Blob> {
  const response = await apiClient.get<Blob>(`/labels/${id}/file`, {
    params: options?.download ? { download: 1 } : undefined,
    responseType: 'blob',
    headers: {
      Accept: '*/*',
    },
  });
  return response.data;
}
