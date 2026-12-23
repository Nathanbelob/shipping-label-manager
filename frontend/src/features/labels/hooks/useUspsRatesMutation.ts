import { useMutation } from '@tanstack/react-query';
import { getUspsRates } from '../../../api/labels';
import type { ApiError } from '../../../api/client';
import type { GetUspsRatesInput, ShipmentRatesResponse } from '../types';

export function useUspsRatesMutation() {
  return useMutation<ShipmentRatesResponse, ApiError, GetUspsRatesInput>({
    mutationFn: getUspsRates,
  });
}
