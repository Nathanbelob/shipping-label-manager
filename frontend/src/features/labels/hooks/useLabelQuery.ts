import { useQuery } from '@tanstack/react-query';
import { getShippingLabel } from '../../../api/labels';
import type { ApiError } from '../../../api/client';
import type { ShippingLabel } from '../types';

export function useLabelQuery(id: number | string | undefined) {
  return useQuery<ShippingLabel, ApiError>({
    queryKey: ['labels', String(id ?? '')],
    queryFn: () => getShippingLabel(id!),
    enabled: Boolean(id),
  });
}
