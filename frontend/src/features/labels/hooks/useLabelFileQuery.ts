import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getShippingLabelFileBlob } from '../../../api/labels';
import type { ApiError } from '../../../api/client';

export function useLabelFileQuery(id: number | string | undefined) {
  const query = useQuery<Blob, ApiError>({
    queryKey: ['labels', String(id ?? ''), 'file'],
    queryFn: () => getShippingLabelFileBlob(id!),
    enabled: Boolean(id),
    staleTime: 5 * 60_000,
    gcTime: 10 * 60_000,
  });

  const [objectUrl, setObjectUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!query.data) {
      setObjectUrl(null);
      return;
    }

    const url = URL.createObjectURL(query.data);
    setObjectUrl(url);

    return () => {
      URL.revokeObjectURL(url);
    };
  }, [query.data]);

  return {
    ...query,
    objectUrl,
  };
}
