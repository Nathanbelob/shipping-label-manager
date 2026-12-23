import { useMutation, useQueryClient } from '@tanstack/react-query';
import { buyShippingLabel } from '../../../api/labels';
import type { ApiError } from '../../../api/client';
import type { BuyLabelInput, ShippingLabel } from '../types';

export function useBuyLabelMutation() {
  const queryClient = useQueryClient();

  return useMutation<ShippingLabel, ApiError, BuyLabelInput>({
    mutationFn: buyShippingLabel,
    onSuccess: (label) => {
      queryClient.setQueryData(['labels', String(label.id)], label);
      void queryClient.invalidateQueries({ queryKey: ['labels'] });
    },
  });
}
