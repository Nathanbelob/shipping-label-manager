import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { listShippingLabels } from '../../../api/labels';
import type { ApiError } from '../../../api/client';
import type {
  ListLabelsParams,
  PaginatedResponse,
  ShippingLabel,
} from '../types';

export function useLabelsQuery(params: ListLabelsParams) {
  const page = params.page ?? 1;
  const perPage = params.per_page ?? 10;
  const search = params.search?.trim() ?? '';

  return useQuery<PaginatedResponse<ShippingLabel>, ApiError>({
    queryKey: ['labels', { page, perPage, search }],
    queryFn: () =>
      listShippingLabels({
        page,
        per_page: perPage,
        search: search || undefined,
      }),
    placeholderData: keepPreviousData,
  });
}
